import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CalendarDays, ChartNoAxesCombined } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { toDataTable } from "@/lib/to-data-table";
import { monthlyInvoiceTrend, vegaLiteSpec } from "@/queries/monthly-invoice-trend/monthly-invoice-trend";

export function MonthlyInvoiceTrend({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => monthlyInvoiceTrend(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  const theme = useCssTheme();

  let content;
  if (isLoading) {
    content = (
      <div role="status" aria-label="Loading monthly invoice amounts" className="flex h-80 flex-col justify-end gap-6 px-6 pb-8">
        <div className="h-40 animate-pulse rounded-xl bg-gradient-to-t from-indigo-500/15 to-indigo-500/5" />
        <div className="flex justify-between">
          {[0, 1, 2, 3, 4].map((item) => <div key={item} className="h-3 w-14 animate-pulse rounded bg-muted" />)}
        </div>
        <span className="sr-only">Loading</span>
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice amounts. Please try again.";
    content = (
      <div role="alert" className="flex h-80 flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="rounded-2xl bg-destructive/10 p-3 text-destructive"><AlertCircle size={24} /></div>
        <p className="font-medium">Invoice trend unavailable</p>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-80 flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-500"><CalendarDays size={24} /></div>
        <p className="font-medium">No monthly billing to display</p>
        <p className="text-sm text-muted-foreground">Try changing the Business Unit or Record Type filters.</p>
      </div>
    );
  } else {
    const table = toDataTable(data.table, config.columnMetadata);
    content = (
      <div className="h-80 min-w-0 px-2 pb-3 sm:px-4">
        <VegaVisual data={table} spec={vegaLiteSpec} theme={theme} />
      </div>
    );
  }

  return (
    <motion.section
      aria-label="Monthly Invoice Amount"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative isolate overflow-hidden rounded-2xl bg-card shadow-container-2 ring-1 ring-border"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent" />
      <header className="flex flex-wrap items-start justify-between gap-4 px-6 pb-5 pt-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-500 ring-1 ring-indigo-500/15"><ChartNoAxesCombined size={22} strokeWidth={1.8} /></div>
          <div>
            <h2 className="text-visual-title font-visual-title">Monthly Invoice Amount</h2>
            <p className="mt-1 text-sm text-muted-foreground">Billing activity by invoice transaction month</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border/60">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          Invoice amount
        </div>
      </header>
      {content}
      <footer className="flex items-center gap-2 border-t border-border/60 bg-muted/20 px-6 py-3 text-xs text-muted-foreground">
        <CalendarDays size={14} />
        <span>Monthly totals · Reflects selected business unit and record type</span>
      </footer>
    </motion.section>
  );
}
