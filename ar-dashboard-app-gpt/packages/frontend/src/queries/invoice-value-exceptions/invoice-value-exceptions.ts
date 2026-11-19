import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-value-exceptions.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[ExceptionCount]": { name: "exceptionCount", displayName: "High-value invoices", format: "#,0" },
  "[ExceptionValue]": { name: "exceptionValue", displayName: "Exception value (AED)", format: "#,0.00" },
  "[Threshold]": { name: "threshold", displayName: "95th percentile (AED)", format: "#,0.00" },
  "[PopulationCount]": { name: "populationCount", displayName: "Invoices assessed", format: "#,0" }
};

export function invoiceValueExceptions(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
