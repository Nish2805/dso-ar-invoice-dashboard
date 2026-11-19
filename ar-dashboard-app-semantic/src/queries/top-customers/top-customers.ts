import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./top-customers.dax?raw";

const connection = "diezfinance";

export type TopCustomersFilters = DashboardFilters;

/** Top 10 customers by amount. Clicking a bar cross-filters the dashboard to that customer. */
export function topCustomers(filters?: TopCustomersFilters) {
    const selfFilters: DashboardFilters = { ...filters };
    delete selfFilters.customerId;

    const conditions = buildInvoiceFilterConditions(selfFilters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query };
}

export const RAW_ID_COLUMN = "Dim - Customer[Customer Account ID]";
export const RAW_NAME_COLUMN = "Dim - Customer[PartyName]";
export const RAW_AMOUNT_COLUMN = "[Amount]";
