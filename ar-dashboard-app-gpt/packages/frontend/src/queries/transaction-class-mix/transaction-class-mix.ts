import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./transaction-class-mix.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Fact - AR Invoice[Transaction Class]": {
    name: "transactionClass",
    displayName: "Transaction class"
  },
  "[Transactions]": {
    name: "transactions",
    displayName: "Distinct transactions",
    format: "#,0"
  }
};

export function transactionClassMix(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  height: 280,
  mark: {
    type: "arc",
    innerRadius: 62,
    outerRadius: 94,
    cornerRadius: 5,
    padAngle: 0.025,
    strokeWidth: 0
  },
  encoding: {
    theta: {
      field: "transactions",
      type: "quantitative",
      stack: true
    },
    color: {
      field: "transactionClass",
      type: "nominal",
      title: null,
      scale: {
        domain: ["INV", "CM", "ONACC"],
        range: ["#2563eb", "#14b8a6", "#38bdf8"]
      },
      legend: {
        orient: "bottom",
        direction: "horizontal",
        columns: 2,
        labelFontSize: 11,
        labelLimit: 160,
        symbolType: "circle",
        symbolSize: 90,
        offset: 18,
        labelExpr: "datum.label === 'INV' ? 'Invoice' : datum.label === 'CM' ? 'Credit memo' : datum.label === 'ONACC' ? 'On-account' : datum.label"
      }
    },
    order: { field: "transactions", type: "quantitative", sort: "descending" },
    tooltip: [
      { field: "transactionClass", type: "nominal", title: "Transaction class" },
      { field: "transactions", type: "quantitative", title: "Distinct transactions", format: ",.0f" }
    ]
  },
  config: {
    view: { stroke: null }
  }
};