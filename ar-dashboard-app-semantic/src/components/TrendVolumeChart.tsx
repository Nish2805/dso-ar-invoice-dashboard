import { useMemo } from "react";
import type { InteractionEvent } from "@microsoft/fabric-visuals-core";
import { VegaVisual } from "@microsoft/fabric-visuals";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { useThemeContext } from "@/hooks/theme.context";
import { toDataTable } from "@/lib/to-data-table";
import { withThemeColors } from "@/lib/theme-vega-colors";
import { withYearLabels } from "@/lib/vega-dynamic-labels";
import { trendVolume, type TrendVolumeFilters } from "@/queries/trend-volume";

type TrendVolumeQueryData = ReturnType<typeof useSemanticModelQuery>["data"];

/** Pulls the real year number for one series value ("Current Year"/"Prior Year") out of the raw query result. */
function extractYearForSeries(data: TrendVolumeQueryData, seriesValue: string): number | undefined {
    if (!data || data.status !== "success") return undefined;
    const cols = new Map(data.table.columns.map((c, i) => [c.name, i]));
    const seriesIdx = cols.get("[series]");
    const yearIdx = cols.get("Dim - Dates[Year]");
    if (seriesIdx === undefined || yearIdx === undefined) return undefined;
    const row = data.table.rows.find((r) => r[seriesIdx] === seriesValue);
    const value = row?.[yearIdx];
    return typeof value === "number" ? value : undefined;
}

interface TrendVolumeChartProps {
    filters?: TrendVolumeFilters;
    onMonthRangeChange: (monthFrom: number | undefined, monthTo: number | undefined) => void;
}

/**
 * Current-vs-prior-year monthly invoice COUNT — the volume counterpart to
 * `TrendChart` (amount). Same drag-to-filter month-range brush, feeding the
 * same shared `monthFrom`/`monthTo` filters every other section reacts to.
 */
export function TrendVolumeChart({ filters, onMonthRangeChange }: TrendVolumeChartProps) {
    const { theme, isDark } = useThemeContext();
    const config = useMemo(() => trendVolume(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({
        connection: config.connection,
        query: config.query,
    });
    const currentYear = useMemo(() => extractYearForSeries(data, "Current Year"), [data]);
    const previousYear = useMemo(() => extractYearForSeries(data, "Prior Year"), [data]);
    const vegaLiteSpec = useMemo(
        () => withYearLabels(withThemeColors(config.vegaLiteSpec, isDark), currentYear, previousYear),
        [config.vegaLiteSpec, isDark, currentYear, previousYear],
    );

    function handleInteraction(events: InteractionEvent[]) {
        for (const event of events) {
            if (event.action === "clear") {
                onMonthRangeChange(undefined, undefined);
                continue;
            }
            for (const selection of event.selections) {
                const monthPredicate = selection.predicates.find((p) => p.name === "month");
                if (!monthPredicate) continue;

                if (monthPredicate.type === "range") {
                    const min = typeof monthPredicate.min === "number" ? Math.round(monthPredicate.min) : undefined;
                    const max = typeof monthPredicate.max === "number" ? Math.round(monthPredicate.max) : undefined;
                    onMonthRangeChange(min, max);
                } else if (monthPredicate.type === "set") {
                    const values = monthPredicate.values.filter((v): v is number => typeof v === "number");
                    if (values.length > 0) {
                        onMonthRangeChange(Math.min(...values), Math.max(...values));
                    }
                }
            }
        }
    }

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load the invoice volume trend: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No trend data available for this selection.
            </div>
        );
    }

    const table = toDataTable(data.table, config.columnMetadata);

    return (
        <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Invoice Volume Trend</h3>
            <div className="mt-2 flex-1">
                <VegaVisual spec={vegaLiteSpec} data={table} theme={theme} onInteraction={handleInteraction} chromeless />
            </div>
            <p className="mt-2 text-100 text-muted-foreground">Drag across the chart to filter by that month range.</p>
        </div>
    );
}
