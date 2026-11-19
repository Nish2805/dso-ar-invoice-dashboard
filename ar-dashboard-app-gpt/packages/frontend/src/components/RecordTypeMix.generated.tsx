import { useMemo } from "react";
import { motion } from "framer-motion";
import { PieChart, MousePointer2, AlertCircle, SearchX } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { toDataTable } from "@/lib/to-data-table";
import { recordTypeMix, vegaLiteSpec } from "@/queries/record-type-mix/record-type-mix";

export function RecordTypeMix({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const theme = useCssTheme();
  const config = useMemo(() => recordTypeMix(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div role="status" aria-label="Loading transaction composition" className="flex min-h-[310px] items-center justify-center"><div className="h-52 w-52 animate-pulse rounded-full border-[32px] border-indigo-500/10" /></div>;
  } else if (error || data?.status === "error") {
    content = <div role="alert" className="flex min-h-[310px] flex-col items-center justify-center gap-3 px-6 text-center"><AlertCircle className="h-8 w-8 text-destructive" /><p className="text-sm font-medium">Unable to load transaction mix</p><p className="max-w-sm break-words text-xs text-muted-foreground">{data?.status === "error" ? data.error.message : String(error)}</p></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex min-h-[310px] flex-col items-center justify-center gap-3 text-center"><SearchX className="h-8 w-8 text-muted-foreground" /><p className="text-sm font-medium">No matching transactions</p><p className="text-xs text-muted-foreground">Try broadening your dashboard filters.</p></div>;
  } else {
    content = <div className="min-h-[310px] w-full overflow-hidden px-3 pb-4 pt-2"><VegaVisual data={toDataTable(data.table, config.columnMetadata)} spec={vegaLiteSpec} theme={theme} onInteraction={(events) => {
      for (const event of events) {
        if (event.action === "select") {
          const predicate = event.selections[0]?.predicates[0];
          const value = predicate?.type === "set" ? predicate.values[0] : undefined;
          onFilterChange?.("record-type", value !== undefined ? String(value) : undefined);
        } else {
          onFilterChange?.("record-type", undefined);
        }
      }
    }} /></div>;
  }

  return <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="relative h-full overflow-hidden rounded-2xl border border-border bg-card shadow-container-2">
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-400 to-teal-400" />
    <header className="flex items-start gap-3 px-5 pb-3 pt-6">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 ring-1 ring-indigo-500/15"><PieChart size={20} /></div>
      <div><h2 className="text-visual-title font-visual-title">Transaction Count by Record Type</h2><p className="mt-1 text-xs text-muted-foreground">Distinct invoices and credits · count-based composition</p></div>
    </header>
    {content}
    <footer className="flex items-center gap-2 border-t border-border bg-muted/20 px-5 py-3 text-xs text-muted-foreground"><MousePointer2 size={13} /><span>Select a slice to filter the dashboard</span></footer>
  </motion.section>;
}
