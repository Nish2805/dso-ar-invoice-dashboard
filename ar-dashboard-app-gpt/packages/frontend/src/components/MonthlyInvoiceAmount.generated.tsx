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
    content = <div role="status" aria-label="Loading monthly invoices" className="h-[350px] animate-pulse rounded-xl bg-gradient-to-b from-blue-500/10 to-sky-400/5" />;
  } else if (error || data?.status === "error") {
    content = <div role="alert" className="flex min-h-[350px] flex-col items-center justify-center gap-3 text-center"><AlertCircle className="h-7 w-7 text-destructive" /><p className="text-sm font-medium text-destructive">Unable to load invoice amounts</p><p className="max-w-lg break-words text-xs text-muted-foreground">{data?.status === "error" ? data.error.message : String(error)}</p></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex min-h-[350px] flex-col items-center justify-center gap-3 text-center"><CalendarDays className="h-8 w-8 text-sky-500" /><p className="text-sm font-medium">No invoices in this selection</p><p className="max-w-sm text-xs leading-relaxed text-muted-foreground">Try clearing a dashboard filter. This chart covers the 12 months ending with the latest invoice month.</p></div>;
  } else {
    content = <div className="min-h-[350px] w-full"><VegaVisual data={toDataTable(data.table, config.columnMetadata)} spec={vegaLiteSpec} theme={theme} onInteraction={(events) => {
      for (const event of events) {
        if (event.action === "select") {
          const predicate = event.selections[0]?.predicates[0];
          const raw = predicate && "values" in predicate ? predicate.values[0] : undefined;
          const value = raw === undefined ? undefined : (() => {
            const d = new Date(raw as number);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          })();
          onFilterChange?.("invoice-month", value);
        } else {
          onFilterChange?.("invoice-month", undefined);
        }
      }
    }} /></div>;
  }

  return <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} aria-label="Monthly Invoice Amount (AED)" className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-card shadow-container-4">
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-500/10 via-sky-400/5 to-transparent" />
    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 to-sky-400" />
    <div className="relative p-5">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-lg shadow-blue-500/20"><TrendingUp className="h-5 w-5" /></div>
          <div><h2 className="text-visual-title font-visual-title">Monthly Invoice Amount (AED)</h2><p className="mt-1 text-xs text-muted-foreground">Billing trajectory · latest 12 invoice months</p></div>
        </div>
        <span className="rounded-full border border-teal-500/20 bg-gradient-to-r from-teal-500/10 to-cyan-400/10 px-3 py-1 text-xs font-medium text-muted-foreground">AED</span>
      </header>
      {content}
      <footer className="mt-3 flex items-center gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" />Select a month to filter the dashboard. Dashboard filters also apply.</footer>
    </div>
  </motion.section>;
}
