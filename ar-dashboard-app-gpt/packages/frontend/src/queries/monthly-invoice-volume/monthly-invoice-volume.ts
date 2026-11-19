import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./monthly-invoice-volume.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": { name: "month", displayName: "Transaction month", format: "MMM yyyy" },
  "[InvoiceCount]": { name: "invoiceCount", displayName: "Distinct invoices", format: "#,0" },
};

export function monthlyInvoiceVolume(
  filters: DashboardFilters | undefined,
  filterDefs: readonly FilterDef[],
  windowMonths: number | "all",
) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const months = windowMonths === "all" ? undefined : Math.max(1, Math.floor(windowMonths));
  const windowCondition = months === undefined ? "" : `, FILTER('Dim - Dates', 'Dim - Dates'[Date] >= EDATE(LatestInvoiceMonth, ${1 - months}) && 'Dim - Dates'[Date] <= EOMONTH(LatestInvoiceMonth, 0))`;
  const query = applyFilterConditions(baseQuery, conditions).replace("/*WINDOW*/", windowCondition);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  mark: {
    type: "area",
    line: { color: "#6366f1", strokeWidth: 3 },
    point: { filled: true, fill: "#6366f1", size: 42 },
    color: {
      gradient: "linear",
      x1: 0, y1: 0, x2: 0, y2: 1,
      stops: [
        { offset: 0, color: "#6366f160" },
        { offset: 1, color: "#6366f105" },
      ],
    },
    tooltip: true,
  },
  encoding: {
    x: {
      field: "month", type: "temporal", title: "Transaction month",
      axis: { format: "%b %Y", labelAngle: -35, tickCount: 6, grid: false, labelPadding: 10, titlePadding: 16 },
    },
    y: {
      field: "invoiceCount", type: "quantitative", title: "Distinct invoices",
      scale: { zero: true },
      axis: { format: "~s", tickCount: 5, grid: true, gridOpacity: 0.12, domain: false, ticks: false, labelPadding: 8, titlePadding: 14 },
    },
    tooltip: [
      { field: "month", type: "temporal", title: "Month", format: "%B %Y" },
      { field: "invoiceCount", type: "quantitative", title: "Distinct invoices", format: ",.0f" },
    ],
  },
};
