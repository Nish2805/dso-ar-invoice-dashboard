import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./kpis.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
    "[total_amount]": { name: "totalAmount", displayName: "Invoice Amount", format: "#,0.00" },
    "[invoice_count]": { name: "invoiceCount", displayName: "Invoices" },
    "[avg_invoice_value]": { name: "avgInvoiceValue", displayName: "Avg Invoice Value", format: "#,0.00" },
    "[largest_invoice]": { name: "largestInvoice", displayName: "Largest Invoice", format: "#,0.00" },
    "[smallest_invoice]": { name: "smallestInvoice", displayName: "Smallest Invoice", format: "#,0.00" },
    "[credit_memo_total]": { name: "creditMemoTotal", displayName: "Credit Memos", format: "#,0.00" },
    "[yoy_growth_pct]": { name: "yoyGrowthPct", displayName: "YoY Growth %" },
    "[yoy_current_year]": { name: "yoyCurrentYear", displayName: "YoY Current Year" },
    "[yoy_previous_year]": { name: "yoyPreviousYear", displayName: "YoY Previous Year" },
};

export type KpiFilters = DashboardFilters;

export function kpis(filters?: KpiFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);

    return { connection, query, columnMetadata };
}
