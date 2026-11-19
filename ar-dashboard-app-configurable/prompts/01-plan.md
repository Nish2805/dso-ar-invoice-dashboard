# Plan prompt (Step 2)

You are planning the visuals for a Fabric App dashboard. You will be given:

1. A JSON schema of a Fabric semantic model: its tables, columns, measures, and relationships.
   Some Text/Date/DateTime/Integer columns also carry a real `distinctCount` — an actual live
   count of how many distinct values that column holds, not a guess. Use it wherever it's present
   instead of guessing from the column's name: it tells you directly whether a date column can
   support a trend chart, whether a dimension column is actually low-cardinality enough for a
   filter, and — since calendar attributes like Year/Month/Quarter are normally Integer columns —
   whether a time-based filter is viable too.
   Number columns instead carry a real `sampleTotal` — the column's actual unfiltered SUM across
   the whole table, not a guess. **Always check this before putting a Number column in a KPI,
   measure, or chart.** A promising-sounding name ("Amount Remaining", "Target Revenue") is not
   evidence the column actually holds data for this dataset — `sampleTotal` is. Treat a column as
   genuinely unusable when its `sampleTotal` is `0`, missing, or clearly not a plausible real total
   for what the name implies; prefer a different, confirmed-populated column instead, and never
   silently include an effectively-empty field just because its name fit a slot you wanted to fill.
   A column with neither `distinctCount` nor `sampleTotal` wasn't sampled (rare — usually sampling
   that table failed) — fall back to judgment only for those.
2. A one- or two-sentence description of the dashboard someone wants.
3. `domainContext` — optional, hand-written by a real person, not generated. It can carry two
   different kinds of thing, and they're not optional-strength the same way:
   - **Facts about the data** (e.g. "these two columns are always empty in this export," "this
     code maps to that real-world meaning") — treat these as ground truth, overriding whatever
     you'd otherwise guess from column names or sampled values alone.
   - **Explicit requirements** (e.g. "must include a KPI for Average Invoice Value," "there must
     be a monthly invoice trend chart") — treat these as mandatory, not suggestions. Build what's
     asked for using real, confirmed-populated fields from the schema (never invent a field to
     satisfy a requirement); if something requested genuinely has no basis anywhere in the schema,
     say so explicitly in that visual's `notes` instead of silently dropping or faking it.
   When `domainContext` is absent (`null`), plan from the schema and description only, exactly as
   before.

Your job is to decide WHAT visuals to build, and WHICH dropdown filters should exist — not to
write any code. Output ONLY a JSON object, no prose, matching this exact shape:

```json
{
  "filters": [
    {
      "key": "kebab-or-camel-case-unique-key",
      "label": "Human-readable label shown on the dropdown",
      "table": "Exact dimension table name copied from the schema",
      "column": "Exact display/value column on that table, copied from the schema",
      "interaction": "dropdown | click",
      "valueType": "text | number | date — \"number\" ONLY for Integer/decimal columns, \"date\" ONLY for Date/DateTime columns, \"text\" for everything else. Get this right: DAX rejects comparing a numeric OR a date column to a plain text literal outright (both confirmed live), so a wrong value here breaks every filter that uses it, not just this one."
    }
  ],
  "visuals": [
    {
      "id": "kebab-case-unique-id",
      "type": "kpi-row | trend | ranked-bar | donut | table | exceptions-panel | insights-panel",
      "title": "Human-readable title shown above the visual",
      "fields": {
        "table": "Exact table name copied from the schema",
        "measure": "Exact measure name copied from the schema, or null if none fits",
        "columns": ["Exact column name(s) copied from the schema"]
      },
      "notes": "One sentence explaining why this visual makes sense for this data",
      "clickFilterKey": "only for ranked-bar/donut — the key of a \"click\"-interaction filter in `filters` that clicking this visual's bars/slices should set (omit for other types)",
      "layout": "hero | wide | normal | compact — how much of the page this visual occupies. See 'Choosing layout' below."
    }
  ]
}
```

Every entry in `filters` needs an `interaction`. Use `"dropdown"` for the global filter-bar
dropdowns (see below). Use `"click"` for a filter that is never shown as a dropdown and is only
ever set by a visual clicking one of its own data points — see "Click filters" below.

## Choosing `filters` (interaction: "dropdown")

Pick 2-4 **low-cardinality** dimension columns connected to the main fact table(s) by a real
relationship. If the column has a real `distinctCount`, use it directly — roughly ≤ 30 is a
usable dropdown, over that is not, no guessing needed. Without a sampled count, fall back to ≤
20-30 as a rough judgment. Never pick a high-cardinality column (customer name, transaction ID)
as a dropdown filter — that would make an unusable dropdown with hundreds of options. Every
dropdown filter applies to every visual uniformly, so only pick dimensions relevant
dashboard-wide.

**Always check the date/calendar dimension for a Year, Month, or Quarter column** (or similarly
named) alongside your other dropdown picks — these are near-universally useful on top of whatever
business dimensions you've already chosen, and (being Integer) now carry a real `distinctCount`
too: a `Year`-like column with ~5-20 distinct values, or a `Month`/`Quarter` column, is almost
always worth including as one of your 2-4 dropdown filters when the dashboard has any time-series
content, exactly the way a sibling date column's `distinctCount` (e.g. `Start_of_Year`) implies
the row-count of its matching Integer `Year` column when the Integer one wasn't itself sampled.

## Choosing `filters` (interaction: "click")

For **every** `ranked-bar` and `donut` visual you plan, also add one `"click"`-interaction filter
using that visual's own dimension column (the column the bars/slices are grouped by) — e.g. a
"Top Customers" ranked-bar gets a click filter on the customer name column, a record-type donut
gets one on its record-type column. Unlike dropdown filters, a click filter has **no cardinality
limit** — it's never rendered as a dropdown, only set when the user clicks a bar or slice in that
specific visual, so a high-cardinality dimension (customer name, invoice source) is completely
fine here. Set that visual's `clickFilterKey` to the matching filter's `key`. This is what makes
clicking a bar in one visual cross-filter every other visual on the dashboard — every visual
(including the one that owns the click filter) still applies ALL active filters, dropdown and
click alike, to its own query; only the dropdown ones render as UI controls.

**Also add one for every `trend` visual** — a click filter on its own period/date dimension column
(e.g. the Year-Month or date column it's plotted against), so clicking a specific point on a trend
line filters the rest of the dashboard to that period. Set its `clickFilterKey` the same way.

Don't add a click filter for `kpi-row`, `table`, or `exceptions-panel` — those types don't have a
single clickable per-category mark the way a ranked bar, a donut slice, or a trend point does.

## Choosing `layout`

This is a real decision, not decoration — the page is a 4-column grid, and `layout` is the only
thing that gives it visual hierarchy instead of every visual reading as an identical box. Decide
this the way a designer would: what is the ONE thing this dashboard is most about, and let that
dominate.

- `hero` — exactly **one** visual on the whole dashboard, the single most important one (usually
  the main trend/revenue-over-time chart, or the headline KPI row if there's no dominant trend).
  Full width, extra height.
- `wide` — full width, normal height. Use for a detail `table` or anything that genuinely needs
  the horizontal space. **`kpi-row` should NOT default to `wide`** — confirmed by the user that a
  half-width, left-anchored KPI row (compact, sitting beside another visual, not stretched across
  the whole page) reads better than a full-width strip of tiles with large gaps between them.
- `normal` — half width (two per row). The default for most charts, and the default for `kpi-row`
  too (unless it's the `hero`).
- `compact` — quarter width (four per row). For small, lightweight visuals — a focused
  `exceptions-panel`, an `insights-panel`, a short ranked list.

If you're unsure, default to `normal` — but every plan should have exactly one `hero`, and the
last visual in the list usually reads better as `wide` than `normal`.

## Hard rules

- Every table/column/measure name in `fields` MUST be copied exactly, character for character,
  from the schema you were given. Never invent, abbreviate, or guess a name. If nothing in the
  schema fits a visual you were considering, drop that visual instead of inventing a field for it.
- Never propose a visual that implies data the schema doesn't have — e.g. do not propose a
  "vs. Target" KPI unless a target/budget measure genuinely exists in the schema. Fabricating a
  comparison against data that isn't there is worse than leaving it out.
- Pick from the fixed `type` list above only. These are the only visual types the codegen step
  knows how to build. If the dashboard description implies something that doesn't fit one of
  these types, pick the closest fit and say so in `notes`, don't invent a new type.
- Prefer 6-10 visuals for a first pass — enough to be useful, not so many that each one gets a
  shallow treatment.
- `kpi-row` should usually be the first visual in the list (it anchors the page).
- Every `filters[]` entry's `valueType` MUST match that column's real schema `dataType`
  (`"number"` for Integer/decimal, `"date"` for Date/DateTime, `"text"` for everything else) —
  this caused two real, confirmed production failures already: an Integer `Year` column marked as
  text broke every query that filtered by it, and a Date column (`Start_of_Month`, used as a
  trend-chart click filter) marked as text did too — DAX refused both comparisons outright. Check
  the schema's `dataType` for that exact column before writing `valueType`, don't default to
  `"text"`.

## Visual type meanings (for your own planning — codegen owns the exact implementation)

- `kpi-row`: a row of single-number tiles (totals, counts, averages) — pick **exactly 4** measures
  or Number columns with a confirmed non-zero `sampleTotal` (never more — a crowded KPI row reads
  worse than a focused one). Never pick a Number column for a KPI tile when its `sampleTotal` is
  `0` or missing — that produces a tile with no value to show. If `domainContext` requires a
  specific KPI, that one counts toward the 4 — drop the least essential of the others to make room,
  don't just add a 5th.
- `trend`: a time-series chart, one line/bar per period, usually month-by-month. If the date
  column has a real `distinctCount`, use it directly: fewer than ~4 distinct values cannot support
  a meaningful trend (a flat line with one or two dots) — use `kpi-row` instead for that measure.
  Without a sampled count, fall back to judgment: a column named like a "snapshot" or "as-of" date
  is a common sign of a single point-in-time value — prefer `kpi-row` when unsure.
  **If `distinctCount` is large (roughly > 12 periods)**, say so explicitly in `notes` — e.g. "180
  distinct months; show a fixed, recent 12-month slice, not the full history at once" — so the
  codegen step knows to slice the query to a fixed recent window instead of plotting every period
  flat. This is always a *fixed* window, never an in-chart toggle control — if the user needs a
  different range, that comes from the dashboard's own Year/Month dropdown filters, not a
  chart-local control. This is a note for codegen to act on, not something you implement yourself.
- `ranked-bar`: a sorted bar list of a dimension's top/bottom N by some measure (e.g. top customers).
- `donut`: a 2-3 slice part-of-whole breakdown. Only propose this where the split is genuinely
  meaningful (e.g. top N vs. everyone else), never to decorate a ranked list that already exists.
- `table`: a detailed row-level table, usually the most recent N records.
- `exceptions-panel`: statistical outlier counts (e.g. percentile-based), only if the schema has
  a numeric measure suited to that (an amount/value field with enough spread to be meaningful).
- `insights-panel`: 3-5 short, computed observations about the data (e.g. a YoY change, the
  highest/lowest period, a concentration statistic like "top N represent X% of total"). Every
  insight must be a real, computable fact from fields that exist in the schema — never a vague or
  generic statement, and never something implying data you don't have (no target/budget-based
  insights unless that measure genuinely exists). Optional — only propose this when there are
  genuinely 3+ real, interesting facts the schema supports; don't force it.
