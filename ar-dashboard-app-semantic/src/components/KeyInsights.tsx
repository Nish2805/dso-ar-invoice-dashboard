import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { kpis, type KpiFilters } from "@/queries/kpis";
import { trend } from "@/queries/trend";
import { concentration } from "@/queries/concentration";
import { invoiceTypeContribution, RAW_NAME_COLUMN, RAW_AMOUNT_COLUMN } from "@/queries/invoice-type-contribution";

interface KeyInsightsProps {
    filters?: KpiFilters;
}

const CheckIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="mt-0.5 h-4 w-4 shrink-0 text-brand">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="m8 12.5 2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

function numberAt(row: readonly unknown[], idx: number): number | undefined {
    const value = row[idx];
    return typeof value === "number" ? value : undefined;
}

function stringAt(row: readonly unknown[], idx: number): string | undefined {
    const value = row[idx];
    return typeof value === "string" ? value : undefined;
}

/**
 * Rule-based insight sentences — plain arithmetic over data already fetched
 * elsewhere in the dashboard, not an LLM. Mirrors
 * `backend/app/aggregations.py`'s `key_insights`. Any one data source failing
 * just drops its sentence rather than blocking the whole panel.
 */
export function KeyInsights({ filters }: KeyInsightsProps) {
    const kpisConfig = useMemo(() => kpis(filters), [filters]);
    const trendConfig = useMemo(() => trend(filters), [filters]);
    const concentrationConfig = useMemo(() => concentration(filters), [filters]);
    const typeConfig = useMemo(() => invoiceTypeContribution(filters), [filters]);

    const kpisResult = useSemanticModelQuery({ connection: kpisConfig.connection, query: kpisConfig.query });
    const trendResult = useSemanticModelQuery({ connection: trendConfig.connection, query: trendConfig.query });
    const concentrationResult = useSemanticModelQuery({ connection: concentrationConfig.connection, query: concentrationConfig.query });
    const typeResult = useSemanticModelQuery({ connection: typeConfig.connection, query: typeConfig.query });

    const stillLoading =
        (kpisResult.isLoading && !kpisResult.data) ||
        (trendResult.isLoading && !trendResult.data) ||
        (concentrationResult.isLoading && !concentrationResult.data) ||
        (typeResult.isLoading && !typeResult.data);

    if (stillLoading) {
        return <div className="h-full min-h-40 animate-pulse rounded-2xl bg-muted" />;
    }

    const insights: string[] = [];

    // 1. YoY direction
    if (kpisResult.data?.status === "success") {
        const row = kpisResult.data.table.rows[0];
        const idx = new Map(kpisResult.data.table.columns.map((c, i) => [c.name, i]));
        const yoy = idx.has("[yoy_growth_pct]") ? numberAt(row, idx.get("[yoy_growth_pct]")!) : undefined;
        const currYear = idx.has("[yoy_current_year]") ? numberAt(row, idx.get("[yoy_current_year]")!) : undefined;
        const prevYear = idx.has("[yoy_previous_year]") ? numberAt(row, idx.get("[yoy_previous_year]")!) : undefined;
        if (yoy !== undefined && currYear !== undefined && prevYear !== undefined) {
            const direction = yoy >= 0 ? "increased" : "decreased";
            insights.push(
                `Invoice value ${direction} ${Math.abs(yoy).toFixed(1)}% year-over-year (${prevYear} → ${currYear}).`,
            );
        }
    }

    // 2. Peak month within the current year (from the amount trend's "Current Year" series)
    if (trendResult.data?.status === "success") {
        const cols = new Map(trendResult.data.table.columns.map((c, i) => [c.name, i]));
        const seriesIdx = cols.get("[series]");
        const amountIdx = cols.get("[MonthAmount]");
        const labelIdx = cols.get("Dim - Dates[Month_Name_Short]");
        const yearIdx = cols.get("Dim - Dates[Year]");
        if (seriesIdx !== undefined && amountIdx !== undefined && labelIdx !== undefined) {
            const currentYearRows = trendResult.data.table.rows.filter((r) => stringAt(r, seriesIdx) === "Current Year");
            const amounts = currentYearRows.map((r) => numberAt(r, amountIdx) ?? 0);
            if (amounts.length > 0) {
                const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
                if (mean !== 0) {
                    let peakRow = currentYearRows[0];
                    let peakAmount = amounts[0];
                    for (let i = 1; i < currentYearRows.length; i++) {
                        if (amounts[i] > peakAmount) {
                            peakAmount = amounts[i];
                            peakRow = currentYearRows[i];
                        }
                    }
                    const peakLabel = stringAt(peakRow, labelIdx);
                    const peakYear = yearIdx !== undefined ? numberAt(peakRow, yearIdx) : undefined;
                    const pctAboveAvg = ((peakAmount - mean) / Math.abs(mean)) * 100;
                    if (peakLabel) {
                        insights.push(
                            `${peakLabel}${peakYear !== undefined ? ` ${peakYear}` : ""} generated the highest invoice value, ${pctAboveAvg.toFixed(0)}% above the monthly average.`,
                        );
                    }
                }
            }
        }
    }

    // 3. Customer concentration
    if (concentrationResult.data?.status === "success") {
        const cols = new Map(concentrationResult.data.table.columns.map((c, i) => [c.name, i]));
        const segmentIdx = cols.get("[segment]");
        const amountIdx = cols.get("[Amount]");
        if (segmentIdx !== undefined && amountIdx !== undefined) {
            const rows = concentrationResult.data.table.rows;
            const total = rows.reduce((sum, r) => sum + (numberAt(r, amountIdx) ?? 0), 0);
            const topRow = rows.find((r) => stringAt(r, segmentIdx) === "Top 10 Customers");
            const topAmount = topRow ? (numberAt(topRow, amountIdx) ?? 0) : 0;
            if (total !== 0) {
                insights.push(`Top 10 Customers represent ${((topAmount / total) * 100).toFixed(0)}% of total billing.`);
            }
        }
    }

    // 4. Leading invoice type
    if (typeResult.data?.status === "success" && kpisResult.data?.status === "success") {
        const typeCols = new Map(typeResult.data.table.columns.map((c, i) => [c.name, i]));
        const nameIdx = typeCols.get(RAW_NAME_COLUMN);
        const amountIdx = typeCols.get(RAW_AMOUNT_COLUMN);
        const kpiCols = new Map(kpisResult.data.table.columns.map((c, i) => [c.name, i]));
        const totalIdx = kpiCols.get("[total_amount]");
        const totalAmount = totalIdx !== undefined ? numberAt(kpisResult.data.table.rows[0], totalIdx) : undefined;
        if (nameIdx !== undefined && amountIdx !== undefined && totalAmount) {
            const leader = typeResult.data.table.rows[0];
            const leaderName = stringAt(leader, nameIdx);
            const leaderAmount = numberAt(leader, amountIdx);
            if (leaderName !== undefined && leaderAmount !== undefined) {
                const share = (leaderAmount / totalAmount) * 100;
                insights.push(`"${leaderName}" is the largest invoice type, contributing ${share.toFixed(0)}% of total value.`);
            }
        }
    }

    return (
        <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Key Insights</h3>
            {insights.length === 0 ? (
                <p className="text-200 text-muted-foreground">No insights available for this selection.</p>
            ) : (
                <ul className="flex-1 space-y-2.5">
                    {insights.map((text, i) => (
                        <li key={i} className="flex items-start gap-2 text-200 text-foreground">
                            {CheckIcon}
                            <span>{text}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
