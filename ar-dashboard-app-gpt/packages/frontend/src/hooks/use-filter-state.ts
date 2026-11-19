// Generic cross-filter state, kept in sync with the URL (shareable link) and localStorage
// (reopening the app restores the last view) — domain-agnostic, works for any filter key set.
import { useCallback, useEffect, useState } from "react";
import type { DashboardFilters } from "@/lib/filters";

const STORAGE_KEY = "generated-dashboard:last-filters";

function readInitialFilters(keys: readonly string[]): DashboardFilters {
    const params = new URLSearchParams(window.location.search);
    const fromUrl: DashboardFilters = {};
    for (const key of keys) {
        const value = params.get(key);
        if (value) fromUrl[key] = value;
    }
    if (Object.keys(fromUrl).length > 0) return fromUrl;

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) return JSON.parse(stored) as DashboardFilters;
    } catch {
        // ignore malformed/unavailable storage
    }
    return {};
}

export function useFilterState(keys: readonly string[]) {
    const [filters, setFiltersState] = useState<DashboardFilters>(() => readInitialFilters(keys));

    useEffect(() => {
        const params = new URLSearchParams();
        for (const key of keys) {
            const value = filters[key];
            if (value !== undefined && value !== "") params.set(key, String(value));
        }
        const next = params.toString();
        const url = next ? `${window.location.pathname}?${next}` : window.location.pathname;
        window.history.replaceState(null, "", url);

        try {
            if (Object.keys(filters).length === 0) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
        } catch {
            // ignore storage write failures
        }
    }, [filters, keys]);

    const setFilter = useCallback((key: string, value: string | number | undefined) => {
        setFiltersState((prev) => {
            const next = { ...prev };
            if (value === undefined || value === "") delete next[key];
            else next[key] = value;
            return next;
        });
    }, []);

    const clearFilters = useCallback(() => setFiltersState({}), []);

    return { filters, setFilter, clearFilters };
}
