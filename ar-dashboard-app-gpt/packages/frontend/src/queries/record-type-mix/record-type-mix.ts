import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import baseQuery from "./record-type-mix.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
  "Dim - Record Type[Meaning]": { name: "meaning", displayName: "Record Type" },
  "[TransactionCount]": { name: "transactionCount", displayName: "Transactions", format: "#,0" }
};

export function recordTypeMix(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
  const conditions = buildFilterConditions(filters, filterDefs);
  const query = applyFilterConditions(baseQuery, conditions);
  return { connection, query, columnMetadata };
}

export const vegaLiteSpec: VisualizationSpec = {
  mark: {
    type: "arc",
    innerRadius: 76,
    outerRadius: 112,
    cornerRadius: 6,
    padAngle: 0.025,
    stroke: "#ffffff",
    strokeWidth: 2
  },
  encoding: {
    x: { value: 140 },
    y: { value: 130 },
    theta: { field: "transactionCount", type: "quantitative", stack: true },
    color: {
      field: "meaning",
      type: "nominal",
      scale: { range: ["#6366f1", "#14b8a6"] },
      legend: { title: "Record type", orient: "bottom", direction: "horizontal", symbolType: "circle", labelFontSize: 12, titleFontSize: 11 }
    },
    order: { field: "transactionCount", type: "quantitative", sort: "descending" },
    tooltip: [
      { field: "meaning", type: "nominal", title: "Record type" },
      { field: "transactionCount", type: "quantitative", title: "Distinct transactions", format: ",.0f" }
    ]
  }
};
