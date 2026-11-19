// Orchestrator: schema.json (from extract-schema.ts) -> plan (GPT) -> per-visual codegen (GPT)
// -> validation against the real schema -> write files into the target Fabric App project.
//
// Run `npm run extract` first to produce output/schema.json, then `npm run generate`.

import "dotenv/config";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import path from "node:path";
import { getProvider } from "./llm/client.js";

const execFileAsync = promisify(execFile);
const MAX_CODEGEN_ATTEMPTS = 3;

interface Config {
    targetProjectPath: string;
    /** Relative to targetProjectPath — "src" for a flat layout, "packages/frontend/src" for a monorepo. Defaults to "src". */
    frontendSrcPath?: string;
    connectorAlias: string;
    dashboardDescription: string;
    /**
     * Free-text domain knowledge, written by hand — never generated. Anything GPT can't recover
     * from the schema alone: known-bad columns, what terms/codes mean, what actually matters to
     * whoever reads this dashboard. Passed to the plan step as ground truth, verbatim. Optional —
     * leave unset and nothing about today's behavior changes.
     */
    domainContext?: string;
}

interface ModelSchema {
    extractedAt: string;
    tables: { name: string }[];
    columns: { table: string; column: string; dataType: string }[];
    measures: { table: string; measure: string; expression: string; dataType: string }[];
    relationships: { fromTable: string; fromColumn: string; toTable: string; toColumn: string }[];
}

interface FilterDef {
    key: string;
    label: string;
    table: string;
    column: string;
    /** "dropdown" (default) renders in the global filter bar. "click" is set only by a visual's
     *  own click-to-filter interaction and never shown as a dropdown. */
    interaction?: "dropdown" | "click";
    /**
     * The real schema dataType of this column, collapsed to how it must be compared in DAX:
     * "number" for Integer/decimal columns (bare numeric literal), "date" for Date/DateTime
     * columns (wrapped in DATEVALUE(...)), "text" for everything else (quoted string literal).
     * DAX's comparison operators reject comparing a numeric OR a date column to a plain text
     * literal outright (both confirmed live — not a style preference), so this has to be known up
     * front, not guessed from a filter value's runtime JS type: every filter value arrives as a JS
     * string regardless of the column's real type (a native `<select>`'s `onChange` and a chart
     * click handler both always produce a string), so that runtime type was never a reliable
     * signal.
     */
    valueType: "text" | "number" | "date";
}

interface PlanVisual {
    id: string;
    type: string;
    title: string;
    fields: { table: string; measure: string | null; columns: string[] };
    notes: string;
    /** For visual types that support click-to-cross-filter: the key (from `filters`, with
     *  interaction "click") that this visual's own click handler should set. */
    clickFilterKey?: string;
}

interface Plan {
    filters: FilterDef[];
    visuals: PlanVisual[];
}

interface CodegenResult {
    dax: string;
    columnMetadata: string;
    component: string;
}

const root = path.resolve(import.meta.dirname);

async function loadConfig(): Promise<Config> {
    return JSON.parse(await readFile(path.join(root, "config.json"), "utf-8"));
}

async function loadSchema(): Promise<ModelSchema> {
    return JSON.parse(await readFile(path.join(root, "output", "schema.json"), "utf-8"));
}

/** Pulls the first {...} JSON object out of a possibly-chatty LLM response. */
function extractJson(text: string): unknown {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error(`No JSON object found in LLM response:\n${text}`);
    return JSON.parse(match[0]);
}

/** Every table/column/measure name an LLM claimed to use, checked against the real schema. */
function validateAgainstSchema(dax: string, schema: ModelSchema, visualId: string): string[] {
    const problems: string[] = [];
    const knownTables = new Set(schema.tables.map((t) => t.name));
    const tableRefs = [...dax.matchAll(/'([^']+)'\[/g)].map((m) => m[1]);
    for (const table of tableRefs) {
        if (!knownTables.has(table)) {
            problems.push(`[${visualId}] references unknown table "${table}"`);
        }
    }
    // A 'Table'[Name] reference can be either a column OR a table-qualified measure reference
    // (valid DAX either way) — found live: GPT wrote 'Fact - AR Invoice'[AR Invoice Amount],
    // a real measure, which a columns-only check incorrectly flags as unknown. Check both lists.
    const knownColumnsByTable = new Map<string, Set<string>>();
    for (const c of schema.columns) {
        if (!knownColumnsByTable.has(c.table)) knownColumnsByTable.set(c.table, new Set());
        knownColumnsByTable.get(c.table)!.add(c.column);
    }
    const knownMeasuresByTable = new Map<string, Set<string>>();
    for (const m of schema.measures) {
        if (!knownMeasuresByTable.has(m.table)) knownMeasuresByTable.set(m.table, new Set());
        knownMeasuresByTable.get(m.table)!.add(m.measure);
    }
    const allKnownMeasures = new Set(schema.measures.map((m) => m.measure));
    const colRefs = [...dax.matchAll(/'([^']+)'\[([^\]]+)\]/g)];
    for (const [, table, name] of colRefs) {
        const isKnownColumn = knownColumnsByTable.get(table)?.has(name);
        const isKnownMeasure = knownMeasuresByTable.get(table)?.has(name) || allKnownMeasures.has(name);
        if (!isKnownColumn && !isKnownMeasure) {
            problems.push(`[${visualId}] references unknown column/measure "${table}"[${name}]`);
        }
    }
    return problems;
}

async function runPlan(schema: ModelSchema, description: string, domainContext: string | undefined): Promise<Plan> {
    const provider = await getProvider();
    const systemPrompt = await readFile(path.join(root, "prompts", "01-plan.md"), "utf-8");
    const userPrompt = JSON.stringify({ schema, dashboardDescription: description, domainContext: domainContext ?? null });
    const response = await provider.complete(systemPrompt, userPrompt);
    return extractJson(response) as Plan;
}

interface RetryContext {
    previousAttempt: CodegenResult;
    issues: string;
}

async function runCodegen(
    schema: ModelSchema,
    visual: PlanVisual,
    connectorAlias: string,
    filterDefs: FilterDef[],
    retryContext?: RetryContext,
): Promise<CodegenResult> {
    const provider = await getProvider();
    const systemPrompt = await readFile(path.join(root, "prompts", "02-codegen.md"), "utf-8");
    const userPrompt = JSON.stringify({ schema, visual, connectorAlias, filterDefs, retryContext });
    const response = await provider.complete(systemPrompt, userPrompt);
    return extractJson(response) as CodegenResult;
}

function toPascalCase(id: string): string {
    return id.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
}

async function writeVisualFiles(frontendSrcDir: string, visual: PlanVisual, code: CodegenResult) {
    const queryDir = path.join(frontendSrcDir, "queries", visual.id);
    await mkdir(queryDir, { recursive: true });
    await writeFile(path.join(queryDir, `${visual.id}.dax`), code.dax, "utf-8");
    await writeFile(path.join(queryDir, `${visual.id}.ts`), code.columnMetadata, "utf-8");

    const componentsDir = path.join(frontendSrcDir, "components");
    await mkdir(componentsDir, { recursive: true });
    const componentName = toPascalCase(visual.id);
    await writeFile(path.join(componentsDir, `${componentName}.generated.tsx`), code.component, "utf-8");
}

/**
 * Runs the target project's real TypeScript compiler and returns only the error lines that
 * mention THIS visual's own files — errors from other, unrelated visuals are filtered out so a
 * broken visual elsewhere doesn't falsely fail (or falsely pass) this one's check. Matches on
 * forward-slash path fragments since tsc prints forward slashes even on Windows.
 */
async function runScopedTypecheck(targetProjectPath: string, visual: PlanVisual): Promise<string | null> {
    const queryFragment = `queries/${visual.id}/`;
    const componentFragment = `${toPascalCase(visual.id)}.generated.tsx`;

    try {
        await execFileAsync("npx", ["tsc", "-b"], {
            cwd: targetProjectPath,
            shell: true,
            maxBuffer: 1024 * 1024 * 20,
        });
        return null;
    } catch (error) {
        const { stdout = "", stderr = "" } = error as { stdout?: string; stderr?: string };
        const relevantLines = `${stdout}\n${stderr}`
            .split("\n")
            .filter((line) => line.includes(queryFragment) || line.includes(componentFragment));
        return relevantLines.length > 0 ? relevantLines.join("\n") : null;
    }
}

/**
 * Generates one visual, checks it against the real schema AND the real compiler, and — if either
 * one flags a problem — feeds that exact error back to GPT and asks it to fix its own code, up to
 * MAX_CODEGEN_ATTEMPTS times. This is the self-healing loop: a human does not read the compiler
 * error and patch the file by hand, GPT does.
 */
async function generateVisualWithRetry(
    schema: ModelSchema,
    visual: PlanVisual,
    connectorAlias: string,
    filterDefs: FilterDef[],
    frontendSrcDir: string,
    targetProjectPath: string,
): Promise<{ code: CodegenResult; attempts: number; schemaProblems: string[]; compileErrors: string | null }> {
    let retryContext: RetryContext | undefined;

    for (let attempt = 1; attempt <= MAX_CODEGEN_ATTEMPTS; attempt++) {
        const code = await runCodegen(schema, visual, connectorAlias, filterDefs, retryContext);
        await writeVisualFiles(frontendSrcDir, visual, code);

        const schemaProblems = validateAgainstSchema(code.dax, schema, visual.id);
        const compileErrors = await runScopedTypecheck(targetProjectPath, visual);

        if (schemaProblems.length === 0 && !compileErrors) {
            return { code, attempts: attempt, schemaProblems: [], compileErrors: null };
        }

        if (attempt === MAX_CODEGEN_ATTEMPTS) {
            return { code, attempts: attempt, schemaProblems, compileErrors };
        }

        console.warn(`  Attempt ${attempt} for "${visual.id}" had problems — asking GPT to fix its own code...`);
        const issues = [
            ...schemaProblems.map((p) => `Schema validation: ${p}`),
            ...(compileErrors ? [`TypeScript compile error:\n${compileErrors}`] : []),
        ].join("\n\n");
        retryContext = { previousAttempt: code, issues };
    }

    throw new Error("unreachable");
}

/** Writes the one shared source of truth for filterDefs — every visual and FilterBar import this. */
async function writeFilterDefsFile(frontendSrcDir: string, filters: FilterDef[]): Promise<void> {
    const libDir = path.join(frontendSrcDir, "lib");
    await mkdir(libDir, { recursive: true });
    const content = `// Auto-generated from the plan step — do not hand-edit (overwritten on the next \`npm run generate\`).
import type { FilterDef } from "./filter-conditions";

export const filterDefs: FilterDef[] = ${JSON.stringify(filters, null, 4)};
`;
    await writeFile(path.join(libDir, "generated-filter-defs.ts"), content, "utf-8");
}

async function fileExists(filePath: string): Promise<boolean> {
    try {
        await access(filePath);
        return true;
    } catch {
        return false;
    }
}

/**
 * Writes one barrel component (GeneratedVisuals.tsx) that renders every visual that has actually
 * been generated so far — checked against the real filesystem, not just "every visual in the
 * plan," so a plan with 9 visuals where only 1 has been reviewed and generated still produces a
 * working barrel with just that 1, instead of importing 8 files that don't exist yet.
 */
async function writeGeneratedVisualsBarrel(frontendSrcDir: string, plan: Plan): Promise<string[]> {
    const componentsDir = path.join(frontendSrcDir, "components");
    const present: { id: string; componentName: string; clickFilterKey?: string }[] = [];

    for (const visual of plan.visuals) {
        const componentName = toPascalCase(visual.id);
        const componentPath = path.join(componentsDir, `${componentName}.generated.tsx`);
        if (await fileExists(componentPath)) {
            present.push({ id: visual.id, componentName, clickFilterKey: visual.clickFilterKey });
        }
    }

    const imports = present
        .map((p) => `import { ${p.componentName} } from "./${p.componentName}.generated";`)
        .join("\n");
    // onFilterChange is only passed to visuals the plan actually ties to a click filter — every
    // other generated component's props type omits it, so passing it there would be a TS excess
    // -property error under JSX's object-literal freshness check.
    // In a 2-column grid, an odd visual count leaves the last one alone in its row with an empty
    // cell beside it — wrap just that last one so it spans both columns instead of leaving a gap.
    // Purely a function of array length, never which visual it happens to be.
    const lastIndex = present.length - 1;
    const isOrphaned = present.length % 2 === 1;
    const elements = present
        .map((p, i) => {
            const tag = p.clickFilterKey
                ? `<${p.componentName} filters={filters} onFilterChange={onFilterChange} />`
                : `<${p.componentName} filters={filters} />`;
            return i === lastIndex && isOrphaned ? `            <div className="lg:col-span-2">${tag}</div>` : `            ${tag}`;
        })
        .join("\n");

    const content = `// Auto-generated barrel — composes every visual the generator has produced so far.
// Regenerated each run; do not hand-edit (edits here are overwritten on the next \`npm run generate\`).
import type { DashboardFilters } from "@/lib/filters";
${imports}

interface GeneratedVisualsProps {
    filters?: DashboardFilters;
    /** Lets a visual (e.g. a clicked bar/slice) set or clear a cross-filter on every other visual. */
    onFilterChange?: (key: string, value: string | number | undefined) => void;
}

export function GeneratedVisuals({ filters, onFilterChange }: GeneratedVisualsProps) {
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
${elements}
        </div>
    );
}
`;

    await mkdir(componentsDir, { recursive: true });
    await writeFile(path.join(componentsDir, "GeneratedVisuals.tsx"), content, "utf-8");
    return present.map((p) => p.id);
}

/**
 * Fully (re)writes App.tsx to wire the filter bar + generated visuals together. This target's
 * App.tsx starts as a disposable one-line placeholder (the blankapp template's EmptyStatePreview)
 * with nothing hand-written worth preserving, so a full rewrite each run is simpler and more
 * reliable than incremental text-patching — which already caused one real bug (a leftover unused
 * import) when it tried to surgically edit around the placeholder.
 */
async function writeAppTsx(frontendSrcDir: string, connectorAlias: string, hasFilters: boolean): Promise<void> {
    const appTsxPath = path.join(frontendSrcDir, "App.tsx");
    const content = hasFilters
        ? `import { useFilterState } from "./hooks/use-filter-state";
import { FilterBar } from "./components/FilterBar";
import { GeneratedVisuals } from "./components/GeneratedVisuals";
import { filterDefs } from "./lib/generated-filter-defs";

function App() {
    const { filters, setFilter, clearFilters } = useFilterState(filterDefs.map((def) => def.key));

    return (
        <div className="mx-auto max-w-[1400px] space-y-6 px-6 py-6">
            <FilterBar
                connectorAlias="${connectorAlias}"
                defs={filterDefs}
                filters={filters}
                onChange={setFilter}
                onClear={clearFilters}
            />
            <GeneratedVisuals filters={filters} onFilterChange={setFilter} />
        </div>
    );
}

export default App;
`
        : `import { GeneratedVisuals } from "./components/GeneratedVisuals";

function App() {
    return <GeneratedVisuals />;
}

export default App;
`;
    await writeFile(appTsxPath, content, "utf-8");
}

async function main() {
    const planOnly = process.argv.includes("--plan-only");
    const replan = process.argv.includes("--replan");
    const onlyVisualId = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];

    const config = await loadConfig();
    const schema = await loadSchema();
    const targetProjectPath = path.resolve(root, config.targetProjectPath);
    const frontendSrcDir = path.join(targetProjectPath, config.frontendSrcPath ?? "src");

    const planPath = path.join(root, "output", "plan.json");
    let plan: Plan;
    if (!replan && !planOnly) {
        try {
            plan = JSON.parse(await readFile(planPath, "utf-8"));
            console.log(`Reusing cached plan from ${planPath} (pass --replan to ask GPT to re-plan).`);
        } catch {
            console.log("Step 2/5: no cached plan found — asking GPT to plan the visuals...");
            plan = await runPlan(schema, config.dashboardDescription, config.domainContext);
            await writeFile(planPath, JSON.stringify(plan, null, 2), "utf-8");
        }
    } else {
        console.log("Step 2/5: asking GPT to plan the visuals...");
        plan = await runPlan(schema, config.dashboardDescription, config.domainContext);
        await writeFile(planPath, JSON.stringify(plan, null, 2), "utf-8");
    }
    console.log(`Plan has ${plan.visuals.length} visuals: ${plan.visuals.map((v) => v.id).join(", ")}`);

    if (planOnly) {
        console.log("--plan-only set: stopping here. Review output/plan.json before running codegen.");
        return;
    }

    const visualsToRun = onlyVisualId ? plan.visuals.filter((v) => v.id === onlyVisualId) : plan.visuals;
    if (onlyVisualId && visualsToRun.length === 0) {
        throw new Error(`--only=${onlyVisualId} did not match any visual id in the plan.`);
    }

    console.log(`Filters: ${plan.filters.map((f) => f.label).join(", ") || "(none)"}`);
    await writeFilterDefsFile(frontendSrcDir, plan.filters);

    const reportLines: string[] = [];
    for (const visual of visualsToRun) {
        console.log(`Step 3/5: generating code for "${visual.id}" (${visual.type})...`);
        const result = await generateVisualWithRetry(
            schema,
            visual,
            config.connectorAlias,
            plan.filters,
            frontendSrcDir,
            targetProjectPath,
        );

        const clean = result.schemaProblems.length === 0 && !result.compileErrors;
        if (clean) {
            reportLines.push(
                result.attempts === 1
                    ? `OK: [${visual.id}] passed schema validation and compiled cleanly on the first attempt`
                    : `FIXED: [${visual.id}] passed after ${result.attempts} attempts (GPT corrected its own earlier output)`,
            );
        } else {
            reportLines.push(
                `FAILED: [${visual.id}] still broken after ${result.attempts} attempts — needs manual review:`,
                ...result.schemaProblems.map((p) => `  schema: ${p}`),
                ...(result.compileErrors ? [`  compile:\n${result.compileErrors}`] : []),
            );
            console.warn(`  "${visual.id}" still broken after ${result.attempts} attempts — flagged in generation-report.txt`);
        }
    }

    await mkdir(path.join(root, "output"), { recursive: true });
    await writeFile(path.join(root, "output", "generation-report.txt"), reportLines.join("\n"), "utf-8");

    console.log("Step 5/6: assembling generated visuals into GeneratedVisuals.tsx...");
    const includedIds = await writeGeneratedVisualsBarrel(frontendSrcDir, plan);
    console.log(`  Barrel includes: ${includedIds.join(", ") || "(none generated yet)"}`);

    console.log("Step 6/6: writing App.tsx (filter bar + generated visuals)...");
    await writeAppTsx(frontendSrcDir, config.connectorAlias, plan.filters.length > 0);
    console.log("  App.tsx written.");

    console.log("Done. See output/generation-report.txt for anything flagged.");
    console.log("Next: run `npx tsc -b` and `npx rayfin up` in the target project.");
}

main().catch((error) => {
    console.error("Generation failed:", error);
    process.exitCode = 1;
});
