import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./monthly-invoice-trend.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Dates[Start_of_Month]": {
    name: "monthStart",
    displayName: "Month",
    format: "MMM yyyy"
  },
  "[InvoiceAmount]": {
    name: "invoiceAmount",
    displayName: "Invoice Amount",
    format: "#,0.00;(#,0.00)"
  }
};

export function monthlyInvoiceTrend(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  mark: {
    type: "area",
    line: { color: "#6366f1", strokeWidth: 3 },
    point: { filled: true, fill: "#6366f1", size: 24 },
    color: {
      gradient: "linear",
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "#6366f166" },
        { offset: 1, color: "#6366f103" }
      ]
    },
    tooltip: true
  },
  encoding: {
    x: {
      field: "monthStart",
      type: "temporal",
      title: "Invoice month",
      axis: {
        format: "%b %Y",
        labelAngle: 0,
        labelOverlap: true,
        tickCount: 7,
        grid: false,
        domain: false,
        labelPadding: 10,
        titlePadding: 16
      }
    },
    y: {
      field: "invoiceAmount",
      type: "quantitative",
      title: "Invoice amount",
      scale: { zero: true },
      axis: {
        format: "~s",
        tickCount: 5,
        grid: true,
        gridOpacity: 0.12,
        domain: false,
        ticks: false,
        labelPadding: 8,
        titlePadding: 16
      }
    },
    tooltip: [
      { field: "monthStart", type: "temporal", title: "Month", format: "%B %Y" },
      { field: "invoiceAmount", type: "quantitative", title: "Invoice amount", format: ",.2f" }
    ]
  }
};
