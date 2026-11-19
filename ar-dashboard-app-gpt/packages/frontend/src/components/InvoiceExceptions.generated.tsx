import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ShieldCheck, FileCheck2, CircleAlert } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceExceptions } from "@/queries/invoice-exceptions/invoice-exceptions";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const amount = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type ResultRow = { section: string; code: string; transactions: number; threshold: number | null; eligible: number };
type RawTable = { columns: Array<string | { name?: string }>; rows: unknown[] };

function readRows(raw: unknown): ResultRow[] {
  const table = raw as RawTable;
  const names = table.columns.map(column => typeof column === "string" ? column : column.name ?? "");
  return table.rows.map(rawRow => {
    const read = (name: string): unknown => Array.isArray(rawRow)
      ? rawRow[names.indexOf(name)]
      : (rawRow as Record<string, unknown>)[name];
    const threshold = read("[Threshold]");
    return {
      section: String(read("[Section]") ?? ""),
      code: String(read("[Code]") ?? "(blank)"),
      transactions: Number(read("[Transactions]") ?? 0),
      threshold: threshold === null || threshold === undefined ? null : Number(threshold),
      eligible: Number(read("[EligibleInvoices]") ?? 0)
    };
  });
}

export function InvoiceExceptions({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceExceptions(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div className="space-y-3 py-3" role="status" aria-label="Loading invoice exceptions"><div className="h-20 animate-pulse rounded-xl bg-muted/60" /><div className="h-12 animate-pulse rounded-lg bg-muted/40" /><div className="h-12 animate-pulse rounded-lg bg-muted/40" /></div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error ?? "Unable to load invoice exceptions");
    content = <div role="alert" className="flex gap-3 rounded-xl bg-destructive/5 p-4 text-sm text-destructive"><CircleAlert className="h-5 w-5 shrink-0" /><div><p className="font-medium">Exceptions could not be loaded</p><p className="mt-1 break-words text-xs">{message}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <p className="py-8 text-center text-sm text-muted-foreground">No data for this filter.</p>;
  } else {
    const rows = readRows(data.table);
    const high = rows.find(row => row.section === "High value");
    const groups = [
      { name: "Transaction status", icon: ShieldCheck, tone: "bg-blue-500/10 text-blue-500" },
      { name: "Complete flag", icon: FileCheck2, tone: "bg-violet-500/10 text-violet-500" }
    ];
    content = <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent p-4">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-medium text-muted-foreground">High-value INV transactions</p><div className="mt-1 flex items-baseline gap-2"><span className="text-3xl font-bold tracking-tight tabular-nums">{integer.format(high?.transactions ?? 0)}</span><span className="text-xs text-muted-foreground">above the 95th percentile</span></div></div>
          <span className="rounded-lg bg-amber-500/15 p-2 text-amber-500"><AlertTriangle className="h-5 w-5" /></span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-amber-500/15 pt-2 text-xs text-muted-foreground">
          <span>Threshold <strong className="font-medium text-foreground tabular-nums">{high?.threshold != null ? amount.format(high.threshold) : "Not available"}</strong></span>
          <span>{integer.format(high?.eligible ?? 0)} eligible invoices</span>
        </div>
        {(!high || high.eligible === 0) && <p className="mt-2 text-xs text-muted-foreground">No INV transactions with populated extended amounts for this filter.</p>}
      </div>
      {groups.map(group => {
        const entries = rows.filter(row => row.section === group.name).sort((a, b) => b.transactions - a.transactions);
        const Icon = group.icon;
        return <div key={group.name}>
          <div className="mb-2 flex items-center gap-2"><span className={`rounded-md p-1.5 ${group.tone}`}><Icon className="h-3.5 w-3.5" /></span><h3 className="text-sm font-medium">{group.name}</h3><span className="ml-auto text-[10px] uppercase tracking-wider text-muted-foreground">Distinct transactions</span></div>
          <div className="flex flex-wrap gap-2">{entries.length ? entries.map(row => <div key={row.code} className="flex min-w-24 items-center justify-between gap-4 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"><span className={`truncate text-xs ${row.code === "(blank)" ? "italic text-muted-foreground" : "font-medium"}`} title={row.code}>{row.code}</span><span className="text-sm font-semibold tabular-nums">{integer.format(row.transactions)}</span></div>) : <p className="text-xs text-muted-foreground">No data for this filter.</p>}</div>
        </div>;
      })}
      <p className="border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">P95 uses invoice-level extended totals within the current filters; ties at the threshold are excluded. Finalization codes are shown as reported, without interpreting their meanings. A transaction with multiple reported codes may appear in more than one group.</p>
    </div>;
  }

  return <motion.section initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden rounded-2xl border border-blue-300/70 bg-gradient-to-br from-card to-blue-600/14 shadow-container-2">
    <div className="h-1 bg-gradient-to-r from-amber-500/70 via-amber-400/20 to-transparent" />
    <div className="p-5">
      <header className="mb-4 flex items-center gap-3"><span className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-2 text-amber-500"><AlertTriangle className="h-4 w-4" /></span><div><h2 className="text-visual-title font-visual-title font-bold">High-Value and Finalization Exceptions</h2><p className="mt-0.5 text-xs text-muted-foreground">Invoice-level review · current filter scope</p></div></header>
      {content}
    </div>
  </motion.section>;
}
