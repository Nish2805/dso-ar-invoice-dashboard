import { useMemo } from "react";
import { VegaVisual } from "@microsoft/fabric-visuals";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { useThemeContext } from "@/hooks/theme.context";
import { toDataTable } from "@/lib/to-data-table";
import { withThemeColors } from "@/lib/theme-vega-colors";
import { concentration, type ConcentrationFilters } from "@/queries/concentration";

interface ConcentrationDonutProps {
    filters?: ConcentrationFilters;
}

/** Top 10 customers' amount vs. everyone else's — a 2-slice concentration donut. */
export function ConcentrationDonut({ filters }: ConcentrationDonutProps) {
    const { theme, isDark } = useThemeContext();
    const config = useMemo(() => concentration(filters), [filters]);
    const vegaLiteSpec = useMemo(() => withThemeColors(config.vegaLiteSpec, isDark), [config.vegaLiteSpec, isDark]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load customer concentration: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No concentration data available for this selection.
            </div>
        );
    }

    const table = toDataTable(data.table, config.columnMetadata);

    return (
        <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Customer Concentration</h3>
            <div className="mt-2 flex-1">
                <VegaVisual spec={vegaLiteSpec} data={table} theme={theme} chromeless />
            </div>
        </div>
    );
}
