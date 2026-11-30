import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ChartPie, Loader2, MousePointer2 } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { transactionClassMix, vegaLiteSpec } from "@/queries/transaction-class-mix/transaction-class-mix";

export function TransactionClassMix({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const theme = useCssTheme();
  const config = useMemo(() => transactionClassMix(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  let content: ReactNode;

  if (isLoading) {
    content = (
      <div className="flex h-56 flex-col items-center justify-center gap-3 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        Loading transaction mix…
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : "Unable to load the transaction mix. Please try again.";
    content = (
      <div className="flex h-56 flex-col items-center justify-center gap-3 px-5 text-center text-sm" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="font-medium">Transaction mix unavailable</p>
        <p className="max-w-sm text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-56 flex-col items-center justify-center gap-2 text-center">
        <ChartPie className="mb-2 h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">No transactions in this selection</p>
        <p className="text-xs text-muted-foreground">Adjust the dashboard filters to explore the mix.</p>
      </div>
    );
  } else {
    content = (
      <div className="h-56 w-full min-w-0 overflow-hidden rounded-xl bg-white/70 ring-1 ring-fuchsia-500/15">
        <VegaVisual
          data={toDataTable(data.table, config.columnMetadata)}
          spec={vegaLiteSpec}
          theme={theme}
          onInteraction={(events) => {
            for (const event of events) {
              if (event.action === "select") {
                const predicate = event.selections[0]?.predicates[0];
                const raw = predicate && "values" in predicate ? predicate.values[0] : undefined;
                const value = raw === undefined ? undefined : String(raw);
                onFilterChange?.("transaction-class-click", value);
              } else {
                onFilterChange?.("transaction-class-click", undefined);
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
      aria-label="Transaction Mix: Invoices, Credit Memos and On-Account"
      className="relative min-w-0 overflow-hidden rounded-2xl border border-fuchsia-200 bg-gradient-to-br from-card to-fuchsia-500/16 shadow-xl shadow-fuchsia-950/10 transition-shadow duration-300 hover:shadow-2xl"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-teal-400 to-amber-400" />
      <header className="flex items-start gap-3 px-5 pb-2 pt-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
          <ChartPie className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-visual-title font-visual-title font-bold leading-snug">Transaction Mix</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Invoices, credit memos and on-account records</p>
        </div>
      </header>
      <div className="px-5 pb-2">{content}</div>
      <footer className="flex items-center justify-between gap-3 border-t border-border bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
        <span>Share of distinct transactions · not value</span>
        <span className="flex shrink-0 items-center gap-1.5"><MousePointer2 className="h-3 w-3" />Click to filter</span>
      </footer>
    </motion.section>
  );
}
