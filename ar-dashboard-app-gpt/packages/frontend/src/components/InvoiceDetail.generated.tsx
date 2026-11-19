import { useMemo } from "react";
import { motion } from "framer-motion";
import { FileText, AlertCircle, Inbox, Loader2 } from "lucide-react";
import { DataGrid, type GridColumnDef } from "@microsoft/fabric-datagrid";
import { useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { toDataTable } from "@/lib/to-data-table";
import { invoiceDetail } from "@/queries/invoice-detail/invoice-detail";

const columns: GridColumnDef[] = [
  { id: "invoiceNumber", header: "Invoice", width: 150, minWidth: 120, sortable: true, filterable: true },
  { id: "invoiceDate", header: "Date", width: 125, minWidth: 110, sortable: true },
  { id: "customerName", header: "Customer", width: 240, minWidth: 180, sortable: true, filterable: true },
  { id: "sourceName", header: "Source", width: 165, minWidth: 130, sortable: true, filterable: true },
  { id: "transactionClass", header: "Class", width: 80, minWidth: 70, sortable: true, filterable: true },
  { id: "transactionStatus", header: "Status", width: 90, minWidth: 75, sortable: true, filterable: true },
  { id: "completeFlag", header: "Complete", width: 85, minWidth: 75, sortable: true, filterable: true },
  { id: "description", header: "Line description", width: 300, minWidth: 220, sortable: true, filterable: true },
  { id: "lineAmount", header: "Line amount · AED", width: 165, minWidth: 145, numericStyling: true, sortable: true },
  { id: "revenueAmount", header: "Revenue · AED", width: 165, minWidth: 145, numericStyling: true, sortable: true },
  { id: "transactionId", header: "Transaction ID", width: 150, minWidth: 120, hidden: true, sortable: true },
  { id: "customerId", header: "Customer ID", width: 140, minWidth: 110, hidden: true, sortable: true },
  { id: "sourceId", header: "Source ID", width: 100, minWidth: 80, hidden: true, sortable: true },
  { id: "lineId", header: "Line ID", width: 160, minWidth: 130, hidden: true, sortable: true }
];

export function InvoiceDetail({ filters }: { filters?: DashboardFilters }) {
  const theme = useCssTheme();
  const config = useMemo(() => invoiceDetail(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="flex h-72 items-center justify-center gap-3 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-sky-500" /> Loading recent invoice lines…
      </div>
    );
  } else if (error || data?.status === "error") {
    content = (
      <div className="flex h-72 flex-col items-center justify-center gap-2 px-6 text-center" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="text-sm font-medium text-destructive">Unable to load invoice details</p>
        <p className="max-w-xl text-xs text-muted-foreground">{data?.status === "error" ? data.error.message : String(error)}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-72 flex-col items-center justify-center gap-2 text-center">
        <Inbox className="h-7 w-7 text-sky-500" />
        <p className="text-sm font-medium">No invoice lines match these filters</p>
        <p className="text-xs text-muted-foreground">Adjust the dashboard filters to explore another selection.</p>
      </div>
    );
  } else {
    const table = toDataTable(data.table, config.columnMetadata);
    content = (
      <>
        <div className="h-[440px] min-w-0 overflow-auto px-4 pb-4">
          <DataGrid
            data={table}
            theme={theme}
            columns={columns}
            capabilities={{ pagination: 20, virtualization: true }}
            grandTotals="bottom"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-blue-500/5 px-5 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">{data.table.rows.length.toLocaleString()} recent lines · newest first</span>
          <span>Totals cover the returned lines only, not all invoices.</span>
        </div>
      </>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card bg-gradient-to-br from-blue-500/5 via-transparent to-cyan-500/5 shadow-container-2"
      aria-label="Recent Invoice Line Details"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-visual-title font-visual-title">Recent Invoice Line Details</h2>
            <p className="mt-1 text-xs text-muted-foreground">Latest 100 lines · resolved customer and source names</p>
          </div>
        </div>
        <span className="rounded-full border border-teal-500/20 bg-gradient-to-r from-teal-500/10 to-cyan-400/10 px-3 py-1 text-xs font-medium text-teal-600">Amounts in AED</span>
      </header>
      {content}
    </motion.section>
  );
}
