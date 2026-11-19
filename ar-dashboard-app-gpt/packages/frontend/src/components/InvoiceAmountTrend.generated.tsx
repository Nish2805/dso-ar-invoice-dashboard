import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, ChartNoAxesCombined, CircleAlert, Inbox } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceAmountTrend, vegaLiteSpec } from "@/queries/invoice-amount-trend/invoice-amount-trend";

export function InvoiceAmountTrend({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceAmountTrend(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  const theme = useCssTheme();
  const reducedMotion = useReducedMotion();

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-[320px] flex-col justify-end gap-5 px-6 pb-10" role="status" aria-label="Loading monthly invoice amounts">
        <div className="flex h-44 animate-pulse items-end gap-4" aria-hidden="true">
          {[38, 54, 44, 72, 63, 88, 76, 95].map((height, index) => (
            <div key={index} className="flex-1 rounded-t-xl bg-indigo-500/10" style={{ height: `${height}%` }} />
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">Loading invoiced value…</p>
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error);
    content = (
      <div className="flex h-[320px] flex-col items-center justify-center gap-3 px-8 text-center" role="alert">
        <span className="rounded-2xl bg-destructive/10 p-3 text-destructive"><CircleAlert size={24} /></span>
        <p className="text-sm font-semibold">Unable to load invoice amounts</p>
        <p className="max-w-md break-words text-xs text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-[320px] flex-col items-center justify-center gap-3 px-8 text-center">
        <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-500"><Inbox size={24} /></span>
        <p className="text-sm font-semibold">No invoice activity to show</p>
        <p className="max-w-sm text-xs text-muted-foreground">Try a different business unit or invoice source to explore monthly invoiced value.</p>
      </div>
    );
  } else {
    const chartData = toDataTable(data.table, config.columnMetadata);
    content = (
      <div className="min-h-[320px] min-w-0 px-3 pb-3 pt-2" aria-label="Invoice amount by calendar month">
        <VegaVisual data={chartData} spec={vegaLiteSpec} theme={theme} />
      </div>
    );
  }

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative min-w-0 overflow-hidden rounded-3xl bg-card shadow-container-2 ring-1 ring-border/60"
      aria-labelledby="invoice-amount-trend-title"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-br from-indigo-500/[0.08] via-violet-500/[0.03] to-transparent" />
      <header className="relative flex flex-wrap items-start justify-between gap-4 px-6 pb-3 pt-6">
        <div className="flex items-start gap-3">
          <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-500 ring-1 ring-indigo-500/10"><ChartNoAxesCombined size={22} strokeWidth={1.8} /></span>
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Billing activity</p>
            <h2 id="invoice-amount-trend-title" className="text-visual-title font-visual-title">Monthly Invoice Amount</h2>
            <p className="mt-1 text-xs text-muted-foreground">Invoiced value by transaction month</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border/60"><CalendarDays size={13} />Calendar months</span>
      </header>
      {content}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 px-6 py-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-indigo-500" />Invoice amount</span>
        <span>Transaction-date basis · Selected filters applied</span>
      </footer>
    </motion.section>
  );
}
