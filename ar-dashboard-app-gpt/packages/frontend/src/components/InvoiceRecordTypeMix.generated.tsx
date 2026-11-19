import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Files, Layers3 } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceRecordTypeMix, vegaLiteSpec } from "@/queries/invoice-record-type-mix/invoice-record-type-mix";

export function InvoiceRecordTypeMix({ filters }: { filters?: DashboardFilters }) {
    const theme = useCssTheme();
    const config = useMemo(() => invoiceRecordTypeMix(filters, filterDefs), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    let content: ReactNode;
    if (isLoading) {
        content = (
            <div role="status" aria-label="Loading invoice record types" className="flex min-h-[310px] items-center justify-center">
                <div className="h-48 w-48 animate-pulse rounded-full border-[28px] border-indigo-500/10" />
            </div>
        );
    } else if (error || data?.status === "error") {
        content = (
            <div role="alert" className="flex min-h-[310px] flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="rounded-xl bg-destructive/10 p-3 text-destructive"><AlertCircle size={22} /></span>
                <p className="text-sm text-destructive">{data?.status === "error" ? data.error.message : "Unable to load invoice counts. Please try again."}</p>
            </div>
        );
    } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
        content = (
            <div className="flex min-h-[310px] flex-col items-center justify-center gap-3 text-center">
                <Files size={30} className="text-muted-foreground/50" />
                <p className="text-sm font-medium">No invoice records</p>
                <p className="text-xs text-muted-foreground">Try changing the business unit or record type filter.</p>
            </div>
        );
    } else {
        content = (
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="flex min-h-[310px] items-center justify-center px-2 py-3">
                <VegaVisual data={toDataTable(data.table, config.columnMetadata)} spec={vegaLiteSpec} theme={theme} />
            </motion.div>
        );
    }

    return (
        <section className="relative h-full overflow-hidden rounded-2xl bg-card shadow-container-4 ring-1 ring-border/60" aria-label="Invoice Count by Record Type">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-br from-indigo-500/10 via-transparent to-teal-500/5" />
            <header className="relative flex items-start gap-3 px-6 pt-6">
                <span className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-500 ring-1 ring-indigo-500/15"><Layers3 size={20} strokeWidth={1.7} /></span>
                <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Invoice composition</p>
                    <h2 className="text-visual-title font-visual-title">Invoice Count by Record Type</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Record-type mix measured by invoice count</p>
                </div>
            </header>
            <div className="relative">{content}</div>
            <footer className="mx-6 border-t border-border/60 py-4 text-[11px] leading-relaxed text-muted-foreground">
                Based on distinct invoice numbers within each record type, not signed invoice amounts.
            </footer>
        </section>
    );
}
