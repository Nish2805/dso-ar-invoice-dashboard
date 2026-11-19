import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-volume-trend.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
    "Dim - Dates[Start_of_Month]": { name: "month", displayName: "Invoice month", format: "MMM yyyy" },
    "[InvoiceCount]": { name: "invoiceCount", displayName: "Distinct invoices", format: "#,0" },
};

export function invoiceVolumeTrend(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
    const conditions = buildFilterConditions(filters, filterDefs);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 260,
    padding: { left: 8, right: 18, top: 20, bottom: 8 },
    mark: {
        type: "area",
        interpolate: "linear",
        line: { color: "#6366f1", strokeWidth: 3 },
        point: { filled: true, fill: "#6366f1", stroke: "#ffffff", strokeWidth: 2, size: 65 },
        color: {
            gradient: "linear",
            x1: 0, y1: 0, x2: 0, y2: 1,
            stops: [
                { offset: 0, color: "#6366f15c" },
                { offset: 1, color: "#6366f105" },
            ],
        },
    },
    encoding: {
        x: {
            field: "month",
            type: "temporal",
            title: "Invoice month",
            axis: { format: "%b %Y", labelAngle: 0, labelOverlap: true, grid: false, tickCount: 6, labelPadding: 12, titlePadding: 18 },
        },
        y: {
            field: "invoiceCount",
            type: "quantitative",
            title: "Distinct invoices",
            scale: { zero: true },
            axis: { format: ",.0f", tickMinStep: 1, tickCount: 5, grid: true, gridDash: [3, 5], gridOpacity: 0.15, labelPadding: 10, titlePadding: 16 },
        },
        tooltip: [
            { field: "month", type: "temporal", title: "Month", format: "%B %Y" },
            { field: "invoiceCount", type: "quantitative", title: "Distinct invoices", format: ",.0f" },
        ],
    },
    config: {
        background: "transparent",
        view: { stroke: null },
        axis: { domain: false, ticks: false, labelFontSize: 11, titleFontSize: 11, titleFontWeight: 500 },
    },
};
