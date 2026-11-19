import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowUpRight, FileWarning, ScanLine, Inbox, Loader2 } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceAmountExceptions } from "@/queries/invoice-amount-exceptions/invoice-amount-exceptions";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

const amountFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const countFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
function numberValue(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export function InvoiceAmountExceptions({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceAmountExceptions(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div role="status" className="flex min-h-52 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Assessing invoice amounts…</div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice exceptions.";
    content = <div role="alert" className="my-5 rounded-xl bg-destructive/10 p-5 text-sm text-destructive"><AlertTriangle className="mb-3 h-5 w-5" />{message}</div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0 || numberValue(data.table.rows[0][3]) === 0) {
    content = <div className="flex min-h-52 flex-col items-center justify-center gap-2 text-center"><Inbox className="mb-2 h-7 w-7 text-muted-foreground" /><p className="font-medium">No invoices to assess</p><p className="text-sm text-muted-foreground">Try broadening the current filters.</p></div>;
  } else {
    const row = data.table.rows[0];
    const threshold = numberValue(row[0]);
    const count = numberValue(row[1]) ?? 0;
    const amount = numberValue(row[2]);
    const population = numberValue(row[3]) ?? 0;
    const share = population > 0 ? (count / population) * 100 : 0;
    content = <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1.35fr]">
        <div className="relative overflow-hidden rounded-xl border border-warning/20 bg-warning/10 p-5">
          <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-warning/10" />
          <div className="relative flex items-center gap-2 text-sm font-medium text-warning"><FileWarning className="h-4 w-4" />Flagged invoices</div>
          <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{countFormat.format(count)}</p>
          <p className="mt-2 text-xs text-muted-foreground">{share.toFixed(1)}% of {countFormat.format(population)} assessed</p>
        </div>
        <div className="rounded-xl border border-border bg-gradient-to-br from-warning/5 to-transparent p-5 shadow-container-2">
          <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">Flagged invoice amount</p><ArrowUpRight className="h-4 w-4 text-warning" /></div>
          <p className="mt-3 break-words text-3xl font-semibold tracking-tight tabular-nums">{amount !== undefined ? amountFormat.format(amount) : count === 0 ? "0" : "Unavailable"}</p>
          <p className="mt-2 text-xs text-muted-foreground">{count === 0 ? "No invoices exceed the threshold." : amount === undefined ? "No amount returned for this filter." : "Combined value of invoices above the cutoff"}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-3"><span className="rounded-lg bg-card p-2 text-muted-foreground"><ScanLine className="h-4 w-4" /></span><div><p className="text-xs font-medium">95th-percentile cutoff</p><p className="text-xs text-muted-foreground">Calculated within current filters</p></div></div>
        <span className="text-sm font-semibold tabular-nums">{threshold !== undefined ? amountFormat.format(threshold) : "No threshold available"}</span>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Invoice lines are combined by transaction number before comparison. Only invoices strictly above the cutoff are flagged; this is a size indicator, not a finding of error. Amounts are shown without an assumed currency.</p>
    </motion.div>;
  }

  return <section className="h-full overflow-hidden rounded-2xl border border-border bg-card shadow-container-4">
    <div className="h-1 bg-gradient-to-r from-amber-500 via-orange-400 to-transparent" />
    <div className="p-5">
      <header className="flex items-start gap-3">
        <span className="rounded-xl border border-warning/20 bg-warning/10 p-2.5 text-warning"><AlertTriangle className="h-5 w-5" /></span>
        <div><h2 className="text-visual-title font-visual-title">Unusually Large Invoices</h2><p className="mt-1 text-xs text-muted-foreground">Invoice-level review · upper-tail amounts</p></div>
      </header>
      {content}
    </div>
  </section>;
}
