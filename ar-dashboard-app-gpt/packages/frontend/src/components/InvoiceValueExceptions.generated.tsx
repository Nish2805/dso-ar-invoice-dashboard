import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, FileWarning, Wallet, Info, Inbox } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceValueExceptions } from "@/queries/invoice-value-exceptions/invoice-value-exceptions";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

const integer = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const money = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function readNumber(row: unknown, index: number, alias: string): number | null {
  const raw = Array.isArray(row)
    ? row[index]
    : row && typeof row === "object"
      ? (row as Record<string, unknown>)[`[${alias}]`] ?? (row as Record<string, unknown>)[alias]
      : undefined;
  if (raw === null || raw === undefined || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function InvoiceValueExceptions({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceValueExceptions(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div className="space-y-3 p-5" role="status" aria-label="Loading invoice exceptions"><div className="h-16 animate-pulse rounded-xl bg-muted" /><div className="h-9 animate-pulse rounded-lg bg-muted" /></div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice exceptions.";
    content = <div role="alert" className="flex items-start gap-3 p-5 text-sm text-destructive"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-medium">Exception analysis unavailable</p><p className="mt-1 break-words text-xs">{message}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="flex items-center gap-3 p-5 text-sm text-muted-foreground"><Inbox className="h-5 w-5" />No data for this filter.</div>;
  } else {
    const row = data.table.rows[0];
    const count = readNumber(row, 0, "ExceptionCount");
    const value = readNumber(row, 1, "ExceptionValue");
    const threshold = readNumber(row, 2, "Threshold");
    const population = readNumber(row, 3, "InvoiceCount");
    if (population === 0 || population === null || threshold === null) {
      content = <div className="flex items-start gap-3 p-5 text-muted-foreground"><Inbox className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="text-sm font-medium">No invoices to assess</p><p className="mt-1 text-xs">No populated INV values for this filter.</p></div></div>;
    } else {
      content = <div className="p-5 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-500/15 bg-gradient-to-br from-amber-500/10 to-transparent p-3.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><FileWarning className="h-4 w-4 text-warning" />Flagged invoices</div>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{count === null ? "Unavailable" : integer.format(count)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{count === null ? "No data for this filter" : "Strictly above the 99th percentile"}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/20 p-3.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Wallet className="h-4 w-4 text-warning" />Flagged invoice value</div>
            <p className="mt-2 break-words text-xl font-bold tabular-nums tracking-tight"><span className="mr-1.5 text-xs font-medium text-muted-foreground">AED</span>{value === null ? "Unavailable" : money.format(value)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{value === null ? "No data for this filter" : "Combined value of flagged invoices"}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
          <span className="text-muted-foreground">99th percentile <span className="ml-1 font-medium tabular-nums text-foreground">AED {money.format(threshold)}</span></span>
          <span className="text-muted-foreground">{integer.format(population)} invoices assessed</span>
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /><p>Invoice lines are combined by transaction ID before comparison. The threshold recalculates with your filters; flags indicate unusually high values, not confirmed errors.</p></div>
      </div>;
    }
  }

  return <motion.section initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="relative overflow-hidden rounded-2xl border border-blue-300/70 bg-gradient-to-br from-card to-blue-600/14 shadow-container-2" aria-label="Unusually High Invoice Values">
    <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-500 via-amber-400/50 to-transparent" />
    <header className="flex items-center gap-3 border-b border-border px-5 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-warning ring-1 ring-amber-500/20"><AlertTriangle className="h-4 w-4" /></div>
      <div className="min-w-0"><h2 className="text-visual-title font-visual-title font-bold">Unusually High Invoice Values</h2><p className="mt-0.5 text-xs text-muted-foreground">Invoice-level review · INV records only</p></div>
    </header>
    {content}
  </motion.section>;
}
