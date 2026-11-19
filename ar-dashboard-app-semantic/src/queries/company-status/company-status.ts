import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./company-status.dax?raw";

const connection = "diezfinance";

export type CompanyStatusFilters = DashboardFilters;

/** Amount by customer account status (Active/Inactive, per Dim - Customer[Status]). */
export function companyStatus(filters?: CompanyStatusFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query };
}

export const RAW_NAME_COLUMN = "Dim - Customer[Status]";
export const RAW_AMOUNT_COLUMN = "[Amount]";
