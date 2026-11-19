import { useCallback, useEffect, useState } from "react";
import {
    type DashboardFilters,
    filtersFromSearchParams,
    filtersToSearchParams,
    isEmptyFilters,
} from "@/lib/filters";

const STORAGE_KEY = "ar-dashboard:last-filters";

function readInitialFilters(): DashboardFilters {
    const fromUrl = filtersFromSearchParams(new URLSearchParams(window.location.search));
    if (!isEmptyFilters(fromUrl)) return fromUrl;

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) return JSON.parse(stored) as DashboardFilters;
    } catch {
        // ignore malformed/unavailable storage — fall through to empty filters
    }
    return {};
}

/**
 * Cross-filter state shared by every dashboard section, kept in sync with
 * the URL's query string (so a filtered view is a shareable/bookmarkable
 * link — "Q3 DSO entity, credit memos only") and mirrored to localStorage
 * (so reopening the app restores your last view, even without the link).
 */
export function useFilterState() {
    const [filters, setFiltersState] = useState<DashboardFilters>(readInitialFilters);

    useEffect(() => {
        const params = filtersToSearchParams(filters);
        const next = params.toString();
        const url = next ? `${window.location.pathname}?${next}` : window.location.pathname;
        window.history.replaceState(null, "", url);

        try {
            if (isEmptyFilters(filters)) {
                localStorage.removeItem(STORAGE_KEY);
            } else {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
            }
        } catch {
            // ignore storage write failures (private mode, quota, etc.)
        }
    }, [filters]);

    const setFilters = useCallback(
        (next: DashboardFilters | ((prev: DashboardFilters) => DashboardFilters)) =>
            setFiltersState(next),
        [],
    );

    const setFilter = useCallback(
        <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => {
            setFiltersState((prev) => {
                const next = { ...prev };
                if (value === undefined) delete next[key];
                else next[key] = value;
                return next;
            });
        },
        [],
    );

    /** Toggles a filter value — used by chart-click cross-filtering (click again to clear). */
    const toggleFilter = useCallback(
        <K extends keyof DashboardFilters>(key: K, value: NonNullable<DashboardFilters[K]>) => {
            setFiltersState((prev) => {
                const next = { ...prev };
                if (next[key] === value) delete next[key];
                else next[key] = value;
                return next;
            });
        },
        [],
    );

    const clearFilters = useCallback(() => setFiltersState({}), []);

    return { filters, setFilters, setFilter, toggleFilter, clearFilters };
}
