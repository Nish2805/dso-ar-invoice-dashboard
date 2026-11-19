import { useMemo } from "react";
import { motion } from "framer-motion";
import { Users, ArrowUpRight, RotateCcw, AlertCircle } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { topCustomers } from "@/queries/top-customers/top-customers";

const amountFormatter = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const compactFormatter = new Intl.NumberFormat("en-AE", { notation: "compact", maximumFractionDigits: 1 });

type Props = {
  filters?: DashboardFilters;
  onFilterChange?: (key: string, value: string | number | undefined) => void;
};

export function TopCustomers({ filters, onFilterChange }: Props) {
  const config = useMemo(() => topCustomers(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="space-y-4 py-3" role="status" aria-label="Loading top customers">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="animate-pulse space-y-2">
            <div className="h-4 w-2/3 rounded bg-blue-500/10" />
            <div className="h-1.5 rounded bg-blue-500/10" style={{ width: `${90 - i * 9}%` }} />
          </div>
        ))}
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load customer rankings.";
    content = <div role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/5 p-4 text-sm text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{message}</span></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="rounded-xl bg-blue-500/5 px-4 py-8 text-center text-sm text-muted-foreground">No customer invoices match these filters.</div>;
  } else {
    const customers = data.table.rows.map((row) => ({
      name: row[0] == null ? undefined : String(row[0]),
      amount: row[1] == null ? undefined : Number(row[1]),
    }));
    const maxMagnitude = Math.max(1, ...customers.map((customer) => Math.abs(customer.amount ?? 0)));
    const rankedTotal = customers.reduce((total, customer) => total + (customer.amount ?? 0), 0);

    content = (
      <>
        <div className="mb-3 flex items-center justify-between rounded-xl border border-blue-500/10 bg-blue-500/5 px-3 py-2">
          <span className="text-xs text-muted-foreground">Shown customers · net billing</span>
          <span className={`text-sm font-semibold tabular-nums ${rankedTotal < 0 ? "text-destructive" : "text-blue-600"}`} title={`AED ${amountFormatter.format(rankedTotal)}`}>AED {compactFormatter.format(rankedTotal)}</span>
        </div>
        <ol className="space-y-1">
          {customers.map((customer, index) => {
            const validAmount = customer.amount !== undefined && Number.isFinite(customer.amount);
            const negative = validAmount && customer.amount! < 0;
            return (
              <li key={`${customer.name ?? "blank"}-${index}`}>
                <button
                  type="button"
                  disabled={!onFilterChange || customer.name === undefined}
                  onClick={() => onFilterChange?.("customer", customer.name)}
                  aria-label={`Filter dashboard to ${customer.name ?? "unnamed customer"}`}
                  className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-blue-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-default"
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums ${index === 0 ? "bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm" : "bg-teal-500/10 text-teal-600"}`}>{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <span className="truncate text-xs font-medium" title={customer.name}>{customer.name ?? "Unnamed customer"}</span>
                      <span className={`shrink-0 text-xs font-semibold tabular-nums ${negative ? "text-destructive" : ""}`} title={validAmount ? `AED ${amountFormatter.format(customer.amount!)}` : "No data for this filter"}>
                        {validAmount ? compactFormatter.format(customer.amount!) : "No data"}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-blue-500/10">
                      <div
                        className={`h-full rounded-full ${negative ? "bg-destructive" : index < 3 ? "bg-gradient-to-r from-blue-600 to-sky-400" : "bg-gradient-to-r from-teal-500 to-cyan-400"}`}
                        style={{ width: `${validAmount ? Math.abs(customer.amount!) / maxMagnitude * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-sky-500 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">Amounts in AED · ranked by net invoice value. Bar length reflects absolute value; negative values appear in red.</p>
      </>
    );
  }

  return (
    <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden rounded-2xl border border-border bg-card shadow-container-2">
      <div className="bg-gradient-to-br from-blue-500/5 via-sky-500/5 to-transparent p-5">
        <header className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm"><Users aria-hidden="true" className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-visual-title font-visual-title leading-snug">Top 10 Customers by Invoice Amount (AED)</h2>
            <p className="mt-1 text-xs text-muted-foreground">Click a customer to explore their billing</p>
          </div>
          {onFilterChange && <button type="button" onClick={() => onFilterChange("customer", undefined)} title="Clear customer selection" aria-label="Clear customer selection" className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-blue-500/10 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"><RotateCcw className="h-3.5 w-3.5" /></button>}
        </header>
        {content}
      </div>
    </motion.section>
  );
}
