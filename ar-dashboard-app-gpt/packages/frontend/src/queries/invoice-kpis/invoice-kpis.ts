import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-kpis.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[InvoiceAmount]": { name: "invoiceAmount", displayName: "Invoice Amount (AED)", format: "#,0.00" },
  "[InvoiceCount]": { name: "invoiceCount", displayName: "Invoices", format: "#,0" },
  "[AverageInvoiceValue]": { name: "averageInvoiceValue", displayName: "Average Invoice Value (AED)", format: "#,0.00" },
  "[RevenueAmount]": { name: "revenueAmount", displayName: "Line Revenue (AED)", format: "#,0.00" }
};

export function invoiceKpis(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
