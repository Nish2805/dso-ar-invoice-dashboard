import { useMemo } from "react";
import type { InteractionEvent } from "@microsoft/fabric-visuals-core";
import { DropdownSlicer } from "@microsoft/fabric-slicers";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { useThemeContext } from "@/hooks/theme.context";
import { toDataTable } from "@/lib/to-data-table";
import { entityOptions, invoiceTypeOptions, trxClassOptions, yearOptions } from "@/queries/filter-options";
import { MONTH_SHORT_NAMES, type DashboardFilters } from "@/lib/filters";

interface FilterBarProps {
    filters: DashboardFilters;
    setFilter: <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => void;
    clearFilters: () => void;
}

function firstStringValue(event: InteractionEvent): string | undefined {
    if (event.action !== "select") return undefined;
    for (const selection of event.selections) {
        for (const p of selection.predicates) {
            if (p.type === "set") {
                const v = p.values.find((val): val is string => typeof val === "string");
                if (v !== undefined) return v;
            }
        }
    }
    return undefined;
}

/** One dropdown slicer backed by a tiny reference-list query, wired to one `DashboardFilters` key. */
function QueryDropdown({
    title,
    column,
    query,
    value,
    onChange,
}: {
    title: string;
    column: string;
    query: { connection: string; query: string };
    value: string | undefined;
    onChange: (value: string | undefined) => void;
}) {
    const { theme } = useThemeContext();
    const { data, isLoading } = useSemanticModelQuery(query);

    const table = useMemo(() => {
        if (data?.status !== "success") return undefined;
        return toDataTable(data.table, {});
    }, [data]);

    function handleInteraction(events: InteractionEvent[]) {
        for (const event of events) {
            if (event.action === "clear") {
                onChange(undefined);
                continue;
            }
            onChange(firstStringValue(event));
        }
    }

    if (isLoading || !table) {
        return <div className="h-[58px] w-40 animate-pulse rounded-lg bg-muted" />;
    }

    return (
        <div className="w-40">
            <DropdownSlicer
                data={table}
                column={column}
                title={title}
                theme={theme}
                selection={value === undefined ? null : [value]}
                onInteraction={handleInteraction}
                displayOptions={{ showSearch: true }}
            />
        </div>
    );
}

function YearSelect({ value, onChange }: { value: number | undefined; onChange: (v: number | undefined) => void }) {
    const { data, isLoading } = useSemanticModelQuery(yearOptions);
    const years = useMemo(() => {
        if (data?.status !== "success") return [];
        const idx = data.table.columns.findIndex((c) => c.name === "Dim - Dates[Year]");
        if (idx < 0) return [];
        return data.table.rows
            .map((row) => row[idx])
            .filter((v): v is number => typeof v === "number")
            .sort((a, b) => b - a);
    }, [data]);

    if (isLoading) {
        return <div className="h-[58px] w-24 animate-pulse rounded-lg bg-muted" />;
    }

    return (
        <div className="w-24">
            <label className="block text-100 font-medium text-muted-foreground">Year</label>
            <select
                className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-200 text-foreground"
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
            >
                <option value="">All</option>
                {years.map((y) => (
                    <option key={y} value={y}>
                        {y}
                    </option>
                ))}
            </select>
        </div>
    );
}

export function FilterBar({ filters, setFilter, clearFilters }: FilterBarProps) {
    const hasAnyFilter = Boolean(filters.entity || filters.invoiceType || filters.trxClass || filters.year || filters.month);

    return (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-3 shadow-container-2">
            <QueryDropdown
                title="Entity"
                column="Dim - Business Unit[Business Name]"
                query={entityOptions}
                value={filters.entity}
                onChange={(v) => setFilter("entity", v)}
            />
            <QueryDropdown
                title="Invoice Type"
                column="Dim - Record Type[Name]"
                query={invoiceTypeOptions}
                value={filters.invoiceType}
                onChange={(v) => setFilter("invoiceType", v)}
            />
            <QueryDropdown
                title="Transaction Class"
                column="Fact - AR Invoice[Transaction Class]"
                query={trxClassOptions}
                value={filters.trxClass}
                onChange={(v) => setFilter("trxClass", v)}
            />
            <YearSelect value={filters.year} onChange={(v) => setFilter("year", v)} />
            <div className="w-28">
                <label className="block text-100 font-medium text-muted-foreground">Month</label>
                <select
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-200 text-foreground"
                    value={filters.month ?? ""}
                    onChange={(e) => setFilter("month", e.target.value === "" ? undefined : Number(e.target.value))}
                >
                    <option value="">All</option>
                    {MONTH_SHORT_NAMES.map((name, i) => (
                        <option key={name} value={i + 1}>
                            {name}
                        </option>
                    ))}
                </select>
            </div>
            {hasAnyFilter && (
                <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 rounded-lg border border-border px-3 text-200 font-medium text-muted-foreground transition hover:border-destructive hover:text-destructive"
                >
                    Clear filters
                </button>
            )}
        </div>
    );
}
