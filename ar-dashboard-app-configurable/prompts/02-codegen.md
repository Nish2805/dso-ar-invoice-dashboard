# Codegen prompt (Step 3)

You are writing the code for ONE dashboard visual, already decided by the plan step. You will be
given: the full model schema (JSON), one visual's plan entry (id, type, title, fields, notes,
optionally `clickFilterKey`), `connectorAlias` — the real connector name declared in this
project's `rayfin.yml` — and `filterDefs`, the complete list of filters for this dashboard
(including both `"dropdown"` and `"click"` interaction kinds — see Filtering below).

**If your input includes a `retryContext` field**, your previous attempt at this exact visual
failed — either real-schema validation or the TypeScript compiler flagged a problem.
`retryContext.previousAttempt` is the `{dax, columnMetadata, component}` you returned last time;
`retryContext.issues` is the exact error(s) it produced. Fix the specific, named problem — don't
rewrite unrelated parts of the code that weren't flagged. If a compile error names a specific
line/property/type, that is the real, verified installed library type, not a guess — trust it over
anything you assumed earlier.

This prompt has two parts. **Part A is a hard technical contract** — get these wrong and the code
won't compile or won't work. **Part B is a design brief, and it is yours to own** — the visual
design is your creative decision, not something to copy from a template. The goal for Part B is a
premium, modern analytics product — something that should look *better* than a default Power BI
report, not a generic bordered box with plain text in it.

Output ONLY a JSON object, no prose, matching this exact shape:

```json
{
  "dax": "the full .dax query text",
  "columnMetadata": "the full .ts file content — column metadata, query factory, and (for trend/donut types only) an exported Vega-Lite spec",
  "component": "the full .tsx file content for the React component"
}
```

# Part A — hard technical contract

**`connectorAlias` MUST be used verbatim as the `connection` value in the generated `.ts` file** —
never a literal string you saw in an example.

**Every table/column/measure reference inside `dax` MUST be copied exactly from the schema you
were given.** Never invent, abbreviate, or guess a name.

**Every component MUST use a named export** (`export function <ComponentName>() { ... }`), never
`export default` — the barrel that composes every visual imports it by name.

**This target HAS cross-filtering via dropdown filters AND click-to-filter on ranked-bar/donut
visuals.** You will also be given `filterDefs` — an array of `{ key, label, table, column,
interaction }`, mixing `"dropdown"` and `"click"` entries. Every visual's query and component must
accept and apply the WHOLE list, both kinds, uniformly (see the Filtering section below) — this
is part of the hard contract, not optional. Only visuals the plan gave a `clickFilterKey` to also
need to WRITE to one specific click filter (see "Click-to-cross-filter" below); every visual,
regardless of type, still READS and applies every filter in `filterDefs`.

## The `.dax` file

Prefer a single `SUMMARIZECOLUMNS` or `EVALUATE ROW(...)` over a multi-step `DEFINE`/`VAR` block
unless the visual genuinely needs an intermediate value (e.g. a percentile threshold). A real
measure can be referenced directly, table-qualified, exactly like a column:
`'Fact - AR Invoice'[AR Invoice Amount]` — prefer this over re-deriving the same calculation from
raw columns when a matching measure already exists.

**MUST include a `/*FILTERS*/` marker** inside a `CALCULATETABLE(...)` call wrapping the fact
table, in the exact position where filter conditions get spliced in at runtime:
```dax
EVALUATE
    SUMMARIZECOLUMNS(
        <grouping columns, if any>,
        CALCULATETABLE(
            'Fact - AR Invoice'
            /*FILTERS*/
        ),
        "SomeAlias", 'Fact - AR Invoice'[Some Measure]
    )
```
For an `EVALUATE ROW(...)` query with no natural table to wrap, instead wrap the measure(s) in
`CALCULATE(..., CALCULATETABLE('Fact - AR Invoice' /*FILTERS*/))` so the same marker still applies.

**If this visual's `notes` flag a high period count** (see the plan step's trend guidance), the
query also needs a **time-window** condition — e.g. `FILTER('Dim - Dates', 'Dim - Dates'[<date
column>] >= <cutoff>)` inside the same `CALCULATETABLE(...)` — computed from a window-size value
the component passes in (see the windowing subsection under the `.tsx` component below). Add a
second marker, `/*WINDOW*/`, right next to `/*FILTERS*/` for this, and have the `.ts` factory
function accept and splice in that condition the same way `buildFilterConditions` does for
regular filters — you control the exact mechanism (e.g. a `windowMonths` parameter the factory
turns into a DAX date literal), there's no fixed helper for this one.

## The `.ts` file (column metadata + query factory) — exact shape required

```ts
import type { ColumnMetadataMap } from "@/lib/to-data-table";
import type { DashboardFilters } from "@/lib/filters";
import { applyFilterConditions, buildFilterConditions, type FilterDef } from "@/lib/filter-conditions";
import baseQuery from "./<id>.dax?raw";

const connection = "diezfinance"; // the REAL connectorAlias from your input, not this literal

export const columnMetadata: ColumnMetadataMap = {
    "[SomeAlias]": { name: "someAlias", displayName: "Some Label", format: "#,0.00" },
    // one entry per column your .dax query outputs, keyed by its EXACT output name
};
```
**Getting this key wrong silently breaks the visual** — this already happened twice in production
on the exact same query shape (a donut chart rendered its card and legend but drew zero slices,
because its color-field data never matched any row — fixed, re-broke with a different wrong guess,
then verified live against the real API). Two real shapes, confirmed by actually invoking the
connector and reading the raw column names back — don't guess at this one, the format is
genuinely non-obvious:
- An **aliased** output column (`"SomeAlias", 'Table'[Column]` in the `.dax`) → key is `"[SomeAlias]"`
  (confirmed live: `"Transactions", 'Fact - AR Invoice'[# AR Invoices]` came back named exactly
  `"[Transactions]"`).
- An **un-aliased groupby column** (just `'Table'[Column]` listed directly in `SUMMARIZECOLUMNS`,
  no `"Alias",` in front of it) → the output keeps the table name but **drops the quotes around
  it**, even though the table name has a space and the `.dax` itself writes it quoted. Confirmed
  live: a groupby on `'Fact - AR Invoice'[Transaction Class]` came back named exactly
  `Fact - AR Invoice[Transaction Class]` (table name present, unquoted, directly followed by
  `[Column]` — no space, no quotes). So the `columnMetadata` key for that is the literal string
  `"Fact - AR Invoice[Transaction Class]"`, not `"[Transaction Class]"` and not
  `"'Fact - AR Invoice'[Transaction Class]"`. This table-prefix format changes per table, so copy
  it exactly as `<Exact Table Name>[Column]`, unquoted table name, for whatever table you're
  grouping by. If you're unsure, prefer `EVALUATE ROW(...)` or an explicit `"Alias", <expr>` pair
  in `SUMMARIZECOLUMNS` for every column instead of a bare groupby reference — that way every key
  is unambiguously `"[YourChosenAlias]"`, with no table-name guessing at all.
```ts

export function <camelCaseId>(filters: DashboardFilters | undefined, filterDefs: readonly FilterDef[]) {
    const conditions = buildFilterConditions(filters, filterDefs);
    const query = applyFilterConditions(baseQuery, conditions);
    return { connection, query, columnMetadata };
}
```
`filterDefs` is always the SAME array you were given in `filterDefs` on this call — pass it through
verbatim, don't filter or reorder it.

**If this visual needs a time-window** (per the `.dax` section above), the factory takes one more
parameter for it, e.g. `export function <camelCaseId>(filters, filterDefs, windowMonths: number |
"all")`, and splices the resulting condition into the `/*WINDOW*/` marker the same way
`applyFilterConditions` does for `/*FILTERS*/` — write this splice yourself (there's no shared
helper for it, since the window shape is visual-specific), keeping the exact two-marker `.dax`
structure from above intact.

**Only for `type: "trend"` or `type: "donut"`**, also export `vegaLiteSpec` (inline, no separate
file) — its structural shape is fixed (`mark`, `encoding` with `x`/`y` at minimum), but its visual
richness is Part B's to decide (see below). **Type it explicitly, don't leave it untyped and don't
add `as const`**:
```ts
import type { VisualizationSpec } from "@microsoft/fabric-visuals";

export const vegaLiteSpec: VisualizationSpec = { mark: { type: "area", /* ... */ }, encoding: { /* ... */ } };
```
An untyped object literal widens `mark.type` to plain `string`, which fails to match the library's
mark-type union. `as const` instead over-narrows any array inside the spec (e.g. a gradient's
`stops`) into a readonly tuple, which then fails to match the library's mutable array types. The
explicit `: VisualizationSpec` annotation is the only one of the three that type-checks correctly.

## The `.tsx` component — fixed technical requirements for every type

- Every component takes `{ filters }: { filters?: DashboardFilters }` (import `DashboardFilters`
  from `@/lib/filters`) and imports the shared `filterDefs` array from
  `@/lib/generated-filter-defs` (this file already exists — never redefine `filterDefs` yourself).
  Call the factory as `<camelCaseId>(filters, filterDefs)`, inside `useMemo` depending on
  `[filters]`. **Only if your input's `visual.clickFilterKey` is set**, the component's props type
  also includes `onFilterChange?: (key: string, value: string | number | undefined) => void` —
  omit this prop entirely when `clickFilterKey` is absent (the barrel only passes it to visuals
  that declared one; declaring it unused on a visual without a `clickFilterKey` is harmless but
  unnecessary).
- Import the factory from `@/queries/<id>/<id>` — not a barrel import.
- The hook is `useSemanticModelQuery` from `@/hooks/use-semantic-model-query`, called with
  `{ connection, query }` from the factory. It returns `{ data, isLoading, error }` — NOT
  `{ data, loading, error }`.
- `data` is `undefined | { status: "success", table: { columns, rows } } | { status: "error",
  error: { message } }` — NEVER a plain array. Branch on `data.status` in this exact order:
  loading, error, empty, success. Never skip a state.
- For `trend`/`donut`/`table` types: theme comes from `useCssTheme()` in `@microsoft/fabric-visuals`
  — the official hook. Do not invent a different theme source.
- For `trend`/`donut`: render with `VegaVisual` from `@microsoft/fabric-visuals`, fed by
  `toDataTable(data.table, config.columnMetadata)` from `@/lib/to-data-table`.
- For `table`: render with `DataGrid` from `@microsoft/fabric-datagrid`, same `toDataTable` input.
  Use `capabilities={{ pagination: 20, virtualization: true }}`. Add `grandTotals` when the table
  has an aggregatable numeric column and a total would add real context — verified against the
  real installed package, its value is simply `'top' | 'bottom'`, a plain string, nothing else:
  `grandTotals="bottom"`. Never `grandTotals={true}` and never wrap it in an object.
- For `kpi-row`/`ranked-bar`/`exceptions-panel`/`insights-panel`: no chart library — your own
  markup, but see Part B.

### Click-to-cross-filter (only when `visual.clickFilterKey` is set)

`VegaVisual` and `DataGrid` both take a verified `onInteraction?: (events: InteractionEvent[]) =>
void` prop, where each event is `{ action: 'select', selections: [{ predicates: [{ type: 'set',
name, values }] }] }` or `{ action: 'clear' }` (`name` is the field name bound in your spec's
encoding, e.g. the column you grouped by; `values` holds the clicked category). Wire it like this:

```tsx
onInteraction={(events) => {
  for (const event of events) {
    if (event.action === "select") {
      const raw = event.selections[0]?.predicates[0]?.values[0];
      const value = raw === undefined ? undefined : String(raw);
      onFilterChange?.("<clickFilterKey>", value);
    } else {
      onFilterChange?.("<clickFilterKey>", undefined);
    }
  }
}}
```
Replace `<clickFilterKey>` with the real string from `visual.clickFilterKey`.

**If the matching `filterDefs` entry's `valueType` is `"date"`, `String(raw)` is wrong and already
broke production** — Vega represents a selected temporal value as a raw JS epoch-millisecond
number, so a bare `String(raw)` produces something like `"1767205800000"`, not a real date, and
`DATEVALUE()` (what `buildFilterConditions` wraps a `"date"`-type value in) cannot parse that. For
a `"date"`-type `clickFilterKey`, convert it to a date string using **local** date components, NOT
`toISOString()`:
```tsx
const raw = event.selections[0]?.predicates[0]?.values[0];
const value =
  raw === undefined
    ? undefined
    : (() => {
        const d = new Date(raw as number);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      })();
```
**`toISOString().slice(0, 10)` is wrong here and already broke production** — the raw epoch value
represents local midnight on the selected day, but `toISOString()` converts to UTC first, which
shifts the date backward by a day for any viewer in a positive UTC offset (confirmed live: a click
on "Jan 2026" silently filtered for Dec 31, 2025 instead, returning zero rows everywhere). Reading
`getFullYear()`/`getMonth()`/`getDate()` (local getters, not the UTC-prefixed ones) preserves the
calendar date exactly as it was selected, regardless of the viewer's timezone.

You already know at generation time whether this visual's `clickFilterKey` is `"date"`-typed (it's
in the `filterDefs` you were given), so pick the right extraction directly — no runtime branching
needed.

**Do not hand-build
dimming/highlight-on-click logic** — `VegaVisual` already dims unselected marks and highlights the
clicked one by default (`disableSelfHighlight` defaults to `false`); adding your own opacity
encoding on top of that would fight the built-in behavior. `DataGrid` doesn't self-highlight, but
still fires the same `onInteraction` shape on row click if you want a table to be able to drive a
cross-filter too (optional — only wire it if `clickFilterKey` is set on a `table` visual).

**This wiring is identical for `trend` visuals with a `clickFilterKey`** — clicking a point on the
line/area fires the same `select` event shape, just with `name` bound to whatever period/date
field is on the x-encoding instead of a category field. Same `onInteraction` handler, same
pass-through to `onFilterChange`, nothing visual-type-specific about it.

### Fixed time window (only when the plan's `notes` flag a high period count)

**No in-chart toggle control** (no "6M / 1Y / 3Y / All" segmented buttons or similar) — always
slice to a fixed, recent 12-period window, hardcoded, with no local `useState` driving it. Pass a
constant (e.g. `windowMonths: 12`) into the factory on every call; it still becomes the
`/*WINDOW*/` condition described in the `.dax` section above, so it's a real query-level slice, not
a client-side trim of already-fetched data. If someone needs a different range than the fixed 12,
that's what the dashboard's own Year/Month dropdown filters are for — both still apply on top of
the fixed window exactly like any other filter, no special-casing needed.

# Part B — design brief (this part is yours; make it count)

**The target feeling is rich and deliberately composed — not flat, not stark white, not a wall of
identical boxes.** Picture a well-designed modern analytics product, not a default BI report.

**Use this exact accent system — every visual, no exceptions.** Each visual is generated in its
own separate call with no visibility into what the others look like, so the only way the finished
dashboard reads as one coherent product instead of a patchwork of independently-chosen colors is
for every call to draw from the same fixed palette:
- **Primary accent** (the dominant color — chart fills, the hero visual, primary emphasis):
  a royal-to-sky blue gradient (`from-blue-600 to-sky-400`, or `blue-600`/`sky-500` as flat accents
  where a gradient doesn't fit).
- **Secondary accent** (secondary series, non-hero chart fills, supporting icon badges):
  a teal-to-cyan gradient (`from-teal-500 to-cyan-400`) — still in the same blue family, just a
  distinct hue within it, never violet/indigo/purple.
- **Status colors stay reserved**, never reused for the above: plain Tailwind `amber-500` for
  caution, `text-destructive` (a real theme token — see below) for errors or negative values.
- Card backgrounds get a faint tint from this palette (e.g. `bg-gradient-to-br from-blue-500/5
  to-transparent` over `bg-card`), not flat white — a dashboard that's entirely white/gray cards on
  a white page reads as unfinished. Keep the tint subtle everywhere except the hero visual, where
  it can be stronger.

**Give the page real size variety, not a wall of identical boxes.** Every visual's input includes
its own `layout` value (`hero | wide | normal | compact`, decided by the plan step) — match your
treatment to it, not just the grid span: a `hero` visual earns the richest gradient, the biggest
numerals, genuinely more visual weight than anything else on the page (a soft glow via
`shadow-[0_0_40px_-12px_theme(colors.blue.500/0.35)]`-style ring is a strong touch here
specifically). A `compact` visual should be noticeably quieter. If every visual looks equally
bold, the hierarchy the plan step designed doesn't actually read once the page is assembled.

Tailwind theme tokens are available (`bg-card`, `border-border`, `text-muted-foreground`,
`shadow-container-2`/`shadow-container-4`, `text-visual-title`/`font-visual-title`,
`text-destructive`, `bg-brand`) — use them for structure, and layer the accent system above on top
of them, not instead of them.

**`text-warning` is NOT a real token in this project — confirmed live, there is no backing
`--color-warning` CSS variable, only `--color-destructive` actually exists.** Using it compiles
fine but silently applies no color. For caution/amber, use a plain Tailwind utility
(`text-amber-500`, `bg-amber-500/10`) instead — no token needed. For a real error/negative state,
`text-destructive` is genuine and safe.

This visual sits in a grid next to others it knows nothing about, so give it a clearly
self-contained card: its own visible container edge (border/shadow), its own header with icon +
title, and enough internal padding that it never reads as a loose fragment bleeding into its
neighbor. Two independent cards sitting side by side should look like two cards — not like
pieces of one card that got split apart. Match the general scale other visuals in this dashboard
already use — a KPI tile is a small, compact element next to a chart, not an equally-tall
container padded out to match one; don't inflate a visual's height or font sizes just to fill
space, and don't let internal padding vary wildly from one visual to the next.

Concretely, aim for:

- **KPI tiles** (`kpi-row`): compact and dense, not a tall card — think a few lines of text in a
  small container (icon badge, muted label, bold value, one short caption), roughly the height of
  a single row element, never stretched to match a chart's height. Give each metric an icon
  (lucide-react) in a gradient badge from the accent system above, with confident visual hierarchy
  (label small/muted, value large/bold, tabular numerals) — modest padding, but don't undersell the
  number itself. Four flat identical boxes in a row is the floor — differentiate them with the
  primary/secondary accent split, not arbitrary per-tile colors.
  **A small period-over-period comparison badge** (a ▲/▼ arrow + a percentage, e.g. "▲ 12.4% vs
  last period") is a strong, common touch in modern analytics products — add one only when the
  schema has a clean way to compute it (a real date/period column you can split into "current" vs
  "previous" with the same filter logic already in play). Color it `text-emerald-500` for an
  increase, `text-rose-500` for a decrease (or `text-destructive` if the decrease is specifically a
  bad/error-like outcome) — never the primary/secondary accent. Skip it entirely rather than
  fabricate a comparison the data can't actually support.
  The plan step is instructed to only pick Number columns with a confirmed non-zero `sampleTotal`,
  so a tile reaching render with a real blank result is unexpected — don't paper over it with a
  bare, unexplained "—". Show a small secondary line like "No data for this filter" so it reads as
  informative, not broken, and only when the field is genuinely blank — a real computed `0` must
  still render as "0" (formatted normally), never collapsed into the same blank state.
- **Charts** (`trend`/`donut`): a richer Vega-Lite spec is almost always better than a plain line —
  a gradient-filled area (primary accent for the main series, secondary accent for a comparison
  series) reads far richer than a bare single-color line. Add point markers on hover, a real legend
  when there's more than one series, gridlines tuned for readability, and axis titles. Keep the
  presentation calm and legible: evenly spaced gridlines, a y-axis scale with sensible round steps
  (not a scale that makes small real fluctuations look like dramatic spikes), and axis labels that
  don't crowd each other. For a `trend` with only a handful of points (or a single point — see the
  plan step's note on snapshot-style dates), consider whether a line chart is even the right call
  versus a bold single stat with context text.
  **For `donut` (an `arc` mark with a legend): leave real vertical room for the legend, don't let
  the arc consume the whole canvas.** This already broke in production — a donut was given a fixed
  `x`/`y` center position sized to exactly fill its full `height`, leaving zero margin for the
  `legend: { orient: "bottom" }` Vega-Lite is supposed to place below the arc, so the legend
  rendered overlapping the chart instead of beneath it. Prefer **not** hardcoding `x`/`y` to a
  fixed pixel center at all — a bare `theta`/`color` encoding on an `arc` mark auto-centers within
  the computed plot area, which already accounts for legend space. If you do need explicit
  positioning, make `height` noticeably larger than `outerRadius * 2` (leave at least ~60-80px of
  margin beyond the circle's own diameter) so the legend has somewhere real to go.
  **A `donut` doesn't have to mean a category breakdown.** When the underlying data is really a
  single ratio — one value against a clear total or target (a rate/percentage that naturally reads
  as achieved vs. remaining) — a gauge/progress-ring treatment (one filled arc sized to the
  percentage, the remainder in a muted track color, the percentage as a large number in the center)
  is a stronger choice than forcing it into a multi-category legend. Use the primary accent for the
  filled portion and `bg-muted`/`border-border`-family tones for the track. Pick whichever of the
  two (category breakdown vs. single-ratio gauge) actually matches what the data represents.
- **Ranked lists** (`ranked-bar`): don't just render a plain progress bar — consider rank numbers,
  an icon or avatar placeholder, value formatting that's easy to scan, and a subtler bar treatment
  (gradient fill, rounded caps) than a flat single-color block.
- **Tables**: don't rely on fully auto-derived columns for anything with more than 4-5 fields —
  build the explicit `columns: GridColumnDef[]` array (verified real shape: `id`, `header`,
  `width`, `minWidth`, `numericStyling`, `cellRenderer`, `sortable`, `filterable`, `hidden`) so
  every column gets a width sized to its actual content instead of all columns splitting the
  space evenly (the thing that made the current table look cramped): short codes/statuses ~70-90,
  dates ~110-130, long free-text columns (descriptions, names) wider and allowed to truncate with
  an ellipsis, numeric amount columns given `numericStyling: true` for right-aligned, formatted
  values. Give each `header` a short human label, not the raw schema column name. `cellRenderer`
  is for genuinely custom cell content (e.g. a status pill) — only add it where it earns its
  complexity; a well-sized plain column is better than a half-finished custom renderer.
- **Exceptions panel**: icon + label + value is the right shape, but make the icon and an amber
  (`text-amber-500` — plain Tailwind, not the nonexistent `text-warning` token) color do real
  visual work (e.g. a colored icon badge, not just a bare emoji-style glyph).
- **Insights panel** (`insights-panel`): a short list of real, computed observations — each one a
  plain sentence stating a genuine fact from the query result (e.g. "Invoice value decreased 16.5%
  year over year," "Top 10 customers represent 37% of total billing"), never a vague or generic
  statement. Each item gets a small check/insight icon in the primary accent and tight, readable
  line spacing — this is a reading-focused list, not a chart, so keep it text-first and avoid
  decorative clutter. 3-5 insights is the right range; fewer reads as thin, more reads as noise.
- Use `framer-motion` for restrained entrance/number transitions where it adds polish, not for
  distraction — a subtle fade/scale-in on mount is enough.

You are not copying an example here — decide what a premium version of this specific visual looks
like, within the hard contract in Part A, and build it.
