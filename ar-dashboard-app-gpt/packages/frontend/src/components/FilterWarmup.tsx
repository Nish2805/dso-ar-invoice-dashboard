import { useEffect } from "react";
import { executeSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceKpis } from "@/queries/invoice-kpis/invoice-kpis";
import { invoiceAging } from "@/queries/invoice-aging/invoice-aging";
import type { FilterDef } from "@/lib/filter-conditions";

// Invoice Aging only relates to two filter dimensions (see invoice-aging.ts), so only warm
// those — a dummy Year/Month filter would just be ignored by that query, wasting a round trip.
const AGING_FILTER_KEYS = new Set(["business-unit", "customer-click"]);

function dummyValueFor(valueType: FilterDef["valueType"]): string | number {
    if (valueType === "number") return -1;
    if (valueType === "date") return "1900-01-01";
    return "__warmup__";
}

/**
 * Fires one throwaway, deliberately non-matching filtered query per real filter
 * dimension right after the dashboard mounts. The unfiltered queries every
 * visual already runs on load never exercise a dimension's relationship to the
 * fact table, so that cost was otherwise paid on the user's first real filter
 * click instead. Run sequentially, after the initial unfiltered load, so this
 * doesn't add to that load's own burst. Results are discarded; renders nothing.
 */
export function FilterWarmup() {
    useEffect(() => {
        let cancelled = false;
        (async () => {
            for (const def of filterDefs) {
                if (cancelled) return;
                const dummyFilters = { [def.key]: dummyValueFor(def.valueType) };
                const { connection, query } = invoiceKpis(dummyFilters, filterDefs);
                await executeSemanticModelQuery(connection, query).catch(() => {});
                if (AGING_FILTER_KEYS.has(def.key)) {
                    const aging = invoiceAging(dummyFilters, filterDefs);
                    await executeSemanticModelQuery(aging.connection, aging.query).catch(() => {});
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);
    return null;
}
