import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./top-customers.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Customer[PartyName]": { name: "customerName", displayName: "Customer" },
  "[InvoiceAmount]": { name: "invoiceAmount", displayName: "Invoice amount (AED)", format: "#,0.00" },
};

export function topCustomers(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
