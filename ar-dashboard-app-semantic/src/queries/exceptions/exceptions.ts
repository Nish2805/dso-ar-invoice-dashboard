import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./exceptions.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
    "[high_value_count]": { name: "highValueCount", displayName: "High-Value Outliers" },
    "[high_value_threshold]": { name: "highValueThreshold", displayName: "P99 Threshold", format: "#,0.00" },
    "[low_value_count]": { name: "lowValueCount", displayName: "Low-Value Outliers" },
    "[low_value_threshold]": { name: "lowValueThreshold", displayName: "P1 Threshold", format: "#,0.00" },
};

export type ExceptionsFilters = DashboardFilters;

/**
 * Per-invoice P99/P1 outlier counts (positive invoice totals only — mirrors
 * `backend/app/aggregations.py`'s `invoice_exceptions`). Credit-memo total and
 * the peak-swing month are derived client-side from KPI/trend data already
 * fetched elsewhere, not duplicated here.
 */
export function exceptions(filters?: ExceptionsFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);

    return { connection, query, columnMetadata };
}
