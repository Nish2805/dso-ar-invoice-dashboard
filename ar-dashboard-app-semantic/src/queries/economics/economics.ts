import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./economics.dax?raw";

const connection = "diezfinance";

export const columnMetadata: ColumnMetadataMap = {
    "[median_invoice_value]": { name: "medianInvoiceValue", displayName: "Median Invoice Value", format: "#,0.00" },
    "[invoices_per_customer]": { name: "invoicesPerCustomer", displayName: "Invoices / Customer" },
    "[amount_per_customer]": { name: "amountPerCustomer", displayName: "Amount / Customer", format: "#,0.00" },
    "[distinct_customers]": { name: "distinctCustomers", displayName: "Customers" },
};

export type EconomicsFilters = DashboardFilters;

export function economics(filters?: EconomicsFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);

    return { connection, query, columnMetadata };
}
