import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./monthly-invoice-count.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": {
    name: "invoiceMonth",
    displayName: "Invoice month",
    format: "MMM yyyy",
  },
  "[InvoiceCount]": {
    name: "invoiceCount",
    displayName: "Distinct invoices",
    format: "#,0",
  },
};

export function monthlyInvoiceCount(
  filters: DashboardFilters | undefined,
  filterDefs: readonly FilterDef[],
  windowMonths: number | "all",
) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const filteredQuery = applyFilterConditions(baseQuery, conditions);
  const months = windowMonths === "all" ? undefined : Math.max(1, Math.floor(windowMonths));
  const monthStart = "DATE(YEAR(TODAY()), MONTH(TODAY()), 1)";
  const windowCondition = months === undefined ? "" : `, FILTER('Dim - Dates', 'Dim - Dates'[Date] >= EDATE(${monthStart}, -${months - 1}) && 'Dim - Dates'[Date] < EDATE(${monthStart}, 1))`;
  const query = filteredQuery.replace("/*WINDOW*/", windowCondition);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  width: "container",
  height: 220,
  mark: {
    type: "area",
    interpolate: "linear",
    line: { color: "#6366f1", strokeWidth: 2.5 },
    point: { filled: true, fill: "#6366f1", size: 36 },
    color: {
      gradient: "linear",
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "#6366f155" },
        { offset: 1, color: "#6366f104" },
      ],
    },
  },
  encoding: {
    x: {
      field: "invoiceMonth",
      type: "temporal",
      title: "Invoice month",
      axis: { format: "%b %y", labelAngle: 0, tickCount: 6, grid: false, labelPadding: 10, titlePadding: 14 },
    },
    y: {
      field: "invoiceCount",
      type: "quantitative",
      title: "Distinct invoices",
      scale: { zero: true, nice: true },
      axis: { format: "~s", tickCount: 5, grid: true, gridOpacity: 0.12, domain: false, ticks: false, labelPadding: 8, titlePadding: 12 },
    },
    tooltip: [
      { field: "invoiceMonth", type: "temporal", title: "Month", format: "%B %Y" },
      { field: "invoiceCount", type: "quantitative", title: "Distinct invoices", format: ",.0f" },
    ],
  },
  config: {
    view: { stroke: null },
    axis: { labelFontSize: 11, titleFontSize: 11, titleFontWeight: "normal" },
  },
};
