import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, BarChart3, FileText, Layers, ReceiptText, TrendingUp } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceKpis } from "@/queries/invoice-kpis/invoice-kpis";

const metrics = [
  { key: "InvoiceAmount", label: "Invoice amount", caption: "Total extended invoice value", icon: ReceiptText, monetary: true, secondary: false },
  { key: "InvoiceCount", label: "Invoices", caption: "Distinct transaction numbers", icon: FileText, monetary: false, secondary: false },
  { key: "AverageInvoiceValue", label: "Average invoice value", caption: "Invoice amount ÷ invoice count", icon: BarChart3, monetary: true, secondary: true },
  { key: "RevenueAmount", label: "Line revenue", caption: "Sum of invoice line revenue", icon: TrendingUp, monetary: true, secondary: true }
];

const amountFormatter = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const countFormatter = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });

function readNumber(row: unknown, index: number, key: string): number | undefined {
  const raw = Array.isArray(row)
    ? row[index]
    : row && typeof row === "object"
      ? (row as Record<string, unknown>)[`[${key}]`]
      : undefined;
  if (raw === null || raw === undefined || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function InvoiceKpis({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceKpis(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading invoice overview">
        {metrics.map((metric) => (
          <div key={metric.key} className="animate-pulse rounded-xl border border-border bg-blue-500/5 p-4">
            <div className="mb-3 h-3 w-28 rounded bg-blue-500/10" />
            <div className="mb-2 h-8 w-40 rounded bg-blue-500/10" />
            <div className="h-3 w-32 rounded bg-blue-500/10" />
          </div>
        ))}
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : String(error);
    content = <div role="alert" className="flex items-center gap-3 rounded-xl border border-border bg-destructive/5 p-4 text-sm text-destructive"><AlertCircle className="h-5 w-5 shrink-0" /><div><p className="font-semibold">Unable to load invoice overview</p><p className="mt-1 break-words">{message}</p></div></div>;
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No invoice data for the selected filters.</div>;
  } else {
    const row = data.table.rows[0];
    content = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => {
          const value = readNumber(row, index, metric.key);
          const Icon = metric.icon;
          return (
            <motion.div key={metric.key} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: index * 0.04 }} className={`relative min-w-0 overflow-hidden rounded-xl border border-border bg-gradient-to-br p-4 ${metric.secondary ? "from-teal-500/5 to-transparent" : "from-blue-500/10 to-transparent"}`}>
              <div className="mb-3 flex items-center gap-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm ${metric.secondary ? "from-teal-500 to-cyan-400" : "from-blue-600 to-sky-400"}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
              </div>
              {metric.monetary && <p className="mb-1 text-[10px] font-semibold tracking-widest text-muted-foreground">AED</p>}
              <p className={`break-words text-2xl font-bold leading-tight tracking-tight tabular-nums ${value !== undefined && value < 0 ? "text-destructive" : "text-foreground"}`}>
                {value === undefined ? "—" : metric.monetary ? amountFormatter.format(value) : countFormatter.format(value)}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{value === undefined ? "No data for this filter" : metric.caption}</p>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <section aria-label="Invoice Overview" className="rounded-2xl border border-border bg-card bg-gradient-to-br from-blue-500/5 to-transparent p-4 shadow-container-2">
      <header className="mb-4 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600"><Layers className="h-4 w-4" aria-hidden="true" /></span>
        <div><h2 className="text-visual-title font-visual-title">Invoice Overview</h2><p className="mt-0.5 text-xs text-muted-foreground">Billing and revenue · selected filters</p></div>
      </header>
      {content}
    </section>
  );
}
