import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-detail.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[InvoiceNumber]": { name: "invoiceNumber", displayName: "Invoice" },
  "[TransactionId]": { name: "transactionId", displayName: "Transaction ID" },
  "[InvoiceDate]": { name: "invoiceDate", displayName: "Invoice date", format: "dd MMM yyyy" },
  "[CustomerId]": { name: "customerId", displayName: "Customer ID" },
  "[TransactionClass]": { name: "transactionClass", displayName: "Class" },
  "[TransactionStatus]": { name: "transactionStatus", displayName: "Status" },
  "[CompleteFlag]": { name: "completeFlag", displayName: "Complete" },
  "[LineId]": { name: "lineId", displayName: "Line ID" },
  "[Description]": { name: "description", displayName: "Line description" },
  "[ExtendedAmount]": { name: "extendedAmount", displayName: "Line amount (AED)", format: '"AED "#,0.00;"AED "-#,0.00;"AED "0.00' },
  "[RevenueAmount]": { name: "revenueAmount", displayName: "Revenue (AED)", format: '"AED "#,0.00;"AED "-#,0.00;"AED "0.00' }
};

export function invoiceDetail(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
