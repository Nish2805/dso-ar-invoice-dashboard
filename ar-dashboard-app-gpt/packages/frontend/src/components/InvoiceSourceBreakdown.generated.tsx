import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Layers3, ArrowUpRight, AlertCircle, Inbox, X } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceSourceBreakdown } from "@/queries/invoice-source-breakdown/invoice-source-breakdown";

const compactAmount = new Intl.NumberFormat("en-AE", { notation: "compact", maximumFractionDigits: 2 });
const fullAmount = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 2 });

export function InvoiceSourceBreakdown({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const config = useMemo(() => invoiceSourceBreakdown(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  const selected = (filters as Record<string, unknown> | undefined)?.["invoice-source-click"];
  let content: ReactNode;

  if (isLoading) {
    content = <div className="space-y-5 py-3" role="status" aria-label="Loading invoice sources">{Array.from({ length: 6 }, (_, i) => <div key={i} className="animate-pulse"><div className="mb-2 h-3 w-2/5 rounded bg-muted" /><div className="h-2 rounded bg-muted" style={{ width: `${88 - i * 10}%` }} /></div>)}</div>;
  } else if (error || data?.status === "error") {
    content = <div role="alert" className="flex min-h-40 items-center gap-3 rounded-xl bg-destructive/5 p-4 text-sm text-destructive"><AlertCircle className="h-5 w-5 shrink-0" /><div><p className="font-medium">Unable to load invoice sources</p><p className="mt-1 text-xs">{error ? error.message : data?.status === "error" ? data.error.message : "Please try again."}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-muted-foreground"><Inbox className="h-7 w-7" /><p className="text-sm font-medium">No invoice sources found</p><p className="text-xs">Try adjusting the dashboard filters.</p></div>;
  } else {
    const table = data.table as unknown as { columns: { name: string }[]; rows: unknown[][] };
    const nameIndex = table.columns.findIndex(column => column.name === "Dim - AR Invoice Source[Name]");
    const amountIndex = table.columns.findIndex(column => column.name === "[InvoiceAmount]");
    const rows = table.rows.map(row => ({ name: String(row[nameIndex] ?? ""), amount: Number(row[amountIndex] ?? 0) })).filter(row => row.name && Number.isFinite(row.amount));
    const maximum = Math.max(...rows.map(row => Math.abs(row.amount)), 1);
    content = <div className="space-y-0.5">{rows.map((row, index) => <motion.button
      key={row.name}
      type="button"
      disabled={!onFilterChange}
      onClick={() => onFilterChange?.("invoice-source-click", selected === row.name ? undefined : row.name)}
      aria-pressed={selected === row.name}
      title={`${row.name}: ${fullAmount.format(row.amount)}`}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.025 }}
      className="group flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-default"
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-[10px] font-semibold tabular-nums text-indigo-500">{String(index + 1).padStart(2, "0")}</span>
      <span className="min-w-0 flex-1">
        <span className="mb-0.5 flex items-baseline justify-between gap-3"><span className="truncate text-xs font-medium">{row.name}</span><span className="shrink-0 text-xs font-semibold tabular-nums">{compactAmount.format(row.amount)} <span className="text-[10px] font-normal text-muted-foreground">AED</span></span></span>
        <span className="block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" style={{ width: `${Math.abs(row.amount) / maximum * 100}%` }} /></span>
      </span>
    </motion.button>)}</div>;
  }

  return <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-br from-card to-indigo-500/16 shadow-xl shadow-indigo-950/10 transition-shadow duration-300 hover:shadow-2xl">
    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-cyan-400 to-transparent" />
    <header className="flex items-start justify-between gap-3 border-b border-border/60 px-5 pb-4 pt-5">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-500/15 p-2 text-indigo-500"><Layers3 className="h-5 w-5" /></span><div><h2 className="text-visual-title font-visual-title font-bold">Invoice Amount by Source</h2><p className="mt-1 text-xs text-muted-foreground">Top 10 sources · Ranked by invoice amount</p></div></div>
      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
    </header>
    <div className="flex-1 px-3 py-3">{content}</div>
    <footer className="flex items-center justify-between gap-3 border-t border-border bg-muted/20 px-5 py-3 text-xs text-muted-foreground"><span>Amounts in AED · Click a source to filter</span>{selected !== undefined && onFilterChange && <button type="button" onClick={() => onFilterChange("invoice-source-click", undefined)} className="inline-flex shrink-0 items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><X className="h-3 w-3" />Clear</button>}</footer>
  </motion.section>;
}
