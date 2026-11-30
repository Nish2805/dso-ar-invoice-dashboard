import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Users, ArrowDownWideNarrow, AlertCircle, RotateCcw, Inbox } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { topCustomers } from "@/queries/top-customers/top-customers";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

const amountFormatter = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const exactFormatter = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function TopCustomers({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const config = useMemo(() => topCustomers(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  const selected = (filters as Record<string, unknown> | undefined)?.["customer-click"];
  let content: ReactNode;

  if (isLoading) {
    content = <div className="space-y-4 py-3" role="status" aria-label="Loading top customers">{Array.from({ length: 6 }, (_, index) => <div key={index} className="animate-pulse space-y-2"><div className="flex justify-between gap-6"><div className="h-3 w-1/2 rounded bg-muted" /><div className="h-3 w-20 rounded bg-muted" /></div><div className="h-1.5 rounded-full bg-muted" /></div>)}</div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load customer rankings.";
    content = <div role="alert" className="flex items-start gap-3 rounded-xl bg-destructive/5 p-4 text-sm"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /><div><p className="font-medium">Customer rankings unavailable</p><p className="mt-1 text-muted-foreground">{message}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex flex-col items-center gap-2 py-12 text-center"><Inbox className="h-7 w-7 text-muted-foreground" /><p className="text-sm font-medium">No customers in this selection</p><p className="text-xs text-muted-foreground">Adjust the dashboard filters to see invoice activity.</p></div>;
  } else {
    const rows = data.table.rows.map((row) => ({
      name: row[0] == null ? "Unassigned customer" : String(row[0]),
      filterValue: row[0] == null ? undefined : String(row[0]),
      amount: row[1] == null ? null : Number(row[1]),
    }));
    const maximum = Math.max(1, ...rows.map((row) => row.amount !== null && Number.isFinite(row.amount) ? Math.abs(row.amount) : 0));
    content = <div className="space-y-0.5">{rows.map((row, index) => {
      const hasAmount = row.amount !== null && Number.isFinite(row.amount);
      const width = hasAmount ? Math.min(100, Math.abs(row.amount!) / maximum * 100) : 0;
      return <motion.button
        key={`${row.name}-${index}`}
        type="button"
        disabled={!onFilterChange || row.filterValue === undefined}
        onClick={() => onFilterChange?.("customer-click", selected === row.filterValue ? undefined : row.filterValue)}
        aria-pressed={selected === row.filterValue}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: index * 0.025 }}
        className="group flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-default"
        aria-label={`${row.name}, ${hasAmount ? `${exactFormatter.format(row.amount!)} AED` : "no data"}. Filter by customer.`}
      >
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold tabular-nums ${index === 0 ? "bg-sky-500/15 text-sky-600" : "bg-muted text-muted-foreground"}`}>{String(index + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-xs font-medium" title={row.name}>{row.name}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums" title={hasAmount ? `${exactFormatter.format(row.amount!)} AED` : undefined}>{hasAmount ? amountFormatter.format(row.amount!) : "No data"}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-muted/70"><div className={`h-full rounded-full ${hasAmount && row.amount! < 0 ? "bg-gradient-to-r from-rose-500 to-rose-300" : "bg-gradient-to-r from-sky-600 to-cyan-400"}`} style={{ width: `${width}%` }} /></div>
        </div>
      </motion.button>;
    })}</div>;
  }

  return <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-card to-blue-600/18 shadow-xl shadow-blue-950/10 transition-shadow duration-300 hover:shadow-2xl">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-600 via-cyan-400 to-transparent" />
    <header className="flex items-start justify-between gap-3 border-b border-border/60 px-5 pb-4 pt-5">
      <div className="flex items-start gap-3"><span className="rounded-xl bg-sky-500/15 p-2 text-sky-600"><Users className="h-5 w-5" /></span><div><h2 className="text-visual-title font-visual-title font-bold">Top 10 Customers by Invoice Amount</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowDownWideNarrow className="h-3 w-3" />Highest invoice value · AED</p></div></div>
      {onFilterChange && <button type="button" onClick={() => onFilterChange("customer-click", undefined)} className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" title="Clear customer selection" aria-label="Clear customer selection"><RotateCcw className="h-4 w-4" /></button>}
    </header>
    <div className="flex-1 px-3 py-3">{content}</div>
    <footer className="border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">Ranked within current filters{onFilterChange ? " · Click a customer to filter the dashboard" : ""}</footer>
  </motion.section>;
}
