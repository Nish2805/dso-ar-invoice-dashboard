import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import {
    recentInvoices,
    RAW_ACCOUNT_NAME_COLUMN,
    RAW_TRX_NUMBER_COLUMN,
    RAW_TRX_DATE_COLUMN,
    RAW_AMOUNT_COLUMN,
    type RecentInvoicesFilters,
} from "@/queries/recent-invoices";

interface RecentInvoicesProps {
    filters?: RecentInvoicesFilters;
}

function formatAed(value: number): string {
    return new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 }).format(value);
}

function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function scrollToInvoiceDetails(): void {
    document.getElementById("invoice-details")?.scrollIntoView({ behavior: "smooth" });
}

/** Preview of the 5 most recent distinct invoices (grouped, not line-level) — "View All" jumps to the full Invoice Details table. */
export function RecentInvoices({ filters }: RecentInvoicesProps) {
    const config = useMemo(() => recentInvoices(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    if (isLoading && !data) {
        return <div className="h-full min-h-40 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load recent invoices: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No invoices for this selection.
            </div>
        );
    }

    const cols = new Map(data.table.columns.map((c, i) => [c.name, i]));
    const nameIdx = cols.get(RAW_ACCOUNT_NAME_COLUMN)!;
    const trxIdx = cols.get(RAW_TRX_NUMBER_COLUMN)!;
    const dateIdx = cols.get(RAW_TRX_DATE_COLUMN)!;
    const amountIdx = cols.get(RAW_AMOUNT_COLUMN)!;

    return (
        <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Recent Invoices</h3>
            <ul className="flex-1 space-y-2.5">
                {data.table.rows.map((row, i) => {
                    const name = row[nameIdx];
                    const trx = row[trxIdx];
                    const date = row[dateIdx];
                    const amount = row[amountIdx];
                    return (
                        <li key={i} className="flex items-baseline justify-between gap-2 text-200">
                            <div className="min-w-0">
                                <div className="truncate font-medium text-foreground" title={typeof name === "string" ? name : undefined}>
                                    {typeof name === "string" ? name : "—"}
                                </div>
                                <div className="text-100 text-muted-foreground">
                                    {typeof trx === "string" ? trx : "—"} · {typeof date === "string" ? formatDate(date) : "—"}
                                </div>
                            </div>
                            <span className="shrink-0 font-numeric tabular-nums text-muted-foreground">
                                {typeof amount === "number" ? formatAed(amount) : "—"}
                            </span>
                        </li>
                    );
                })}
            </ul>
            <button
                type="button"
                onClick={scrollToInvoiceDetails}
                className="self-start text-200 font-semibold text-sequential hover:underline"
            >
                View All ↓
            </button>
        </div>
    );
}
