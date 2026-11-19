// Reads schema.json from the target Fabric App's semantic-model connector by running the four
// INFO.VIEW.* DAX queries in extract/queries/ through the `rayfin connector invoke` CLI.
//
// Verified live (2026-11-16) against the real `diezfinance` connector:
// - `--file` takes a JSON file shaped `{ "query": "<dax text>" }`, not a raw .dax file.
// - `--json` output is `{ status: "ok", output: { status: "success", table: { columns, rows } } }`
//   where columns come back bracketed (e.g. "[Name]") and rows are arrays, positional to columns.

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, readdir, rm } from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");

interface Config {
    targetProjectPath: string;
    connectorAlias: string;
    dashboardDescription: string;
}

interface SchemaTable {
    name: string;
}

interface SchemaColumn {
    table: string;
    column: string;
    dataType: string;
    /** Hidden from the report UI, but still fully queryable via DAX — not excluded from this schema. */
    isHidden: boolean;
    /**
     * Real distinct-value count, sampled live for Text/Date/DateTime/Integer columns (cheap to
     * compute — one query per table, not per column — and the cases that matter most: is this a
     * viable low-cardinality filter, does this date column actually vary enough to support a
     * trend chart, and do calendar attributes like Year/Month/Quarter (always Integer in this
     * kind of model) have few enough values to be a dropdown). Absent for other data types
     * (e.g. real-valued amount columns), or if sampling that table failed.
     */
    distinctCount?: number;
    /**
     * Real unfiltered SUM, sampled live for Number columns — the only cheap, meaningful signal for
     * a decimal/currency column (too many distinct values for distinctCount to mean anything).
     * This is what lets the plan/codegen steps tell a genuinely populated amount column (e.g.
     * "Line Revenue Amount": a real, large total) from one that's structurally blank or always
     * zero for this data (e.g. a "remaining balance" field nothing in this export ever populates)
     * — by measuring it, not assuming a promising-sounding column name holds real data. Absent for
     * non-Number columns, or if sampling that table failed.
     */
    sampleTotal?: number;
}

interface SchemaMeasure {
    table: string;
    measure: string;
    expression: string;
    dataType: string;
    isHidden: boolean;
}

interface SchemaRelationship {
    fromTable: string;
    fromColumn: string;
    toTable: string;
    toColumn: string;
}

interface ModelSchema {
    extractedAt: string;
    tables: SchemaTable[];
    columns: SchemaColumn[];
    measures: SchemaMeasure[];
    relationships: SchemaRelationship[];
}

interface RawResult {
    columns: string[];
    rows: string[][];
}

async function loadConfig(): Promise<Config> {
    return JSON.parse(await readFile(path.join(root, "config.json"), "utf-8"));
}

/** Runs one DAX query text through the target project's connector, returns bracket-stripped columns + rows. */
async function runInvoke(targetProjectPath: string, connectorAlias: string, daxQuery: string, tag: string): Promise<RawResult> {
    // The CLI refuses a `--file` path outside the target project, so the request file has to be
    // written (and cleaned up) inside the target project itself, not this tool's own output/.
    const requestFileName = `.generator-invoke-${tag}.json`;
    const requestPath = path.join(targetProjectPath, requestFileName);
    await writeFile(requestPath, JSON.stringify({ query: daxQuery }), "utf-8");

    try {
        const { stdout } = await execFileAsync(
            "npx",
            ["rayfin", "connector", "invoke", connectorAlias, "executeQuery", "--file", requestFileName, "--json"],
            { cwd: targetProjectPath, shell: true, maxBuffer: 1024 * 1024 * 20 },
        );
        const parsed = JSON.parse(stdout);
        if (parsed.status !== "ok" || parsed.output?.status !== "success") {
            throw new Error(`Query "${tag}" failed: ${JSON.stringify(parsed)}`);
        }

        // The CLI inlines only a preview (20 rows, or whatever fits --max-inline-bytes, default
        // 8192) once a result is large enough, and writes the FULL result to `outputFile` instead
        // — silently, with no error. Found live: the unfiltered columns query reported 20 rows
        // inline while the real count was 262. Always prefer outputFile when truncation happened.
        const output = parsed.outputTruncated
            ? JSON.parse(await readFile(parsed.outputFile, "utf-8"))
            : parsed.output;

        const columns: string[] = output.table.columns.map((c: { name: string }) => c.name.replace(/^\[|\]$/g, ""));
        const rows: string[][] = output.table.rows;
        return { columns, rows };
    } finally {
        await rm(requestPath, { force: true });
    }
}

function toRecords(result: RawResult): Record<string, string>[] {
    return result.rows.map((row) => Object.fromEntries(result.columns.map((col, i) => [col, row[i]])));
}

/** DAX booleans can come back as either a JSON boolean or the string "True"/"False" over this wire format. */
function isTruthy(value: unknown): boolean {
    return value === true || String(value).toLowerCase() === "true";
}

const SAMPLED_DATA_TYPES = new Set(["Text", "Date", "DateTime", "Integer"]);
const NUMBER_DATA_TYPES = new Set(["Number", "Decimal", "Currency"]);

/**
 * Real distinct-value counts for Text/Date/DateTime columns, sampled live — one query per table
 * (every candidate column in a single EVALUATE ROW(...), not one query per column) so this stays
 * cheap even across many tables. This is what lets the plan step tell a genuine low-cardinality
 * filter candidate from a high-cardinality one, and a real multi-point trend from a column that
 * only ever holds one value (e.g. a snapshot date) — by measuring it, not guessing from its name.
 */
async function extractDistinctCounts(
    targetProjectPath: string,
    connectorAlias: string,
    tables: SchemaTable[],
    columns: SchemaColumn[],
): Promise<Map<string, number>> {
    const distinctByKey = new Map<string, number>();

    for (const table of tables) {
        const candidates = columns.filter(
            (c) => c.table === table.name && SAMPLED_DATA_TYPES.has(c.dataType) && !c.column.startsWith("RowNumber-"),
        );
        if (candidates.length === 0) continue;

        const exprs = candidates
            .map((c, i) => `"c${i}", COUNTROWS(DISTINCT('${table.name}'[${c.column}]))`)
            .join(",\n        ");
        const query = `EVALUATE ROW(\n        ${exprs}\n    )`;
        const tag = `distinct-${table.name.replace(/[^a-z0-9]/gi, "_")}`;

        console.log(`  Sampling distinct counts for "${table.name}" (${candidates.length} column(s))...`);
        const result = await runInvoke(targetProjectPath, connectorAlias, query, tag);
        const record = toRecords(result)[0] ?? {};
        candidates.forEach((c, i) => {
            const value = Number(record[`c${i}`]);
            if (Number.isFinite(value)) {
                distinctByKey.set(`${c.table}::${c.column}`, value);
            }
        });
    }

    return distinctByKey;
}

/**
 * Real unfiltered SUM for every Number column, sampled live the same way as distinct counts — one
 * query per table, every candidate column batched into a single EVALUATE ROW(...). This is what
 * stops GPT from picking a plausibly-named but structurally-empty amount column for a KPI: it can
 * see the real total before deciding, instead of guessing from the column name alone.
 */
async function extractNumberTotals(
    targetProjectPath: string,
    connectorAlias: string,
    tables: SchemaTable[],
    columns: SchemaColumn[],
): Promise<Map<string, number>> {
    const totalByKey = new Map<string, number>();

    for (const table of tables) {
        const candidates = columns.filter((c) => c.table === table.name && NUMBER_DATA_TYPES.has(c.dataType));
        if (candidates.length === 0) continue;

        const exprs = candidates.map((c, i) => `"c${i}", SUM('${table.name}'[${c.column}])`).join(",\n        ");
        const query = `EVALUATE ROW(\n        ${exprs}\n    )`;
        const tag = `total-${table.name.replace(/[^a-z0-9]/gi, "_")}`;

        console.log(`  Sampling real totals for "${table.name}" (${candidates.length} number column(s))...`);
        const result = await runInvoke(targetProjectPath, connectorAlias, query, tag);
        const record = toRecords(result)[0] ?? {};
        candidates.forEach((c, i) => {
            const value = Number(record[`c${i}`]);
            if (Number.isFinite(value)) {
                totalByKey.set(`${c.table}::${c.column}`, value);
            }
        });
    }

    return totalByKey;
}

async function main() {
    const config = await loadConfig();
    const queriesDir = path.resolve(import.meta.dirname, "queries");
    const targetProjectPath = path.resolve(root, config.targetProjectPath);

    const files = await readdir(queriesDir);
    const daxByKey = new Map<string, string>();
    for (const file of files) {
        if (!file.endsWith(".dax")) continue;
        const key = path.basename(file, ".dax");
        const content = await readFile(path.join(queriesDir, file), "utf-8");
        // Strip leading `//` comment lines (e.g. the measures.dax provenance note) — DAX allows
        // them, but keeping the wire payload as just the query avoids any ambiguity in --file.
        const cleaned = content
            .split("\n")
            .filter((line) => !line.trim().startsWith("//"))
            .join("\n")
            .trim();
        daxByKey.set(key, cleaned);
    }

    console.log("Extracting tables...");
    const tables = toRecords(await runInvoke(targetProjectPath, config.connectorAlias, daxByKey.get("tables")!, "tables")).map(
        (r): SchemaTable => ({ name: r.Name }),
    );

    console.log("Extracting columns...");
    const columns = toRecords(await runInvoke(targetProjectPath, config.connectorAlias, daxByKey.get("columns")!, "columns")).map(
        (r): SchemaColumn => ({ table: r.Table, column: r.Column, dataType: r.DataType, isHidden: isTruthy(r.IsHidden) }),
    );

    console.log("Sampling real distinct-value counts (Text/Date/DateTime/Integer columns)...");
    const distinctCounts = await extractDistinctCounts(targetProjectPath, config.connectorAlias, tables, columns);
    for (const c of columns) {
        const value = distinctCounts.get(`${c.table}::${c.column}`);
        if (value !== undefined) c.distinctCount = value;
    }

    console.log("Sampling real totals (Number columns)...");
    const numberTotals = await extractNumberTotals(targetProjectPath, config.connectorAlias, tables, columns);
    for (const c of columns) {
        const value = numberTotals.get(`${c.table}::${c.column}`);
        if (value !== undefined) c.sampleTotal = value;
    }

    console.log("Extracting measures...");
    const measures = toRecords(await runInvoke(targetProjectPath, config.connectorAlias, daxByKey.get("measures")!, "measures")).map(
        (r): SchemaMeasure => ({
            table: r.Table,
            measure: r.Measure,
            expression: r.Expression,
            dataType: r.DataType,
            isHidden: isTruthy(r.IsHidden),
        }),
    );

    console.log("Extracting relationships...");
    const relationships = toRecords(
        await runInvoke(targetProjectPath, config.connectorAlias, daxByKey.get("relationships")!, "relationships"),
    ).map((r): SchemaRelationship => ({ fromTable: r.FromTable, fromColumn: r.FromColumn, toTable: r.ToTable, toColumn: r.ToColumn }));

    const schema: ModelSchema = {
        extractedAt: new Date().toISOString(),
        tables,
        columns,
        measures,
        relationships,
    };

    const outPath = path.join(root, "output", "schema.json");
    await writeFile(outPath, JSON.stringify(schema, null, 2), "utf-8");
    console.log(
        `Schema written to ${outPath} (${tables.length} tables, ${columns.length} columns, ${measures.length} measures, ${relationships.length} relationships)`,
    );
}

main().catch((error) => {
    console.error("Schema extraction failed:", error);
    process.exitCode = 1;
});
