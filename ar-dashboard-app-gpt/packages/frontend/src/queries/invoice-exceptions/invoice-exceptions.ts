import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-exceptions.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "[Section]": { name: "section", displayName: "Exception group" },
  "[Code]": { name: "code", displayName: "Reported code" },
  "[Transactions]": { name: "transactions", displayName: "Transactions", format: "#,0" },
  "[Threshold]": { name: "threshold", displayName: "95th percentile", format: "#,0.00" },
  "[EligibleInvoices]": { name: "eligibleInvoices", displayName: "Eligible invoices", format: "#,0" }
};

export function invoiceExceptions(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
