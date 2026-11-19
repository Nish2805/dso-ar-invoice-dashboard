import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./invoice-details.dax?raw";

const connection = "diezfinance";

// Validated via run-dax-query — SELECTCOLUMNS aliases come back bare (not table-qualified).
export const columnMetadata: ColumnMetadataMap = {
    "[AccountNumber]": { name: "accountNumber", displayName: "Account Number" },
    "[AccountName]": { name: "accountName", displayName: "Account Name" },
    "[TrxNumber]": { name: "trxNumber", displayName: "Transaction Number" },
    "[TrxDate]": { name: "trxDate", displayName: "Date" },
    "[TrxClass]": { name: "trxClass", displayName: "Trx Class" },
    "[LineType]": { name: "lineType", displayName: "Line Type" },
    "[Amount]": { name: "amount", displayName: "Invoice Amount", format: "#,0.00" },
};

export type InvoiceDetailsFilters = DashboardFilters;

/** Most recent ~500 invoice lines (ties on date keep the result close to, not exactly, 500 rows). */
export function invoiceDetails(filters?: InvoiceDetailsFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query, columnMetadata };
}
