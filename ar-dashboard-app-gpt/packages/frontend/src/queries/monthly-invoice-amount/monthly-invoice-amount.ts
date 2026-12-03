import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./monthly-invoice-amount.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": { name: "invoiceMonth", displayName: "Invoice Month", format: "MMM yyyy" },
  "[InvoiceAmount]": { name: "invoiceAmount", displayName: "Invoice Amount (AED)", format: "#,0.00" },
};

export function monthlyInvoiceAmount(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[], windowMonths: number) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const latestTransaction = applyFilterConditions(
    "CALCULATE(MAX('Fact - AR Invoice'[Transaction Date]), CALCULATETABLE('Fact - AR Invoice' /*FILTERS*/))",
    conditions,
  );
  const periods = Math.max(1, Math.floor(windowMonths));
  const windowCondition = `, FILTER('Dim - Dates', VAR LatestTransaction = ${latestTransaction} RETURN NOT ISBLANK(LatestTransaction) && 'Dim - Dates'[Date] >= EDATE(DATE(YEAR(LatestTransaction), MONTH(LatestTransaction), 1), ${1 - periods}) && 'Dim - Dates'[Date] <= EOMONTH(LatestTransaction, 0))`;
  const query = applyFilterConditions(baseQuery, conditions).replace("/*WINDOW*/", windowCondition);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  background: "transparent",
  transform: [{ joinaggregate: [{ op: "max", field: "invoiceAmount", as: "peakAmount" }] }],
  encoding: {
    x: {
      field: "invoiceMonth",
      type: "temporal",
      title: "Invoice month",
      axis: { format: "%b %y", labelAngle: 0, tickCount: 5, labelOverlap: "parity", grid: false, labelPadding: 10, titlePadding: 14 },
    },
    y: {
      field: "invoiceAmount",
      type: "quantitative",
      title: "Invoice amount · AED",
      scale: { zero: true, nice: true },
      axis: { format: "~s", tickCount: 5, grid: true, gridOpacity: 0.12, domain: false, ticks: false, labelPadding: 8, titlePadding: 14 },
    },
  },
  layer: [
    {
      mark: {
        type: "area",
        line: { color: "#0e7490", strokeWidth: 3 },
        point: { filled: true, fill: "#0e7490", size: 60, stroke: "#ffffff", strokeWidth: 2 },
        color: {
          gradient: "linear",
          x1: 0, y1: 0, x2: 0, y2: 1,
          stops: [
            { offset: 0, color: "#06b6d499" },
            { offset: 0.55, color: "#06b6d430" },
            { offset: 1, color: "#06b6d406" },
          ],
        },
      },
      encoding: {
        tooltip: [
          { field: "invoiceMonth", type: "temporal", title: "Invoice month", format: "%B %Y" },
          { field: "invoiceAmount", type: "quantitative", title: "Amount (AED)", format: ",.2f" },
        ],
      },
    },
    {
      mark: { type: "text", dy: -14, fontSize: 11, fontWeight: 700 },
      encoding: {
        text: { field: "invoiceAmount", type: "quantitative", format: "~s" },
        color: { value: "#0e7490" },
        opacity: { condition: { test: "datum.invoiceAmount === datum.peakAmount", value: 1 }, value: 0 },
      },
    },
  ],
};