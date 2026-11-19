import type { VisualizationSpec } from "@microsoft/fabric-visuals";

const DARK_PRIMARY = "#00c7b8"; // matches --color-brand (same in both themes — already vivid enough for dark backgrounds)
const DARK_SECONDARY = "#8ba39d"; // matches --color-muted-foreground in .dark
const DARK_CARD_BG = "#112220"; // matches --color-card in .dark

/**
 * The chart Vega-Lite specs (trend, trend-volume, concentration) hardcode
 * light-theme colors — a static JSON spec can't read CSS custom properties.
 * On a dark card, the light-mode series colors and the donut's white slice
 * stroke read as low-contrast or jarring. This swaps in dark-theme
 * equivalents (matching the `.dark` tokens in global.css) right before the
 * spec reaches `VegaVisual`, only when needed.
 */
export function withThemeColors<T extends VisualizationSpec>(spec: T, isDark: boolean): T {
    if (!isDark) return spec;

    const clone = JSON.parse(JSON.stringify(spec)) as Record<string, unknown>;

    const patchColorEncoding = (node: Record<string, unknown> | undefined) => {
        const colorEncoding = node?.color as Record<string, unknown> | undefined;
        if (colorEncoding?.value) colorEncoding.value = DARK_PRIMARY;
        const scale = colorEncoding?.scale as Record<string, unknown> | undefined;
        if (Array.isArray(scale?.range) && scale.range.length === 2) {
            scale.range = [DARK_PRIMARY, DARK_SECONDARY];
        }
    };

    patchColorEncoding(clone.encoding as Record<string, unknown> | undefined);

    const layer = clone.layer as Array<Record<string, unknown>> | undefined;
    for (const layerItem of layer ?? []) {
        patchColorEncoding(layerItem.encoding as Record<string, unknown> | undefined);
        const mark = layerItem.mark as Record<string, unknown> | undefined;
        if (mark?.stroke === "#ffffff") mark.stroke = DARK_CARD_BG;
    }

    const mark = clone.mark as Record<string, unknown> | undefined;
    if (mark?.stroke === "#ffffff") mark.stroke = DARK_CARD_BG;

    return clone as T;
}
