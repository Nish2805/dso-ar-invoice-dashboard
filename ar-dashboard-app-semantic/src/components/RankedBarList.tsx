//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

export interface RankedBarItem {
    id: string;
    label: string;
    value: number;
}

function formatAed(value: number): string {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toFixed(0);
}

interface RankedBarListProps {
    title: string;
    items: RankedBarItem[];
    activeId?: string;
    onSelect?: (id: string) => void;
    emptyLabel?: string;
}

/**
 * A plain horizontal bar list — label, proportional teal bar, value — used by
 * every "amount by dimension" card (Invoice Type, Top Customers, Invoice
 * Source, Company Status). Deliberately not a Vega-Lite chart: at these label
 * lengths a hand-built list reads more cleanly and lets each row double as a
 * click-to-filter target without fighting chart-library layout.
 */
export function RankedBarList({ title, items, activeId, onSelect, emptyLabel }: RankedBarListProps) {
    const max = Math.max(1, ...items.map((i) => i.value));
    const hasActive = activeId !== undefined;

    return (
        <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-container-2 sm:p-6">
            <h3 className="text-visual-title font-visual-title text-emphasis-foreground">{title}</h3>
            <div className="themed-scrollbar mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {items.length === 0 && (
                    <p className="py-6 text-center text-200 text-muted-foreground">{emptyLabel ?? "No data for this selection."}</p>
                )}
                {items.map((item) => {
                    const isActive = activeId === item.id;
                    const dimmed = hasActive && !isActive;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            disabled={!onSelect}
                            onClick={() => onSelect?.(item.id)}
                            className={`group block w-full text-left transition-opacity ${dimmed ? "opacity-40" : "opacity-100"} ${
                                onSelect ? "cursor-pointer" : "cursor-default"
                            }`}
                        >
                            <div className="flex items-baseline justify-between gap-2 text-200">
                                <span
                                    className={`truncate ${isActive ? "font-semibold text-brand" : "text-foreground"}`}
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                <span className="shrink-0 font-numeric tabular-nums text-muted-foreground">
                                    {formatAed(item.value)}
                                </span>
                            </div>
                            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className={`h-full rounded-full transition-all ${isActive ? "bg-brand" : "bg-brand/70 group-hover:bg-brand"}`}
                                    style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
                                />
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
