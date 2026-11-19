import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./concentration.dax?raw";
import vegaLiteSpecJson from "./concentration.json";

const vegaLiteSpec = vegaLiteSpecJson as unknown as VisualizationSpec;

const connection = "diezfinance";

// Validated via run-dax-query — ROW()/UNION() aliases come back bare (not table-qualified).
export const columnMetadata: ColumnMetadataMap = {
    "[segment]": { name: "segment", displayName: "Segment" },
    "[Amount]": { name: "amount", displayName: "Amount", format: "#,0.00" },
};

export type ConcentrationFilters = DashboardFilters;

/** Top 10 customers' amount vs. everyone else's — a 2-slice concentration donut. */
export function concentration(filters?: ConcentrationFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);

    return { connection, query, columnMetadata, vegaLiteSpec };
}
