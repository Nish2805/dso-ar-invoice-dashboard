import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./invoice-source.dax?raw";

const connection = "diezfinance";

export type InvoiceSourceFilters = DashboardFilters;

/** Amount by invoice source system (Salesforce, DSO Manual, Migration, ...). */
export function invoiceSource(filters?: InvoiceSourceFilters) {
    const selfFilters: DashboardFilters = { ...filters };
    delete selfFilters.invoiceSource;

    const conditions = buildInvoiceFilterConditions(selfFilters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query };
}

export const RAW_NAME_COLUMN = "Dim - AR Invoice Source[Name]";
export const RAW_AMOUNT_COLUMN = "[Amount]";
