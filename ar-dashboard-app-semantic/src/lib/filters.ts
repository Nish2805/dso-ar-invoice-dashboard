/** Shared cross-filter shape — every query factory (kpis, and future pieces) takes this same shape. */
export interface DashboardFilters {
    entity?: string;
    invoiceType?: string;
    trxClass?: string;
    year?: number;
    month?: number;
    /** Inclusive month-range brush (1-12), set by dragging across the Monthly Trend chart. Pairs with `monthTo`. */
    monthFrom?: number;
    monthTo?: number;
    customerId?: string;
    invoiceSource?: string;
}

const KEYS: (keyof DashboardFilters)[] = [
    "entity",
    "invoiceType",
    "trxClass",
    "year",
    "month",
    "monthFrom",
    "monthTo",
    "customerId",
    "invoiceSource",
];

const NUMERIC_KEYS = new Set<keyof DashboardFilters>(["year", "month", "monthFrom", "monthTo"]);

export function filtersToSearchParams(filters: DashboardFilters): URLSearchParams {
    const params = new URLSearchParams();
    for (const key of KEYS) {
        const value = filters[key];
        if (value !== undefined && value !== "") {
            params.set(key, String(value));
        }
    }
    return params;
}

export function filtersFromSearchParams(params: URLSearchParams): DashboardFilters {
    const filters: DashboardFilters = {};
    for (const key of KEYS) {
        const raw = params.get(key);
        if (raw === null || raw === "") continue;
        if (NUMERIC_KEYS.has(key)) {
            const n = Number(raw);
            if (Number.isInteger(n)) (filters as Record<string, unknown>)[key] = n;
        } else {
            (filters as Record<string, unknown>)[key] = raw;
        }
    }
    return filters;
}

export function isEmptyFilters(filters: DashboardFilters): boolean {
    return KEYS.every((key) => filters[key] === undefined);
}

export function filterCount(filters: DashboardFilters): number {
    return KEYS.filter((key) => filters[key] !== undefined).length;
}

export const MONTH_SHORT_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Human-readable chip label for one active filter, used by the filter bar / palette. */
export function describeFilter(key: keyof DashboardFilters, value: string | number): string {
    const labels: Record<keyof DashboardFilters, string> = {
        entity: "Entity",
        invoiceType: "Invoice Type",
        trxClass: "Trx Class",
        year: "Year",
        month: "Month",
        monthFrom: "From",
        monthTo: "To",
        customerId: "Customer",
        invoiceSource: "Source",
    };
    if ((key === "month" || key === "monthFrom" || key === "monthTo") && typeof value === "number") {
        return `${labels[key]}: ${MONTH_SHORT_NAMES[value - 1] ?? value}`;
    }
    return `${labels[key]}: ${value}`;
}
