import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./trend.dax?raw";
import vegaLiteSpecJson from "./trend.json";

const vegaLiteSpec = vegaLiteSpecJson as unknown as VisualizationSpec;

const connection = "diezfinance";

// Validated via run-dax-query — dimension pass-through columns come back table-qualified.
export const columnMetadata: ColumnMetadataMap = {
    "Dim - Dates[Year]": { name: "year", displayName: "Year" },
    "Dim - Dates[Month]": { name: "month", displayName: "Month" },
    "Dim - Dates[Month_Name_Short]": { name: "monthLabel", displayName: "Month" },
    "[MonthAmount]": { name: "amount", displayName: "Invoice Amount", format: "#,0.00" },
    "[series]": { name: "series", displayName: "Series" },
};

export type TrendFilters = DashboardFilters;

/**
 * The month-range brush on this chart sets the app's global `monthFrom`/`monthTo`
 * filters (which every other section reacts to) — but the chart itself keeps
 * showing the full Jan-Dec context so the brush has something to drag across.
 *
 * `year` is also self-excluded from the shared filter conditions: applying it to
 * `_Filtered` would restrict the whole query to just that one year, leaving no
 * data at all for the Prior Year comparison line. Instead the selected year (if
 * any) is passed through as an explicit DAX literal so the query can compute
 * "selected year vs. selected year − 1" deterministically.
 */
export function trend(filters?: TrendFilters) {
    const selectedYear = filters?.year;
    const selfFilters: DashboardFilters = { ...filters };
    delete selfFilters.year;
    delete selfFilters.month;
    delete selfFilters.monthFrom;
    delete selfFilters.monthTo;

    const conditions = buildInvoiceFilterConditions(selfFilters);
    const query = applyFilterConditions(baseQuery, conditions).replace(
        "/*SELECTED_YEAR*/",
        selectedYear !== undefined && Number.isInteger(selectedYear) ? String(selectedYear) : "BLANK()",
    );

    return { connection, query, columnMetadata, vegaLiteSpec };
}
