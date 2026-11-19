import type { DashboardFilters } from "@/lib/filters";
import { describeFilter } from "@/lib/filters";

interface ActiveFiltersProps {
    filters: DashboardFilters;
    onRemove: (key: keyof DashboardFilters) => void;
    onClear: () => void;
}

/**
 * `entity`/`invoiceType`/`trxClass`/`year`/`month` already show their
 * selection directly on their own dropdown in `FilterBar`, so a chip for
 * them here is pure duplication. Only keys with no dropdown of their own —
 * the trend chart's month-range brush and chart-click cross-filters
 * (customer, invoice source) — get a chip, since those have no other
 * visible indicator.
 */
const CHIP_KEYS = new Set<keyof DashboardFilters>(["monthFrom", "monthTo", "customerId", "invoiceSource"]);

/**
 * Chips for whichever active filters aren't already visible on a dropdown —
 * chart-click cross-filters and the trend chart's month-range brush. The
 * filter state itself lives in the URL, so this view is always what's shareable.
 */
export function ActiveFilters({ filters, onRemove, onClear }: ActiveFiltersProps) {
    const entries = Object.entries(filters).filter(
        ([k, v]) => v !== undefined && CHIP_KEYS.has(k as keyof DashboardFilters),
    ) as [keyof DashboardFilters, string | number][];
    if (entries.length === 0) return null;

    return (
        <div className="sticky top-4 z-30 mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-1">
            {entries.map(([key, value]) => (
                <button
                    key={key}
                    type="button"
                    onClick={() => onRemove(key)}
                    className="glass-card flex items-center gap-1.5 rounded-full px-3 py-1.5 text-200 text-foreground shadow-container-2 transition hover:border-destructive hover:text-destructive"
                >
                    {describeFilter(key, value)}
                    <span aria-hidden>×</span>
                </button>
            ))}
            {entries.length > 1 && (
                <button
                    type="button"
                    onClick={onClear}
                    className="text-200 font-medium text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
                >
                    Clear all
                </button>
            )}
        </div>
    );
}
