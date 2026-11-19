import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BarChart3, CalendarDays, CircleAlert, Inbox } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceVolumeTrend, vegaLiteSpec } from "@/queries/invoice-volume-trend/invoice-volume-trend";

export function InvoiceVolumeTrend({ filters }: { filters?: DashboardFilters }) {
    const config = useMemo(() => invoiceVolumeTrend(filters, filterDefs), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
    const theme = useCssTheme();
    const reducedMotion = useReducedMotion();

    let content;
    if (isLoading) {
        content = (
            <div role="status" aria-label="Loading monthly invoice count" className="flex h-[320px] flex-col justify-end gap-6 px-6 pb-8 motion-safe:animate-pulse">
                <div className="flex h-48 items-end gap-4" aria-hidden="true">
                    {[42, 58, 51, 76, 64, 88, 72, 94].map((height, index) => (
                        <div key={index} className="flex-1 rounded-t-lg bg-indigo-500/10" style={{ height: `${height}%` }} />
                    ))}
                </div>
                <div className="h-px bg-border" />
                <span className="text-center text-xs text-muted-foreground">Loading invoice activity…</span>
            </div>
        );
    } else if (error || data?.status === "error") {
        const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error);
        content = (
            <div role="alert" className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="rounded-2xl bg-destructive/10 p-3 text-destructive"><CircleAlert size={24} /></span>
                <p className="font-semibold">Invoice activity couldn't be loaded</p>
                <p className="max-w-md break-words text-sm text-muted-foreground">{message}</p>
            </div>
        );
    } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
        content = (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-500"><Inbox size={24} /></span>
                <p className="font-semibold">No invoice activity in this selection</p>
                <p className="text-sm text-muted-foreground">Try a different business unit or invoice source.</p>
            </div>
        );
    } else {
        const table = toDataTable(data.table, config.columnMetadata);
        content = (
            <div className="min-w-0 px-3 pb-3 pt-2 sm:px-5">
                {data.table.rows.length === 1 && (
                    <p className="mb-2 rounded-lg bg-indigo-500/5 px-3 py-2 text-xs text-muted-foreground">One month in this selection — the marker represents monthly volume, not a change over time.</p>
                )}
                <div className="min-h-[300px] w-full" aria-label="Monthly distinct invoice counts">
                    <VegaVisual data={table} spec={vegaLiteSpec} theme={theme} />
                </div>
            </div>
        );
    }

    return (
        <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            aria-labelledby="invoice-volume-trend-title"
            className="relative min-w-0 overflow-hidden rounded-2xl bg-card shadow-container-2 ring-1 ring-border/60"
        >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-indigo-500/10 via-indigo-500/5 to-transparent" />
            <header className="relative flex flex-wrap items-start justify-between gap-4 px-6 pb-4 pt-6">
                <div className="flex items-start gap-3">
                    <span className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-500 ring-1 ring-indigo-500/15"><BarChart3 size={22} strokeWidth={1.8} /></span>
                    <div>
                        <h2 id="invoice-volume-trend-title" className="text-visual-title font-visual-title">Monthly Invoice Count</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Transaction volume, independent of invoiced value</p>
                    </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1.5 text-xs text-muted-foreground ring-1 ring-border/60"><CalendarDays size={13} />Monthly</span>
            </header>
            {content}
            <footer className="flex items-center gap-2 border-t border-border/60 bg-muted/20 px-6 py-3 text-xs text-muted-foreground">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-indigo-500" />
                Distinct invoice numbers · grouped by transaction month
            </footer>
        </motion.section>
    );
}
