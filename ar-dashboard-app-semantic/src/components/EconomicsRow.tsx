import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { economics, type EconomicsFilters } from "@/queries/economics";

function formatAed(value: number): string {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toFixed(0);
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-100 font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
            <span className="font-numeric text-400 font-semibold tabular-nums text-emphasis-foreground">{value}</span>
        </div>
    );
}

interface EconomicsRowProps {
    filters?: EconomicsFilters;
}

/** Small secondary stats — median invoice value, and per-customer amount/volume. */
export function EconomicsRow({ filters }: EconomicsRowProps) {
    const config = useMemo(() => economics(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    if (isLoading && !data) {
        return <div className="h-full min-h-32 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load economics: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No data available for this selection.
            </div>
        );
    }

    const row = data.table.rows[0];
    const indexByColumn = new Map(data.table.columns.map((c, i) => [c.name, i]));
    const get = (key: string): number => {
        const idx = indexByColumn.get(key);
        const value = idx === undefined ? undefined : row[idx];
        return typeof value === "number" ? value : 0;
    };

    return (
        <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Economics</h3>
            <div className="flex flex-1 flex-col justify-center gap-3">
                <Stat label="Median Invoice Value" value={`AED ${formatAed(get("[median_invoice_value]"))}`} />
                <Stat label="Invoices / Customer" value={get("[invoices_per_customer]").toFixed(1)} />
                <Stat label="Amount / Customer" value={`AED ${formatAed(get("[amount_per_customer]"))}`} />
            </div>
        </div>
    );
}
