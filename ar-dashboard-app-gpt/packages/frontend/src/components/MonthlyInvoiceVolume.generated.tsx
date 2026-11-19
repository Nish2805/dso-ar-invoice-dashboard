import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, CalendarRange, Inbox, AlertCircle, Loader2 } from "lucide-react";
import { VegaVisual, useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { toDataTable } from "@/lib/to-data-table";
import { monthlyInvoiceVolume, vegaLiteSpec } from "@/queries/monthly-invoice-volume/monthly-invoice-volume";

const windows: { label: string; value: number | "all" }[] = [
  { label: "6M", value: 6 },
  { label: "1Y", value: 12 },
  { label: "3Y", value: 36 },
  { label: "All", value: "all" },
];

export function MonthlyInvoiceVolume({ filters }: { filters?: DashboardFilters }) {
  const [windowMonths, setWindowMonths] = useState<number | "all">(12);
  const theme = useCssTheme();
  const config = useMemo(() => monthlyInvoiceVolume(filters, filterDefs, windowMonths), [filters, windowMonths]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-muted-foreground" role="status">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
        <span className="text-sm">Loading monthly invoice activity…</span>
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice activity.";
    content = (
      <div className="flex h-[300px] flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
        <span className="rounded-2xl bg-destructive/10 p-3 text-destructive"><AlertCircle className="h-6 w-6" /></span>
        <p className="font-medium">Invoice volume unavailable</p>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-center">
        <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-500"><Inbox className="h-6 w-6" /></span>
        <p className="font-medium">No invoices in this view</p>
        <p className="max-w-sm text-sm text-muted-foreground">Try a wider time window or adjust the dashboard filters.</p>
      </div>
    );
  } else {
    const table = toDataTable(data.table, config.columnMetadata);
    content = (
      <div className="h-[320px] min-w-0 w-full pt-3">
        <VegaVisual data={table} spec={vegaLiteSpec} theme={theme} />
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="relative isolate h-full overflow-hidden rounded-2xl border border-blue-300/70 bg-gradient-to-br from-card to-blue-600/14 shadow-container-2"
      aria-label="Monthly Invoice Volume"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400" />
      <div className="px-6 pb-5 pt-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/10 p-3 text-indigo-500 ring-1 ring-indigo-500/10">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-visual-title font-visual-title font-bold">Monthly Invoice Volume</h2>
              <p className="mt-1 text-xs text-muted-foreground">Distinct transactions · not invoice lines</p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-muted/50 p-1 ring-1 ring-border" role="group" aria-label="Invoice time window">
            {windows.map(({ label, value }) => (
              <button
                key={label}
                type="button"
                aria-pressed={windowMonths === value}
                onClick={() => setWindowMonths(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${windowMonths === value ? "bg-card text-indigo-500 shadow-sm" : "text-muted-foreground hover:bg-card/70 hover:text-foreground"}`}
              >{label}</button>
            ))}
          </div>
        </header>
        {content}
        <footer className="mt-3 flex items-start gap-2 border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">
          <CalendarRange className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
          <span>{windowMonths === "all" ? "All available transaction months" : `Latest ${windowMonths} months ending with the most recent invoice month`} · dashboard filters apply within this window.</span>
        </footer>
      </div>
    </motion.section>
  );
}
