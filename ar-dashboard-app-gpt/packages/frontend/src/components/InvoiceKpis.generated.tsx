import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Banknote, Files, Calculator, TrendingUp, ReceiptText } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceKpis } from "@/queries/invoice-kpis/invoice-kpis";

const metrics = [
  { label: "AR Invoice Amount", caption: "Total invoiced · AED", icon: Banknote, color: "text-indigo-600 bg-indigo-500/15", accent: "from-indigo-500/14", bar: "bg-indigo-500", monetary: true },
  { label: "AR Invoices", caption: "Distinct transaction numbers", icon: Files, color: "text-sky-600 bg-sky-500/15", accent: "from-sky-500/14", bar: "bg-sky-500", monetary: false },
  { label: "Average Invoice Value", caption: "Invoice amount ÷ invoice count", icon: Calculator, color: "text-teal-600 bg-teal-500/15", accent: "from-teal-500/14", bar: "bg-teal-500", monetary: true },
  { label: "Line Revenue", caption: "Summed line revenue · AED", icon: TrendingUp, color: "text-amber-600 bg-amber-500/15", accent: "from-amber-500/14", bar: "bg-amber-500", monetary: true }
];
const money = new Intl.NumberFormat("en-AE", { notation: "compact", maximumFractionDigits: 2 });
const count = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const exactMoney = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function InvoiceKpis({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceKpis(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading invoice metrics">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-xl border border-border bg-muted/20 p-4 animate-pulse">
            <div className="h-3 w-28 rounded bg-muted" />
            <div className="mt-3 h-7 w-36 rounded bg-muted" />
            <div className="mt-2 h-3 w-32 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : String(error);
    content = (
      <div role="alert" className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
        <div className="min-w-0"><p className="text-sm font-medium">Invoice metrics could not be loaded</p><p className="break-words text-xs text-muted-foreground">{message}</p></div>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <p className="rounded-xl bg-muted/30 px-4 py-5 text-sm text-muted-foreground">No invoice data for this filter. Adjust the dashboard filters to explore another selection.</p>;
  } else {
    const row = data.table.rows[0];
    content = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => {
          const raw = row[index];
          const value = raw === null || raw === undefined || raw === "" ? null : Number(raw);
          const blank = value === null || !Number.isFinite(value);
          const Icon = metric.icon;
          return (
            <motion.div key={metric.label} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: index * 0.04 }} className={`relative overflow-hidden rounded-xl border border-border bg-gradient-to-br ${metric.accent} to-transparent p-4 shadow-sm`}>
              <span className={`absolute inset-x-0 top-0 h-0.5 ${metric.bar}`} />
              <div className="flex items-center gap-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${metric.color}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                <h3 className="text-xs font-medium text-muted-foreground">{metric.label}</h3>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5" title={blank ? "No data for this filter" : metric.monetary ? exactMoney.format(value!) : count.format(value!)}>
                {metric.monetary && !blank && <span className="text-xs font-semibold text-muted-foreground">AED</span>}
                <span className="text-2xl font-bold tracking-tight tabular-nums">{blank ? "—" : metric.monetary ? money.format(value!) : count.format(value!)}</span>
              </div>
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{blank ? "No data for this filter" : metric.caption}</p>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-xl shadow-slate-950/8" aria-label="AR Invoice Overview">
      <header className="mb-3 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10"><ReceiptText className="h-4 w-4 text-muted-foreground" aria-hidden="true" /></span>
        <div><h2 className="text-visual-title font-visual-title font-bold">AR Invoice Overview</h2><p className="text-xs text-muted-foreground">Invoice volume and value · current selection</p></div>
      </header>
      {content}
    </section>
  );
}
