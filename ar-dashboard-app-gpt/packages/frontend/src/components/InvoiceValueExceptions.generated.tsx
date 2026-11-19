import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ScanLine, Banknote } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceValueExceptions } from "@/queries/invoice-value-exceptions/invoice-value-exceptions";

const integer = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const amount = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function readNumber(row: unknown, index: number, alias: string): number | undefined {
  const raw = Array.isArray(row)
    ? row[index]
    : row && typeof row === "object"
      ? (row as Record<string, unknown>)[`[${alias}]`]
      : undefined;
  if (raw === undefined || raw === null || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function InvoiceValueExceptions({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceValueExceptions(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = <div role="status" className="space-y-3 py-3 animate-pulse"><div className="h-8 w-28 rounded bg-blue-500/10" /><div className="h-5 w-full rounded bg-blue-500/10" /><span className="sr-only">Loading invoice exceptions</span></div>;
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error);
    content = <div role="alert" className="py-3 text-sm text-destructive"><p className="font-medium">Unable to load exceptions</p><p className="mt-1 break-words text-xs">{message}</p></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <p className="py-4 text-sm text-muted-foreground">No invoice data for this filter.</p>;
  } else {
    const row = data.table.rows[0];
    const count = readNumber(row, 0, "ExceptionCount");
    const value = readNumber(row, 1, "ExceptionValue");
    const threshold = readNumber(row, 2, "Threshold");
    const population = readNumber(row, 3, "PopulationCount");
    if (population === undefined || population === 0) {
      content = <p className="py-4 text-sm text-muted-foreground">No populated INV invoices for this filter.</p>;
    } else {
      content = <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500"><AlertTriangle size={18} aria-hidden="true" /></span>
            <div><p className="text-2xl font-semibold tabular-nums tracking-tight">{count === undefined ? "Unavailable" : integer.format(count)}</p><p className="text-xs text-muted-foreground">Invoices above the 95th percentile</p></div>
          </div>
          <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold tracking-wide text-amber-500">REVIEW</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-gradient-to-r from-teal-500/5 to-cyan-400/5 px-3 py-2.5">
          <Banknote size={17} className="shrink-0 text-teal-500" aria-hidden="true" />
          <div className="min-w-0"><p className="text-[11px] text-muted-foreground">Combined exception value · AED</p><p className={`break-words text-lg font-semibold tabular-nums ${value !== undefined && value < 0 ? "text-destructive" : ""}`}>{value === undefined ? "No data for this filter" : amount.format(value)}</p></div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{threshold === undefined ? "Threshold unavailable." : `Threshold: AED ${amount.format(threshold)}.`} <span className="tabular-nums">{integer.format(population)}</span> invoices assessed; populated lines aggregated per transaction ID.</p>
        {count === 0 && <p className="text-xs text-muted-foreground">No invoices strictly exceed the threshold.</p>}
      </div>;
    }
  }

  return <motion.section initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="rounded-2xl border border-border bg-card bg-gradient-to-br from-blue-500/5 to-transparent p-4 shadow-container-2" aria-label="High-Value Invoice Exceptions">
    <header className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-400 text-white"><ScanLine size={16} aria-hidden="true" /></span>
      <div><h2 className="text-visual-title font-visual-title">High-Value Invoice Exceptions</h2><p className="mt-0.5 text-[11px] text-muted-foreground">Filtered population · INV only</p></div>
    </header>
    {content}
  </motion.section>;
}
