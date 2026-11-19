import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, FileText, Inbox, Loader2 } from "lucide-react";
import { DataGrid, type GridColumnDef } from "@microsoft/fabric-datagrid";
import { useCssTheme } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { toDataTable } from "@/lib/to-data-table";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceDetails } from "@/queries/invoice-details/invoice-details";

const columns: GridColumnDef[] = [
  { id: "transactionId", header: "Transaction ID", width: 140, minWidth: 120, hidden: true },
  { id: "invoiceNumber", header: "Invoice", width: 150, minWidth: 120, sortable: true, filterable: true },
  { id: "invoiceDate", header: "Date", width: 125, minWidth: 115, sortable: true },
  { id: "customer", header: "Customer", width: 260, minWidth: 200, sortable: true, filterable: true },
  { id: "businessUnit", header: "Business unit", width: 190, minWidth: 150, sortable: true, filterable: true },
  { id: "source", header: "Source", width: 190, minWidth: 145, sortable: true, filterable: true },
  { id: "transactionClass", header: "Class", width: 85, minWidth: 75, sortable: true, filterable: true },
  { id: "status", header: "Status", width: 85, minWidth: 75, sortable: true, filterable: true },
  { id: "complete", header: "Complete", width: 85, minWidth: 75, sortable: true, filterable: true },
  { id: "invoiceAmount", header: "Invoice · AED", width: 160, minWidth: 145, numericStyling: true, sortable: true },
  { id: "revenueAmount", header: "Revenue · AED", width: 160, minWidth: 145, numericStyling: true, sortable: true }
];

export function InvoiceDetails({ filters }: { filters?: DashboardFilters }) {
  const theme = useCssTheme();
  const config = useMemo(() => invoiceDetails(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div role="status" className="flex h-80 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
        <span className="text-sm">Loading recent invoices…</span>
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load invoice details.";
    content = (
      <div role="alert" className="flex h-80 flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="rounded-xl bg-destructive/10 p-3 text-destructive"><AlertCircle className="h-6 w-6" /></div>
        <p className="text-sm font-medium">Invoice details unavailable</p>
        <p className="max-w-lg text-sm text-muted-foreground">{message}</p>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex h-80 flex-col items-center justify-center gap-3 text-center">
        <div className="rounded-xl bg-muted/60 p-3 text-muted-foreground"><Inbox className="h-6 w-6" /></div>
        <p className="text-sm font-medium">No matching invoices</p>
        <p className="text-sm text-muted-foreground">Adjust the dashboard filters to view recent transactions.</p>
      </div>
    );
  } else {
    const table = toDataTable(data.table, config.columnMetadata);
    content = (
      <div className="h-[460px] min-w-0 overflow-hidden px-2 pb-2">
        <DataGrid
          data={table}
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
      transition={{ duration: 0.22 }}
      aria-label="Recent Invoice Details"
      className="relative min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-container-2"
    >
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-indigo-500 via-sky-400 to-transparent" />
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-500"><FileText className="h-5 w-5" /></div>
          <div>
            <h2 className="text-visual-title font-visual-title">Recent Invoice Details</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Latest 100 transactions · newest first · amounts in AED</p>
          </div>
        </div>
        <span className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">Transaction ledger</span>
      </header>
      {content}
      <footer className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
        Amounts aggregate invoice lines. Totals reflect the displayed transactions, not the full ledger.
      </footer>
    </motion.section>
  );
}
