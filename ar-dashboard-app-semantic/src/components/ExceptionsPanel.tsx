import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { exceptions, type ExceptionsFilters } from "@/queries/exceptions";
import { kpis } from "@/queries/kpis";
import { trend } from "@/queries/trend";

interface ExceptionsPanelProps {
    filters?: ExceptionsFilters;
}

function numberAt(row: readonly unknown[], idx: number): number | undefined {
    const value = row[idx];
    return typeof value === "number" ? value : undefined;
}

function stringAt(row: readonly unknown[], idx: number): string | undefined {
    const value = row[idx];
    return typeof value === "string" ? value : undefined;
}

function formatAed(value: number): string {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toFixed(0);
}

const WarningIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
        <path d="M12 9v4m0 4h.01M10.3 3.9 2.6 17a1.6 1.6 0 0 0 1.4 2.4h16a1.6 1.6 0 0 0 1.4-2.4L13.7 3.9a1.6 1.6 0 0 0-2.8 0Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const CriticalIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 8v5m0 3h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

function Row({ icon, tone, label, value }: { icon: React.ReactNode; tone: "warning" | "destructive"; label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-2">
            <span className={`flex items-center gap-2 text-200 ${tone === "warning" ? "text-warning" : "text-destructive"}`}>
                {icon}
                {label}
            </span>
            <span className="shrink-0 font-numeric text-200 font-semibold tabular-nums text-emphasis-foreground">{value}</span>
        </div>
    );
}

/**
 * Per-invoice P99/P1 value outliers, credit-memo total, and the month with
 * the largest swing vs. its own average — reserved status colors only
 * (never the data-series teal), each paired with an icon, not color alone.
 * Mirrors `backend/app/aggregations.py`'s `invoice_exceptions`.
 */
export function ExceptionsPanel({ filters }: ExceptionsPanelProps) {
    const exceptionsConfig = useMemo(() => exceptions(filters), [filters]);
    const kpisConfig = useMemo(() => kpis(filters), [filters]);
    const trendConfig = useMemo(() => trend(filters), [filters]);

    const exceptionsResult = useSemanticModelQuery({ connection: exceptionsConfig.connection, query: exceptionsConfig.query });
    const kpisResult = useSemanticModelQuery({ connection: kpisConfig.connection, query: kpisConfig.query });
    const trendResult = useSemanticModelQuery({ connection: trendConfig.connection, query: trendConfig.query });

    const stillLoading =
        (exceptionsResult.isLoading && !exceptionsResult.data) ||
        (kpisResult.isLoading && !kpisResult.data) ||
        (trendResult.isLoading && !trendResult.data);

    if (stillLoading) {
        return <div className="h-full min-h-40 animate-pulse rounded-2xl bg-muted" />;
    }

    if (exceptionsResult.error || exceptionsResult.data?.status === "error") {
        const message =
            exceptionsResult.error?.message ??
            (exceptionsResult.data?.status === "error" ? exceptionsResult.data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load exceptions: {message}
            </div>
        );
    }

    let highValueCount: number | undefined;
    let lowValueCount: number | undefined;
    if (exceptionsResult.data?.status === "success") {
        const cols = new Map(exceptionsResult.data.table.columns.map((c, i) => [c.name, i]));
        const row = exceptionsResult.data.table.rows[0];
        highValueCount = cols.has("[high_value_count]") ? numberAt(row, cols.get("[high_value_count]")!) : undefined;
        lowValueCount = cols.has("[low_value_count]") ? numberAt(row, cols.get("[low_value_count]")!) : undefined;
    }

    let creditMemoTotal: number | undefined;
    if (kpisResult.data?.status === "success") {
        const cols = new Map(kpisResult.data.table.columns.map((c, i) => [c.name, i]));
        creditMemoTotal = cols.has("[credit_memo_total]")
            ? numberAt(kpisResult.data.table.rows[0], cols.get("[credit_memo_total]")!)
            : undefined;
    }

    let peakSwingLabel: string | undefined;
    let peakSwingPct: number | undefined;
    if (trendResult.data?.status === "success") {
        const cols = new Map(trendResult.data.table.columns.map((c, i) => [c.name, i]));
        const seriesIdx = cols.get("[series]");
        const amountIdx = cols.get("[MonthAmount]");
        const labelIdx = cols.get("Dim - Dates[Month_Name_Short]");
        if (seriesIdx !== undefined && amountIdx !== undefined && labelIdx !== undefined) {
            const currentYearRows = trendResult.data.table.rows.filter((r) => stringAt(r, seriesIdx) === "Current Year");
            const amounts = currentYearRows.map((r) => numberAt(r, amountIdx) ?? 0);
            if (amounts.length > 0) {
                const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
                if (mean !== 0) {
                    let bestSwing = -Infinity;
                    let bestIndex = 0;
                    amounts.forEach((amount, i) => {
                        const swing = Math.abs(((amount - mean) / Math.abs(mean)) * 100);
                        if (swing > bestSwing) {
                            bestSwing = swing;
                            bestIndex = i;
                        }
                    });
                    peakSwingLabel = stringAt(currentYearRows[bestIndex], labelIdx);
                    peakSwingPct = bestSwing;
                }
            }
        }
    }

    return (
        <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Exceptions</h3>
            <div className="flex flex-1 flex-col justify-center gap-3">
                {highValueCount !== undefined && (
                    <Row icon={WarningIcon} tone="warning" label="High-value outliers" value={String(highValueCount)} />
                )}
                {lowValueCount !== undefined && (
                    <Row icon={WarningIcon} tone="warning" label="Low-value outliers" value={String(lowValueCount)} />
                )}
                {creditMemoTotal !== undefined && (
                    <Row icon={CriticalIcon} tone="destructive" label="Credit memos" value={`AED ${formatAed(Math.abs(creditMemoTotal))}`} />
                )}
                {peakSwingLabel !== undefined && peakSwingPct !== undefined && (
                    <Row icon={WarningIcon} tone="warning" label={`${peakSwingLabel} swing`} value={`${peakSwingPct.toFixed(0)}%`} />
                )}
            </div>
        </div>
    );
}
