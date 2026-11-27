import { useEffect } from "react";
import { executeSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceKpis } from "@/queries/invoice-kpis/invoice-kpis";
import type { FilterDef } from "@/lib/filter-conditions";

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
                const { connection, query } = invoiceKpis({ [def.key]: dummyValueFor(def.valueType) }, filterDefs);
                await executeSemanticModelQuery(connection, query).catch(() => {});
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);
    return null;
}
