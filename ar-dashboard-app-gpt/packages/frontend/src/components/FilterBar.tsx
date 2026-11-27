// Generic filter bar — each dropdown fetches its own DISTINCT values live from the dimension
// table/column named in its FilterDef, so no per-filter query files need to be generated.
import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import type { DashboardFilters } from "@/lib/filters";
import type { FilterDef } from "@/lib/filter-conditions";

// Dimension tables (e.g. the date calendar) span a wider range than the fact data actually
// uses, so dropdown options are scoped to rows with at least one related invoice — otherwise
// Year/Month show a decade of empty values nothing in this dashboard ever has data for.
const FACT_TABLE = "Fact - AR Invoice";

interface FilterDropdownProps {
    connectorAlias: string;
    def: FilterDef;
    value: string | number | undefined;
    onChange: (value: string | undefined) => void;
}

function FilterDropdown({ connectorAlias, def, value, onChange }: FilterDropdownProps) {
    const query = useMemo(
        () =>
            `EVALUATE DISTINCT(SELECTCOLUMNS(FILTER('${def.table}', COUNTROWS(RELATEDTABLE('${FACT_TABLE}')) > 0), "Value", '${def.table}'[${def.column}]))`,
        [def.table, def.column],
    );
    const { data, isLoading, error } = useSemanticModelQuery({ connection: connectorAlias, query });
    const hasError = Boolean(error) || data?.status === "error";
    // Dimension columns can be Text OR a numeric type (e.g. a Year/Month Integer column) — accept
    // both, not just strings, or every numeric-backed dropdown (Year, Month, ...) renders empty.
    const options =
        data?.status === "success"
            ? data.table.rows
                  .map((row) => row[0])
                  .filter((v): v is string | number => (typeof v === "string" && v.length > 0) || typeof v === "number")
                  .map((v) => String(v))
                  .sort()
            : [];

    return (
        <select
            aria-label={def.label}
            disabled={isLoading || hasError}
            className="h-9 min-w-[9rem] rounded-lg border border-border bg-card px-3 text-200 text-foreground disabled:opacity-60"
            value={value === undefined ? "" : String(value)}
            onChange={(e) => onChange(e.target.value || undefined)}
        >
            <option value="">
                {isLoading ? `${def.label}: Loading…` : hasError ? `${def.label}: Unavailable` : `${def.label}: All`}
            </option>
            {options.map((opt) => (
                <option key={opt} value={opt}>
                    {opt}
                </option>
            ))}
        </select>
    );
}

interface FilterBarProps {
    connectorAlias: string;
    defs: readonly FilterDef[];
    filters: DashboardFilters;
    onChange: (key: string, value: string | undefined) => void;
    onClear: () => void;
}

export function FilterBar({ connectorAlias, defs, filters, onChange, onClear }: FilterBarProps) {
    const dropdownDefs = defs.filter((def) => def.interaction !== "click");
    // "click" defs aren't rendered as dropdowns, but when a chart click has set one, show it as a
    // removable chip so it's visible (and clearable) from the filter bar, not just from re-clicking
    // the exact same mark in whichever visual set it.
    const clickDefs = defs.filter((def) => def.interaction === "click" && filters[def.key] !== undefined);
    const hasActive = Object.keys(filters).length > 0;

    return (
        <div className="flex flex-wrap items-center gap-3">
            {dropdownDefs.map((def) => (
                <FilterDropdown
                    key={def.key}
                    connectorAlias={connectorAlias}
                    def={def}
                    value={filters[def.key]}
                    onChange={(value) => onChange(def.key, value)}
                />
            ))}
            {clickDefs.map((def) => (
                <button
                    key={def.key}
                    type="button"
                    onClick={() => onChange(def.key, undefined)}
                    className="flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-200 font-medium text-brand"
                    title={`Clear ${def.label} filter`}
                >
                    {def.label}: {String(filters[def.key])}
                    <span aria-hidden="true">×</span>
                </button>
            ))}
            {hasActive && (
                <button type="button" onClick={onClear} className="text-200 font-semibold text-brand underline">
                    Clear filters
                </button>
            )}
        </div>
    );
}
