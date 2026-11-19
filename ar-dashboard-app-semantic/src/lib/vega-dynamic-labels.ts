import type { VisualizationSpec } from "@microsoft/fabric-visuals";

/**
 * The trend charts' Vega-Lite specs encode the series as fixed "Current Year"/
 * "Prior Year" strings — that's what the color/strokeDash scales key off, and
 * it has to stay fixed since a static JSON spec can't read the live filtered
 * year. This swaps only the *displayed* legend and tooltip text for the real
 * year numbers (e.g. "2026"/"2025"), leaving the underlying field values, and
 * therefore the scale domains, untouched.
 */
export function withYearLabels<T extends VisualizationSpec>(
    spec: T,
    currentYear: number | undefined,
    previousYear: number | undefined,
): T {
    if (currentYear === undefined || previousYear === undefined) return spec;

    const clone = JSON.parse(JSON.stringify(spec)) as Record<string, unknown>;
    const labelExpr = `datum.label === 'Current Year' ? '${currentYear}' : datum.label === 'Prior Year' ? '${previousYear}' : datum.label`;

    const encoding = clone.encoding as Record<string, unknown> | undefined;
    const colorEncoding = encoding?.color as Record<string, unknown> | undefined;
    if (colorEncoding) {
        const legend = (colorEncoding.legend as Record<string, unknown> | null) ?? {};
        colorEncoding.legend = { ...legend, labelExpr };
    }

    const seriesExpr = `datum.series === 'Current Year' ? '${currentYear}' : '${previousYear}'`;
    const transform = (clone.transform as Array<Record<string, unknown>> | undefined) ?? [];
    clone.transform = [...transform, { calculate: seriesExpr, as: "seriesYear" }];

    const tooltip = encoding?.tooltip as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(tooltip)) {
        encoding!.tooltip = tooltip.map((entry) => (entry.field === "series" ? { field: "seriesYear", title: "Year" } : entry));
    }

    return clone as T;
}
