import { useMemo } from "react";
import { motion } from "framer-motion";
import { Hourglass, AlertCircle, Inbox } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceAging } from "@/queries/invoice-aging/invoice-aging";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

const amountFormatter = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const fullAmount = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 2 });

type Row = { section: string; label: string; amount: number; sort: number };
type RawTable = { columns: Array<string | { name?: string }>; rows: unknown[] };

function readRows(raw: unknown): Row[] {
  const table = raw as RawTable;
  const names = table.columns.map((column) => (typeof column === "string" ? column : column.name ?? ""));
  return table.rows.map((rawRow) => {
    const read = (name: string): unknown =>
      Array.isArray(rawRow) ? rawRow[names.indexOf(name)] : (rawRow as Record<string, unknown>)[name];
    return {
      section: String(read("[Section]") ?? ""),
      label: String(read("[Label]") ?? ""),
      amount: Number(read("[Amount]") ?? 0),
      sort: Number(read("[Sort]") ?? 0),
    };
  });
}

export function InvoiceAging({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceAging(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="space-y-3 py-3" role="status" aria-label="Loading invoice aging">
        <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-8 animate-pulse rounded-lg bg-muted/40" />)}
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice aging.";
    content = (
      <div role="alert" className="flex items-start gap-3 rounded-xl bg-destructive/5 p-4 text-sm">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div><p className="font-medium">Invoice aging unavailable</p><p className="mt-1 text-muted-foreground">{message}</p></div>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <Inbox className="h-7 w-7 text-muted-foreground" />
        <p className="text-sm font-medium">No outstanding balance for this selection</p>
      </div>
    );
  } else {
    const rows = readRows(data.table);
    const summary = rows.filter((row) => row.section === "Summary");
    const outstanding = summary.find((row) => row.label === "Outstanding Amount")?.amount ?? 0;
    const current = summary.find((row) => row.label === "Current")?.amount ?? 0;
    const overdue = summary.find((row) => row.label === "Overdue")?.amount ?? 0;
    const buckets = rows.filter((row) => row.section === "Bucket").sort((a, b) => a.sort - b.sort);
    const maximum = Math.max(1, ...buckets.map((row) => Math.abs(row.amount)));

    content = (
      <div className="space-y-2">
        <div className="relative overflow-hidden rounded-xl border border-teal-500/20 bg-gradient-to-br from-teal-500/10 via-teal-500/5 to-transparent p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Outstanding Amount</p>
              <div className="mt-0.5 text-lg font-bold tracking-tight tabular-nums">{fullAmount.format(outstanding)}</div>
            </div>
            <span className="rounded-lg bg-teal-500/15 p-1.5 text-teal-600"><Hourglass className="h-4 w-4" /></span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-teal-500/15 pt-1.5 text-xs text-muted-foreground">
            <span>Current <strong className="font-medium text-foreground tabular-nums">{fullAmount.format(current)}</strong></span>
            <span>Overdue <strong className="font-medium text-foreground tabular-nums">{fullAmount.format(overdue)}</strong></span>
          </div>
        </div>
        <div className="space-y-0.5">
          {buckets.map((row) => {
            const width = Math.min(100, (Math.abs(row.amount) / maximum) * 100);
            return (
              <div key={row.label} className="flex items-center gap-2 px-2 py-1">
                <span className="w-16 shrink-0 text-[11px] font-medium text-muted-foreground">{row.label}</span>
                <div className="min-w-0 flex-1">
                  <div className="h-1 overflow-hidden rounded-full bg-muted/70">
                    <div className="h-full rounded-full bg-gradient-to-r from-teal-600 to-cyan-400" style={{ width: `${width}%` }} />
                  </div>
                </div>
                <span className="w-20 shrink-0 text-right text-xs font-semibold tabular-nums">{amountFormatter.format(row.amount)}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <motion.section initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-card to-teal-500/16 shadow-xl shadow-teal-950/10 transition-shadow duration-300 hover:shadow-2xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-600 via-cyan-400 to-transparent" />
      <header className="flex items-start gap-3 border-b border-border/60 px-5 pb-3 pt-4">
        <span className="rounded-xl bg-teal-500/15 p-2 text-teal-600"><Hourglass className="h-5 w-5" /></span>
        <div><h2 className="text-visual-title font-visual-title font-bold">Invoice Aging</h2><p className="mt-1 text-xs text-muted-foreground">Outstanding balance by age · AED</p></div>
      </header>
      <div className="flex-1 px-3 py-2">{content}</div>
      <footer className="border-t border-border/60 px-5 py-2 text-xs text-muted-foreground">Point-in-time snapshot · not affected by Year/Month filters</footer>
    </motion.section>
  );
}
