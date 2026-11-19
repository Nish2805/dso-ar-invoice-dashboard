import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildInvoiceFilterConditions } from "@/queries/shared/filter-conditions";
import baseQuery from "./recent-invoices.dax?raw";

const connection = "diezfinance";

export const RAW_ACCOUNT_NAME_COLUMN = "Dim - Customer[PartyName]";
export const RAW_TRX_NUMBER_COLUMN = "Fact - AR Invoice[Transaction Number]";
export const RAW_TRX_DATE_COLUMN = "Fact - AR Invoice[Transaction Date]";
export const RAW_AMOUNT_COLUMN = "[Amount]";

export type RecentInvoicesFilters = DashboardFilters;

/** Most recent 5 distinct invoices (grouped from lines, not raw invoice lines) for the preview panel. */
export function recentInvoices(filters?: RecentInvoicesFilters) {
    const conditions = buildInvoiceFilterConditions(filters);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query };
}
