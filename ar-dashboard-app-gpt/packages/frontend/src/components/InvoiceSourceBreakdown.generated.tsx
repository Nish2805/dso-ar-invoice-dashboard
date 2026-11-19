import { useMemo } from "react";
import { motion } from "framer-motion";
import { Layers, ArrowDownWideNarrow, AlertCircle, Inbox } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceSourceBreakdown } from "@/queries/invoice-source-breakdown/invoice-source-breakdown";

const compactAmount = new Intl.NumberFormat("en-AE", { notation: "compact", maximumFractionDigits: 2 });
const fullAmount = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function InvoiceSourceBreakdown({ filters, onFilterChange }: {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
}) {
  const config = useMemo(() => invoiceSourceBreakdown(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });
  const selected = (filters as unknown as Record<string, unknown> | undefined)?.["invoice-source"];

  let content;
  if (isLoading) {
    content = <div className="space-y-4 py-3" role="status" aria-label="Loading invoice sources">{Array.from({ length: 6 }, (_, i) => <div key={i} className="animate-pulse space-y-2"><div className="h-3 w-2/3 rounded bg-blue-500/10" /><div className="h-2 rounded bg-blue-500/10" style={{ width: `${85 - i * 10}%` }} /></div>)}</div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice sources.";
    content = <div role="alert" className="flex items-start gap-3 rounded-xl bg-destructive/5 p-4 text-sm text-destructive"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-medium">Source breakdown unavailable</p><p className="mt-1 break-words">{message}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex flex-col items-center gap-2 py-12 text-sm text-muted-foreground"><Inbox className="h-7 w-7 text-sky-500" /><p>No invoice sources for these filters.</p></div>;
  } else {
    const items = data.table.rows.map((raw) => {
      const row = raw as unknown as unknown[];
      const value = row[1] === null || row[1] === undefined ? null : Number(row[1]);
      return { source: row[0] === null || row[0] === undefined ? undefined : String(row[0]), amount: value !== null && Number.isFinite(value) ? value : null };
    });
    const maximum = Math.max(0, ...items.map((item) => Math.abs(item.amount ?? 0)));
    content = <div className="space-y-1">
      <div className="mb-2 flex justify-between px-2 text-[10px] font-medium uppercase tracking-widest text-muted-foreground"><span>Source · ranked by amount</span><span>AED</span></div>
      {items.map((item, index) => {
        const active = item.source !== undefined && selected === item.source;
        const label = item.source ?? "Unassigned source";
        const width = maximum > 0 ? Math.abs(item.amount ?? 0) / maximum * 100 : 0;
        return <button key={`${label}-${index}`} type="button" disabled={!onFilterChange || item.source === undefined} aria-pressed={active} onClick={() => onFilterChange?.("invoice-source", active ? undefined : item.source)} title={`${label}: ${item.amount === null ? "No data for this filter" : fullAmount.format(item.amount) + " AED"}`} className={`group w-full rounded-xl border px-2 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-default ${active ? "border-blue-500/30 bg-blue-500/10" : "border-transparent hover:border-blue-500/15 hover:bg-blue-500/5"}`}>
          <div className="flex items-center gap-3">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums ${index === 0 ? "bg-gradient-to-br from-blue-600 to-sky-400 text-white" : "bg-teal-500/10 text-teal-500"}`}>{String(index + 1).padStart(2, "0")}</span>
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex items-baseline justify-between gap-3"><span className="truncate text-sm font-medium">{label}</span><span className={`shrink-0 text-sm font-semibold tabular-nums ${item.amount !== null && item.amount < 0 ? "text-destructive" : ""}`}>{item.amount === null ? "No data" : compactAmount.format(item.amount)}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-blue-500/10"><div className={`h-full rounded-full ${item.amount !== null && item.amount < 0 ? "bg-destructive" : index === 0 ? "bg-gradient-to-r from-blue-600 to-sky-400" : "bg-gradient-to-r from-teal-500 to-cyan-400"}`} style={{ width: `${width}%` }} /></div>
              {item.amount === null && <p className="mt-1 text-xs text-muted-foreground">No data for this filter</p>}
            </div>
          </div>
        </button>;
      })}
      <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">Bar lengths compare absolute amounts within the displayed sources. {onFilterChange ? "Select a source to filter the dashboard; select again to clear." : "Showing up to 10 sources."}</p>
    </div>;
  }

  return <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="rounded-2xl border border-border bg-card bg-gradient-to-br from-blue-500/5 to-transparent p-5 shadow-container-2">
    <header className="mb-5 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm"><Layers className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1"><h2 className="text-visual-title font-visual-title">Invoice Amount by Source (AED)</h2><p className="mt-1 text-xs text-muted-foreground">Where invoice value originates</p></div>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-teal-500/10 px-2 py-1 text-[10px] font-medium text-teal-500"><ArrowDownWideNarrow className="h-3 w-3" />Top 10</span>
    </header>
    {content}
  </motion.section>;
}
