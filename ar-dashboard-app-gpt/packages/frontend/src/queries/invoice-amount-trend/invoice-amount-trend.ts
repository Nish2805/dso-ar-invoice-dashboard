import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./invoice-amount-trend.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": {
    name: "month",
    displayName: "Calendar Month",
    format: "MMM yyyy",
  },
  "[InvoiceAmount]": {
    name: "invoiceAmount",
    displayName: "Invoice Amount",
    format: "#,0.00;(#,0.00)",
  },
};

export function invoiceAmountTrend(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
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
    color: {
      gradient: "linear",
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "#6366f16b" },
        { offset: 1, color: "#6366f105" },
      ],
    },
    line: { color: "#6366f1", strokeWidth: 3 },
    point: { filled: true, fill: "#6366f1", stroke: "#ffffff", strokeWidth: 2, size: 60 },
  },
  params: [
    { name: "monthHover", select: { type: "point", fields: ["month"], nearest: true, on: "pointerover", clear: "pointerout" } },
  ],
  encoding: {
    x: {
      field: "month",
      type: "temporal",
      title: "Calendar month",
      axis: { format: "%b %Y", labelAngle: 0, labelOverlap: "greedy", tickCount: 6, grid: false, labelPadding: 12, titlePadding: 16 },
    },
    y: {
      field: "invoiceAmount",
      type: "quantitative",
      title: "Invoiced value",
      scale: { zero: true },
      axis: { format: "~s", tickCount: 5, domain: false, ticks: false, grid: true, gridDash: [3, 5], gridOpacity: 0.16, labelPadding: 10, titlePadding: 16 },
    },
    tooltip: [
      { field: "month", type: "temporal", title: "Month", format: "%B %Y" },
      { field: "invoiceAmount", type: "quantitative", title: "Invoice amount", format: ",.2f" },
    ],
    order: { field: "month", type: "temporal" },
  },
  config: {
    background: "transparent",
    view: { stroke: null },
    axis: { domain: false, labelFont: "Inter, sans-serif", titleFont: "Inter, sans-serif", labelFontSize: 11, titleFontSize: 11, titleFontWeight: 500 },
  },
};
