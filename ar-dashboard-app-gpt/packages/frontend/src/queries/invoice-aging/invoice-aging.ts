import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-aging.dax?raw";

const connection = "diezfinance";

// Fact - AR Invoice Aging is a point-in-time snapshot (its only relationship to Dim - Dates
// is through a single-value snapshot date column), so date filters can't meaningfully scope
// it — applying Year/Month/invoice-month-click would zero out this panel whenever the active
// date filter doesn't happen to match that one snapshot date. Business Unit and Customer relate
// to this table row-by-row (real relationships), so only those two filters apply here.
const APPLICABLE_FILTER_KEYS = new Set(["business-unit", "customer-click"]);

export const columnMetadata: ColumnMetadataMap = {
  "[Section]": { name: "section", displayName: "Section" },
  "[Label]": { name: "label", displayName: "Label" },
  "[Amount]": { name: "amount", displayName: "Amount", format: '"AED "#,0.00' },
  "[Sort]": { name: "sort", displayName: "Sort" }
};

export function invoiceAging(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const applicableDefs = filterDefs.filter((def) => APPLICABLE_FILTER_KEYS.has(def.key));
  const conditions = buildFilterConditions(filters, applicableDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}
