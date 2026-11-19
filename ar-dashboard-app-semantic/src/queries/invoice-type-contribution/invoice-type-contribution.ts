import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./invoice-type-contribution.dax?raw";

const connection = "diezfinance";

export type InvoiceTypeContributionFilters = DashboardFilters;

/** Top 15 invoice types by amount. Validated via run-dax-query — raw names come back table-qualified. */
export function invoiceTypeContribution(filters?: InvoiceTypeContributionFilters) {
    const selfFilters: DashboardFilters = { ...filters };
    delete selfFilters.invoiceType;

    const conditions = buildInvoiceFilterConditions(selfFilters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query };
}

export const RAW_NAME_COLUMN = "Dim - Record Type[Name]";
export const RAW_AMOUNT_COLUMN = "[Amount]";
