import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, AlertCircle, CalendarDays } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { monthlyInvoiceAmount, vegaLiteSpec } from "@/queries/monthly-invoice-amount/monthly-invoice-amount";

export function MonthlyInvoiceAmount({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const theme = useCssTheme();
  const config = useMemo(() => monthlyInvoiceAmount(filters, filterDefs, 12), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div className="flex h-56 flex-col justify-end gap-4 px-5 pb-8 animate-pulse" role="status" aria-label="Loading monthly invoice amounts"><div className="h-20 rounded-xl bg-cyan-500/15" /><div className="h-3 w-2/3 rounded bg-muted" /></div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice amounts.";
    content = <div className="flex h-56 flex-col items-center justify-center gap-3 px-6 text-center" role="alert"><AlertCircle className="h-7 w-7 text-destructive" /><p className="text-sm font-medium">Invoice amounts unavailable</p><p className="text-xs text-muted-foreground">{message}</p></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex h-56 flex-col items-center justify-center gap-3 text-center"><CalendarDays className="h-8 w-8 text-muted-foreground" /><p className="text-sm font-medium">No invoices in this selection</p><p className="max-w-xs text-xs text-muted-foreground">Try another month, year, or customer to view invoice activity.</p></div>;
  } else {
    content = <div className="h-56 w-full min-w-0 overflow-hidden rounded-xl bg-white/70 ring-1 ring-cyan-500/15"><VegaVisual data={toDataTable(data.table, config.columnMetadata)} spec={vegaLiteSpec} theme={theme} onInteraction={(events) => {
      for (const event of events) {
        if (event.action === "select") {
          const predicate = event.selections[0]?.predicates[0];
          const raw = predicate?.type === "set" ? predicate.values[0] : undefined;
          const value = raw === undefined ? undefined : (() => {
            const d = new Date(raw as number);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          })();
          onFilterChange?.("invoice-month-click", value);
        } else {
          onFilterChange?.("invoice-month-click", undefined);
        }
      }
    }} /></div>;
  }

  return <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="relative min-w-0 overflow-hidden rounded-2xl border border-cyan-200 bg-gradient-to-br from-card to-cyan-500/16 shadow-xl shadow-cyan-950/10 transition-shadow duration-300 hover:shadow-2xl" aria-label="Monthly Invoice Amount">
    <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cyan-500 via-teal-400 to-transparent" />
    <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600"><TrendingUp className="h-5 w-5" /></div>
        <div><h2 className="text-visual-title font-visual-title font-bold">Monthly Invoice Amount</h2><p className="mt-1 text-xs text-muted-foreground">12 months ending at the latest selected invoice</p></div>
      </div>
      <span className="rounded-full border border-cyan-500/20 bg-cyan-500/5 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-cyan-600">AED</span>
    </header>
    <div className="px-4 pb-3">{content}</div>
    <footer className="flex items-center gap-2 border-t border-border bg-muted/20 px-5 py-3 text-[11px] text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Click a month to filter the dashboard</footer>
  </motion.section>;
}
