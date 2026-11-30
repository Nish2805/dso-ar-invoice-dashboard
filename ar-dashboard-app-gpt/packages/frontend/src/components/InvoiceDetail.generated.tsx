import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, FileSpreadsheet, Layers3, Loader2, SearchX } from "lucide-react";
import { DataGrid, type GridColumnDef } from "@microsoft/fabric-datagrid";
import { useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceDetail } from "@/queries/invoice-detail/invoice-detail";

const columns: GridColumnDef[] = [
  { id: "invoiceNumber", header: "Invoice", width: 150, minWidth: 125, sortable: true, filterable: true },
  { id: "invoiceDate", header: "Invoice date", width: 130, minWidth: 115, sortable: true, filterable: true },
  { id: "description", header: "Line description", width: 320, minWidth: 240, sortable: true, filterable: true },
  { id: "extendedAmount", header: "Line amount (AED)", width: 170, minWidth: 150, numericStyling: true, sortable: true },
  { id: "revenueAmount", header: "Revenue (AED)", width: 170, minWidth: 150, numericStyling: true, sortable: true },
  { id: "transactionClass", header: "Class", width: 85, minWidth: 75, sortable: true, filterable: true },
  { id: "transactionStatus", header: "Status", width: 95, minWidth: 80, sortable: true, filterable: true },
  { id: "completeFlag", header: "Complete", width: 90, minWidth: 80, sortable: true, filterable: true },
  { id: "customerId", header: "Customer ID", width: 145, minWidth: 120, sortable: true, filterable: true },
  { id: "lineId", header: "Line ID", width: 160, minWidth: 130, sortable: true, filterable: true },
  { id: "transactionId", header: "Transaction ID", width: 160, minWidth: 130, sortable: true, filterable: true }
];

export function InvoiceDetail({ filters }: { filters?: DashboardFilters }) {
  const theme = useCssTheme();
  const config = useMemo(() => invoiceDetail(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-80 flex-col items-center justify-center gap-3 text-muted-foreground" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
        <span className="text-sm">Loading recent invoice lines…</span>
      </div>
    );
  } else if (error || data?.status === "error") {
    content = (
      <div className="flex h-80 flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
        <div className="rounded-xl bg-destructive/10 p-3 text-destructive"><AlertCircle className="h-6 w-6" /></div>
        <p className="text-sm font-medium">Invoice details could not be loaded</p>
        <p className="max-w-lg break-words text-xs text-muted-foreground">{data?.status === "error" ? data.error.message : String(error)}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-80 flex-col items-center justify-center gap-3 text-center">
        <div className="rounded-xl bg-muted p-3 text-muted-foreground"><SearchX className="h-6 w-6" /></div>
        <p className="text-sm font-medium">No invoice lines match these filters</p>
        <p className="text-xs text-muted-foreground">Adjust the dashboard filters to explore another selection.</p>
      </div>
    );
  } else {
    content = (
      <div className="h-[340px] min-w-0 overflow-hidden">
        <DataGrid
          data={toDataTable(data.table, config.columnMetadata)}
          theme={theme}
          columns={columns}
          capabilities={{ pagination: 20, virtualization: true }}
          grandTotals="bottom"
        />
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="relative min-w-0 overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-card to-violet-500/16 shadow-xl shadow-violet-950/10 transition-shadow duration-300 hover:shadow-2xl"
      aria-label="Recent Invoice Line Details"
    >
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-violet-500 via-fuchsia-400 to-transparent" />
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-500"><FileSpreadsheet className="h-5 w-5" /></div>
          <div>
            <h2 className="text-visual-title font-visual-title font-bold">Recent Invoice Line Details</h2>
            <p className="mt-1 text-xs text-muted-foreground">Latest 100 lines · newest invoice dates first</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
          <Layers3 className="h-3.5 w-3.5" /> Line-level detail
        </span>
      </header>
      <div className="px-4 py-3">{content}</div>
      <footer className="flex flex-wrap justify-between gap-2 border-t border-border bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
        <span>Amounts in AED · one row per invoice line</span>
        <span>Totals cover the returned lines, not the full invoice portfolio.</span>
      </footer>
    </motion.section>
  );
}
