// Generic filter-to-DAX translation — works for any dimension table/column, not a fixed domain.
import type { DashboardFilters } from "./filters";

export interface FilterDef {
    key: string;
    label: string;
    /** The dimension table this filter's values come from, and that filters the fact table via its relationship. */
    table: string;
    /** The display/value column on that table. */
    column: string;
    /** "dropdown" (default when omitted) renders in the global filter bar. "click" is set only by
     *  a visual's own click-to-cross-filter interaction and is never rendered as a dropdown. */
    interaction?: "dropdown" | "click";
    /**
     * This column's real schema dataType, collapsed to how it must be compared in DAX: "number"
     * for Integer/decimal columns, "date" for Date/DateTime columns, "text" for everything else.
     * DAX's comparison operators reject comparing a numeric OR a date column to a plain text
     * literal outright (both confirmed live) — and every filter value that reaches here arrives as
     * a plain JS string regardless of the column's real type (a native `<select>` and a chart click
     * handler both always produce a string), so that runtime type was never a safe signal. This
     * declared field is the only reliable one. A "date" value must be a parseable text date (e.g.
     * "2026-01-01"), never a raw epoch-millisecond number stringified — the caller is responsible
     * for formatting it that way before it ever reaches here.
     */
    valueType: "text" | "number" | "date";
}

function escapeDaxStringLiteral(value: string): string {
    return value.replace(/"/g, '""');
}

export function buildFilterConditions(filters: DashboardFilters | undefined, defs: readonly FilterDef[]): string[] {
    const conditions: string[] = [];
    if (!filters) return conditions;
    for (const def of defs) {
        const value = filters[def.key];
        if (value === undefined) continue;
        const literal =
            def.valueType === "number"
                ? String(value)
                : def.valueType === "date"
                  ? `DATEVALUE("${escapeDaxStringLiteral(String(value))}")`
                  : `"${escapeDaxStringLiteral(String(value))}"`;
        conditions.push(`FILTER('${def.table}', '${def.table}'[${def.column}] = ${literal})`);
    }
    return conditions;
}

/** Splices `conditions` into a `.dax` template's `/*FILTERS*\/` marker as extra CALCULATETABLE arguments. */
export function applyFilterConditions(baseQuery: string, conditions: string[]): string {
    const replacement = conditions.length > 0 ? `,\n            ${conditions.join(",\n            ")}` : "";
    return baseQuery.replace("/*FILTERS*/", replacement);
}
