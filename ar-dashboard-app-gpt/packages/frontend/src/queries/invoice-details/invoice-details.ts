import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-details.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[TransactionId]": { name: "transactionId", displayName: "Transaction ID" },
  "[InvoiceNumber]": { name: "invoiceNumber", displayName: "Invoice" },
  "[InvoiceDate]": { name: "invoiceDate", displayName: "Date", format: "dd MMM yyyy" },
  "[Customer]": { name: "customer", displayName: "Customer" },
  "[BusinessUnit]": { name: "businessUnit", displayName: "Business unit" },
  "[Source]": { name: "source", displayName: "Source" },
  "[TransactionClass]": { name: "transactionClass", displayName: "Class" },
  "[Status]": { name: "status", displayName: "Status" },
  "[Complete]": { name: "complete", displayName: "Complete" },
  "[InvoiceAmount]": { name: "invoiceAmount", displayName: "Invoice · AED", format: "#,0.00;(#,0.00);0.00" },
  "[RevenueAmount]": { name: "revenueAmount", displayName: "Revenue · AED", format: "#,0.00;(#,0.00);0.00" }
};

export function invoiceDetails(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
