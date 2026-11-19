import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./trend-volume.dax?raw";
import vegaLiteSpecJson from "./trend-volume.json";

const vegaLiteSpec = vegaLiteSpecJson as unknown as VisualizationSpec;

const connection = "diezfinance";

// Validated via run-dax-query — dimension pass-through columns come back table-qualified.
export const columnMetadata: ColumnMetadataMap = {
    "Dim - Dates[Year]": { name: "year", displayName: "Year" },
    "Dim - Dates[Month]": { name: "month", displayName: "Month" },
    "Dim - Dates[Month_Name_Short]": { name: "monthLabel", displayName: "Month" },
    "[MonthCount]": { name: "count", displayName: "Invoice Count" },
    "[series]": { name: "series", displayName: "Series" },
};

export type TrendVolumeFilters = DashboardFilters;

/**
 * Current-vs-prior-year monthly invoice COUNT — the volume counterpart to
 * `trend` (which tracks amount). Same month-range brush semantics: the
 * chart always shows the full Jan-Dec context even while a month filter
 * from either trend chart is active elsewhere.
 */
export function trendVolume(filters?: TrendVolumeFilters) {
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
