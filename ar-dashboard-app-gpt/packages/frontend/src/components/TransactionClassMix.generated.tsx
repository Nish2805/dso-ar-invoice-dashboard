import { useMemo } from "react";
import { motion } from "framer-motion";
import { PieChart, MousePointer2, AlertCircle, Inbox } from "lucide-react";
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
  const { data, isLoading, error } = useSemanticModelQuery({
    connection: config.connection,
    query: config.query
  });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-[300px] items-center justify-center" role="status" aria-label="Loading transaction mix">
        <div className="h-44 w-44 animate-pulse rounded-full border-[28px] border-blue-500/15" />
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error);
    content = (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 px-4 text-center" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="text-sm font-medium text-destructive">Unable to load transaction mix</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-center">
        <Inbox className="h-7 w-7 text-sky-500" />
        <p className="text-sm font-medium">No transactions found</p>
        <p className="text-xs text-muted-foreground">Try adjusting the dashboard filters.</p>
      </div>
    );
  } else {
    content = (
      <div className="min-h-[300px] w-full">
        <VegaVisual
          spec={vegaLiteSpec}
          data={toDataTable(data.table, config.columnMetadata)}
          theme={theme}
          onInteraction={(events) => {
            for (const event of events) {
              if (event.action === "select") {
                const predicate = event.selections[0]?.predicates[0];
                const raw = predicate?.type === "set" ? predicate.values[0] : undefined;
                const value = raw === undefined ? undefined : String(raw);
                onFilterChange?.("transaction-class", value);
              } else {
                onFilterChange?.("transaction-class", undefined);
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
      className="overflow-hidden rounded-2xl border border-border bg-card bg-gradient-to-br from-blue-500/5 to-transparent shadow-container-2"
      aria-label="Transaction Mix"
    >
      <header className="flex items-center gap-3 px-5 pt-5 pb-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm">
          <PieChart className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-visual-title font-visual-title">Transaction Mix</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Distinct transactions by document class</p>
        </div>
      </header>
      <div className="px-4 pb-2">{content}</div>
      <footer className="flex items-center gap-2 border-t border-border bg-blue-500/[0.03] px-5 py-3 text-xs text-muted-foreground">
        <MousePointer2 className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />
        <span>Select a slice to filter the dashboard.</span>
      </footer>
    </motion.section>
  );
}
