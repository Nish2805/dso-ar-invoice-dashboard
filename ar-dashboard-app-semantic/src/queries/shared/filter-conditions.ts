import type { DashboardFilters } from "@/lib/filters";

function escapeDaxStringLiteral(value: string): string {
    return value.replace(/"/g, '""');
}

/**
 * Builds the CALCULATETABLE filter arguments shared by every query factory
 * against `'Fact - AR Invoice'`. Entity/invoice-type/source/year/month all
 * filter through their dimension-table relationship (`FILTER('Dim - X', ...)`)
 * rather than fact-side ID equality — cheaper over the large fact table, and
 * it lets dropdown filters key off the same human-readable name shown in the
 * UI instead of an opaque sequence ID (same lesson already applied inside
 * kpis.dax's YoY calculation for Dim - Dates).
 */
export function buildInvoiceFilterConditions(filters?: DashboardFilters): string[] {
    const conditions: string[] = [];

    if (filters?.entity) {
        conditions.push(
            `FILTER('Dim - Business Unit', 'Dim - Business Unit'[Business Name] = "${escapeDaxStringLiteral(filters.entity)}")`,
        );
    }
    if (filters?.invoiceType) {
        conditions.push(
            `FILTER('Dim - Record Type', 'Dim - Record Type'[Name] = "${escapeDaxStringLiteral(filters.invoiceType)}")`,
        );
    }
    if (filters?.trxClass) {
        conditions.push(`'Fact - AR Invoice'[Transaction Class] = "${escapeDaxStringLiteral(filters.trxClass)}"`);
    }
    if (filters?.year !== undefined && Number.isInteger(filters.year)) {
        conditions.push(`FILTER('Dim - Dates', 'Dim - Dates'[Year] = ${filters.year})`);
    }
    if (filters?.month !== undefined && Number.isInteger(filters.month)) {
        conditions.push(`FILTER('Dim - Dates', 'Dim - Dates'[Month] = ${filters.month})`);
    }
    if (filters?.monthFrom !== undefined && Number.isInteger(filters.monthFrom)) {
        conditions.push(`FILTER('Dim - Dates', 'Dim - Dates'[Month] >= ${filters.monthFrom})`);
    }
    if (filters?.monthTo !== undefined && Number.isInteger(filters.monthTo)) {
        conditions.push(`FILTER('Dim - Dates', 'Dim - Dates'[Month] <= ${filters.monthTo})`);
    }
    if (filters?.customerId) {
        conditions.push(`'Fact - AR Invoice'[Bill To Customer ID] = "${escapeDaxStringLiteral(filters.customerId)}"`);
    }
    if (filters?.invoiceSource) {
        conditions.push(
            `FILTER('Dim - AR Invoice Source', 'Dim - AR Invoice Source'[Name] = "${escapeDaxStringLiteral(filters.invoiceSource)}")`,
        );
    }

    return conditions;
}

/** Splices `conditions` into a `.dax` template's `/*FILTERS*\/` marker as extra CALCULATETABLE arguments. */
export function applyFilterConditions(baseQuery: string, conditions: string[]): string {
    const replacement = conditions.length > 0 ? `,\n            ${conditions.join(",\n            ")}` : "";
    return baseQuery.replace("/*FILTERS*/", replacement);
}
