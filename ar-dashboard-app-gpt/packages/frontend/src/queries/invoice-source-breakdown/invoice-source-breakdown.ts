import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-source-breakdown.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - AR Invoice Source[Name]": {
    name: "sourceName",
    displayName: "Invoice source"
  },
  "[InvoiceAmount]": {
    name: "invoiceAmount",
    displayName: "Invoice amount (AED)",
    format: "#,0.00"
  }
};

export function invoiceSourceBreakdown(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
