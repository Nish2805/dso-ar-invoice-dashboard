import { useMemo } from "react";
import { motion } from "framer-motion";
import { Activity, AlertCircle, MousePointer2 } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { monthlyInvoiceVolume, vegaLiteSpec } from "@/queries/monthly-invoice-volume/monthly-invoice-volume";

export function MonthlyInvoiceVolume({
  filters,
  onFilterChange,
}: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const theme = useCssTheme();
  const config = useMemo(() => monthlyInvoiceVolume(filters, filterDefs, 12), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({
    connection: config.connection,
    query: config.query,
  });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-[280px] flex-col justify-end gap-4 px-4 pb-8" role="status" aria-label="Loading monthly invoice volume">
        <div className="h-36 animate-pulse rounded-xl bg-gradient-to-t from-blue-500/15 to-sky-400/5" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-blue-500/10" />
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error"
      ? data.error.message
      : error instanceof Error ? error.message : "Unable to load monthly invoice volume.";
    content = (
      <div className="flex h-[280px] flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="text-sm font-medium text-destructive">Invoice volume could not be loaded</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-center">
        <Activity className="mb-2 h-7 w-7 text-sky-500/60" />
        <p className="text-sm font-medium">No invoices in this selection</p>
        <p className="max-w-xs text-xs text-muted-foreground">Try adjusting the dashboard filters. This view covers the most recent 12 calendar months.</p>
      </div>
    );
  } else {
    content = (
      <div className="min-w-0 py-2">
        <VegaVisual
          spec={vegaLiteSpec}
          data={toDataTable(data.table, config.columnMetadata)}
          theme={theme}
          onInteraction={(events) => {
            for (const event of events) {
              if (event.action === "select") {
                const predicate = event.selections[0]?.predicates[0];
                const raw = predicate && "values" in predicate ? predicate.values[0] : undefined;
                const value = raw === undefined
                  ? undefined
                  : (() => {
                      const d = new Date(raw as number);
                      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                    })();
                onFilterChange?.("invoice-month", value);
              } else {
                onFilterChange?.("invoice-month", undefined);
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
      className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-container-2"
      aria-label="Monthly Invoice Volume"
    >
      <div className="bg-gradient-to-br from-blue-500/5 via-sky-400/5 to-transparent p-5">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-visual-title font-visual-title">Monthly Invoice Volume</h2>
              <p className="mt-1 text-xs text-muted-foreground">Distinct transaction numbers, not invoice lines</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-sky-500/15 bg-sky-500/5 px-2.5 py-1 text-[10px] font-medium text-sky-500">12 months</span>
        </header>
        {content}
        <footer className="mt-3 flex items-center gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <MousePointer2 className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
          <span>Select a month to filter the dashboard</span>
        </footer>
      </div>
    </motion.section>
  );
}
