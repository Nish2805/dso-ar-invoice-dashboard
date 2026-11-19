import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-amount-exceptions.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[Threshold]": { name: "threshold", displayName: "95th percentile", format: "#,0.00" },
  "[ExceptionCount]": { name: "exceptionCount", displayName: "Flagged invoices", format: "#,0" },
  "[ExceptionAmount]": { name: "exceptionAmount", displayName: "Flagged invoice amount", format: "#,0.00" },
  "[PopulationCount]": { name: "populationCount", displayName: "Invoices assessed", format: "#,0" }
};

export function invoiceAmountExceptions(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
