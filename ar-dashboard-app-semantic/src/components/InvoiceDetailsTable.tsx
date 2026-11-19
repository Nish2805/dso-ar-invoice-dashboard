import { useMemo } from "react";
import { DataGrid } from "@microsoft/fabric-datagrid";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { useThemeContext } from "@/hooks/theme.context";
import { toDataTable } from "@/lib/to-data-table";
import { downloadCsv } from "@/lib/csv";
import { invoiceDetails, type InvoiceDetailsFilters, columnMetadata } from "@/queries/invoice-details";
import type { QueryTable } from "@microsoft/rayfin-connector-fabric-semanticmodel";

function exportInvoiceDetailsCsv(queryTable: QueryTable): void {
    const headers = queryTable.columns.map((c) => columnMetadata[c.name]?.displayName ?? c.name);
    const rows = queryTable.rows.map((row) =>
        row.map((value) => (typeof value === "string" || typeof value === "number" ? value : value == null ? null : String(value))),
    );
    downloadCsv(`invoice-details-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

interface InvoiceDetailsTableProps {
    filters?: InvoiceDetailsFilters;
}

export function InvoiceDetailsTable({ filters }: InvoiceDetailsTableProps) {
    const { theme } = useThemeContext();
    const config = useMemo(() => invoiceDetails(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

    if (isLoading && !data) {
        return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load invoice details: {message}
            </div>
        );
    }

    if (!data || data.status !== "success" || data.table.rows.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-4 text-300 text-muted-foreground">
                No invoice lines for this selection.
            </div>
        );
    }

    const table = toDataTable(data.table, columnMetadata);

    return (
        <div id="invoice-details" className="rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="text-visual-title font-visual-title text-emphasis-foreground">Invoice Details</h3>
                <div className="flex items-center gap-3">
                    <span className="text-100 text-muted-foreground">Most recent {data.table.rows.length} lines</span>
                    <button
                        type="button"
                        onClick={() => exportInvoiceDetailsCsv(data.table)}
                        className="print-hide rounded-lg border border-sequential px-2.5 py-1 text-100 font-semibold text-sequential transition hover:bg-sequential/10"
                    >
                        Export CSV
                    </button>
                </div>
            </div>
            <div className="h-[420px]">
                <DataGrid
                    data={table}
                    theme={theme}
                    chromeless
                    capabilities={{ pagination: 20, virtualization: true }}
                    defaultSort={[{ columnId: "trxDate", direction: "desc" }]}
                />
            </div>
        </div>
    );
}
