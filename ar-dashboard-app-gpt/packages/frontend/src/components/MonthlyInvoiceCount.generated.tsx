import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CalendarDays, Files, Inbox, Loader2 } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { monthlyInvoiceCount, vegaLiteSpec } from "@/queries/monthly-invoice-count/monthly-invoice-count";

export function MonthlyInvoiceCount({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const theme = useCssTheme();
  const config = useMemo(() => monthlyInvoiceCount(filters, filterDefs, 12), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-[270px] items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-500" /> Loading invoice volume
      </div>
    );
  } else if (error || data?.status === "error") {
    content = (
      <div className="flex h-[270px] flex-col items-center justify-center gap-2 px-6 text-center" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="text-sm font-medium">Invoice volume unavailable</p>
        <p className="text-xs text-muted-foreground">{data?.status === "error" ? data.error.message : "The query could not be completed. Please try again."}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-[270px] flex-col items-center justify-center gap-2 text-center">
        <Inbox className="h-6 w-6 text-muted-foreground" />
        <p className="text-sm font-medium">No invoices in this window</p>
        <p className="text-xs text-muted-foreground">No data for the current filters within the recent 12 months.</p>
      </div>
    );
  } else {
    content = (
      <div className="min-w-0 px-1 pb-2 pt-4">
        <VegaVisual
          data={toDataTable(data.table, config.columnMetadata)}
          spec={vegaLiteSpec}
          theme={theme}
          onInteraction={(events) => {
            for (const event of events) {
              if (event.action === "select") {
                const predicate = event.selections[0]?.predicates[0];
                const value = predicate?.type === "set" ? predicate.values[0] : undefined;
                onFilterChange?.("invoice-period", value !== undefined ? String(value) : undefined);
              } else {
                onFilterChange?.("invoice-period", undefined);
              }
            }
          }}
        />
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="relative min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-container-2"
      aria-label="Monthly Invoice Volume"
    >
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-indigo-500 via-violet-400 to-transparent" />
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
            <Files className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-visual-title font-visual-title">Monthly Invoice Volume</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Distinct transaction numbers by invoice month</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          <CalendarDays className="h-3 w-3" /> Recent 12 months
        </span>
      </header>
      <div className="px-4">{content}</div>
      <footer className="border-t border-border/60 px-5 py-2.5 text-[11px] text-muted-foreground">
        Click a month to filter the dashboard · Current month may be partial
      </footer>
    </motion.section>
  );
}
