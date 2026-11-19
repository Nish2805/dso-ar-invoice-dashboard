//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { useCountUp } from "@/hooks/use-count-up";
import { useMemo } from "react";
import { kpis, type KpiFilters } from "@/queries/kpis";

function formatAed(value: number, decimals = 0): string {
    return new Intl.NumberFormat("en-AE", { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(
        value,
    );
}

function compact(value: number): string {
    const sign = value < 0 ? "-" : "";
    const abs = Math.abs(value);
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(2)}K`;
    return `${sign}${formatAed(abs)}`;
}

function IconBadge({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sequential text-on-sequential shadow-container-4">
            {children}
        </div>
    );
}

function Tile({
    icon,
    label,
    value,
    active,
    prefix,
    badge,
}: {
    icon: React.ReactNode;
    label: string;
    value: number;
    active: boolean;
    prefix?: string;
    badge?: { text: string; positive: boolean };
}) {
    const animated = useCountUp(value, active, 900);
    return (
        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3 shadow-container-2">
            <IconBadge>{icon}</IconBadge>
            <div className="min-w-0">
                <div className="truncate text-100 font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
                <div className="truncate font-numeric text-400 font-semibold tabular-nums text-emphasis-foreground">
                    {prefix}
                    {compact(animated)}
                </div>
                {badge && (
                    <span className={`text-100 font-semibold ${badge.positive ? "text-success" : "text-destructive"}`}>
                        {badge.text}
                    </span>
                )}
            </div>
        </div>
    );
}

const InvoiceIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="M7 3h10a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9 8h6M9 12h6M9 16h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

const CountIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 10h8M8 14h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

const AverageIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 17 17 7M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM16 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const LargestIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="m12 5 7 13H5l7-13Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
);

const SmallestIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="m12 19-7-13h14l-7 13Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
);

const CreditMemoIcon = (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="M9 7 4 12l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 12h11a5 5 0 0 1 0 10h-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export function Kpis({ filters }: { filters?: KpiFilters }) {
    const config = useMemo(() => kpis(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    if (isLoading && !data) {
        return (
            <div className="grid grid-cols-2 gap-grid sm:grid-cols-3 lg:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
                ))}
            </div>
        );
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load KPIs: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No KPI data available for this selection.
            </div>
        );
    }

    const row = data.table.rows[0];
    const indexByColumn = new Map(data.table.columns.map((c, i) => [c.name, i]));
    const get = (key: string): number | null => {
        const idx = indexByColumn.get(key);
        if (idx === undefined) return null;
        const value = row[idx];
        return typeof value === "number" ? value : null;
    };

    const totalAmount = get("[total_amount]") ?? 0;
    const invoiceCount = get("[invoice_count]") ?? 0;
    const avgInvoiceValue = get("[avg_invoice_value]") ?? 0;
    const largestInvoice = get("[largest_invoice]") ?? 0;
    const smallestInvoice = get("[smallest_invoice]") ?? 0;
    const creditMemoTotal = get("[credit_memo_total]") ?? 0;
    const yoyGrowthPct = get("[yoy_growth_pct]");
    const yoyCurrentYear = get("[yoy_current_year]");
    const yoyPreviousYear = get("[yoy_previous_year]");

    const yoyBadge =
        yoyGrowthPct !== null
            ? {
                  text:
                      yoyCurrentYear !== null && yoyPreviousYear !== null
                          ? `${yoyGrowthPct >= 0 ? "+" : ""}${yoyGrowthPct.toFixed(1)}% (${yoyCurrentYear} vs ${yoyPreviousYear})`
                          : `${yoyGrowthPct >= 0 ? "+" : ""}${yoyGrowthPct.toFixed(1)}% YoY`,
                  positive: yoyGrowthPct >= 0,
              }
            : undefined;

    return (
        <div className="grid grid-cols-2 gap-grid sm:grid-cols-3 lg:grid-cols-6">
            <Tile icon={InvoiceIcon} label="Invoice Amount" value={totalAmount} active prefix="AED " badge={yoyBadge} />
            <Tile icon={CountIcon} label="Invoices" value={invoiceCount} active />
            <Tile icon={AverageIcon} label="Avg Invoice Value" value={avgInvoiceValue} active prefix="AED " />
            <Tile icon={LargestIcon} label="Largest Invoice" value={largestInvoice} active prefix="AED " />
            <Tile icon={SmallestIcon} label="Smallest Invoice" value={smallestInvoice} active prefix="AED " />
            <Tile icon={CreditMemoIcon} label="Credit Memos" value={creditMemoTotal} active prefix="AED " />
        </div>
    );
}
