import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./invoice-record-type-mix.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
    "Dim - Record Type[Meaning]": { name: "recordType", displayName: "Record Type" },
    "[InvoiceCount]": { name: "invoiceCount", displayName: "Invoice Count", format: "#,0" },
};

export function invoiceRecordTypeMix(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
    const conditions = buildFilterConditions(filters, filterDefs);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
    width: 300,
    height: 260,
    mark: {
        type: "arc",
        innerRadius: 76,
        outerRadius: 108,
        cornerRadius: 7,
        padAngle: 0.035,
        stroke: "transparent",
        strokeWidth: 2,
    },
    encoding: {
        x: { value: 150 },
        y: { value: 130 },
        theta: { field: "invoiceCount", type: "quantitative", stack: true },
        color: {
            field: "recordType",
            type: "nominal",
            title: "Record type",
            scale: { range: ["#6366f1", "#2dd4bf"] },
            legend: {
                orient: "bottom",
                direction: "horizontal",
                title: null,
                symbolType: "circle",
                symbolSize: 110,
                labelFontSize: 12,
                labelLimit: 240,
                offset: 14,
            },
        },
        order: { field: "invoiceCount", type: "quantitative", sort: "descending" },
        tooltip: [
            { field: "recordType", type: "nominal", title: "Record type" },
            { field: "invoiceCount", type: "quantitative", title: "Invoices", format: ",.0f" },
        ],
    },
    config: {
        view: { stroke: null },
        background: "transparent",
        font: "Inter, sans-serif",
    },
};
