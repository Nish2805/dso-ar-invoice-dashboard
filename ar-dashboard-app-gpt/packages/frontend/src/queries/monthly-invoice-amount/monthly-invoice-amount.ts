import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./monthly-invoice-amount.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": { name: "month", displayName: "Invoice month", format: "MMM yyyy" },
  "[InvoiceAmount]": { name: "invoiceAmount", displayName: "Invoice amount (AED)", format: "#,0.00" },
};

export function monthlyInvoiceAmount(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[], windowMonths: number) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const months = Math.max(1, Math.trunc(windowMonths));
  const windowCondition = `, FILTER(
    'Dim - Dates',
    VAR LatestInvoiceDate = CALCULATE(MAX('Fact - AR Invoice'[Transaction Date]), REMOVEFILTERS())
    RETURN NOT ISBLANK(LatestInvoiceDate)
      && 'Dim - Dates'[Date] >= EOMONTH(LatestInvoiceDate, -${months}) + 1
      && 'Dim - Dates'[Date] <= EOMONTH(LatestInvoiceDate, 0)
  )`;
  const query = applyFilterConditions(baseQuery, conditions).replace("/*WINDOW*/", windowCondition);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  height: 290,
  mark: {
    type: "area",
    color: {
      gradient: "linear",
      x1: 0, y1: 0, x2: 0, y2: 1,
      stops: [
        { offset: 0, color: "rgba(37,99,235,0.48)" },
        { offset: 1, color: "rgba(56,189,248,0.03)" },
      ],
    },
    line: { color: "#2563eb", strokeWidth: 3 },
    point: { filled: true, fill: "#38bdf8", stroke: "#2563eb", strokeWidth: 2, size: 48 },
  },
  encoding: {
    x: {
      field: "month",
      type: "temporal",
      title: "Invoice month",
      axis: { format: "%b %Y", labelAngle: -30, tickCount: 12, grid: false, labelPadding: 10, titlePadding: 16 },
    },
    y: {
      field: "invoiceAmount",
      type: "quantitative",
      title: "Invoice amount · AED",
      scale: { zero: true, nice: true },
      axis: { format: "~s", tickCount: 5, grid: true, gridOpacity: 0.12, domain: false, labelPadding: 8, titlePadding: 14 },
    },
    tooltip: [
      { field: "month", type: "temporal", title: "Invoice month", format: "%B %Y" },
      { field: "invoiceAmount", type: "quantitative", title: "Invoice amount (AED)", format: ",.2f" },
    ],
  },
  config: {
    view: { stroke: null },
    axis: { labelFontSize: 11, titleFontSize: 11, titleFontWeight: 500, tickSize: 0 },
  },
};
