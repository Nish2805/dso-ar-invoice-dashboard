import { useMemo } from "react";
import { motion } from "framer-motion";
import { Percent, AlertCircle, Inbox } from "lucide-react";
import type { DashboardFilters } from "@/lib/filters";
import { filterDefs } from "@/lib/generated-filter-defs";
import { invoiceAging } from "@/queries/invoice-aging/invoice-aging";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

type Row = { section: string; label: string; amount: number; sort: number };
type RawTable = { columns: Array<string | { name?: string }>; rows: unknown[] };

function readRows(raw: unknown): Row[] {
  const table = raw as RawTable;
  const names = table.columns.map((column) => (typeof column === "string" ? column : column.name ?? ""));
  return table.rows.map((rawRow) => {
    const read = (name: string): unknown =>
      Array.isArray(rawRow) ? rawRow[names.indexOf(name)] : (rawRow as Record<string, unknown>)[name];
    return {
      section: String(read("[Section]") ?? ""),
      label: String(read("[Label]") ?? ""),
      amount: Number(read("[Amount]") ?? 0),
      sort: Number(read("[Sort]") ?? 0),
    };
  });
}

export function InvoiceAgingPulse({ filters }: { filters?: DashboardFilters }) {
  const config = useMemo(() => invoiceAging(filters, filterDefs), [filters]);
  const { data, isLoading, error } = useSemanticModelQuery({ connection: config.connection, query: config.query });

  let content;
  if (isLoading) {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6" role="status" aria-label="Loading collection health">
        <div className="h-14 w-14 animate-pulse rounded-full bg-muted/60" />
        <div className="h-2 w-2/3 animate-pulse rounded-full bg-muted/40" />
      </div>
    );
  } else if (error || data?.status === "error") {
    const message = data?.status === "error" ? data.error.message : error instanceof Error ? error.message : "Unable to load collection health.";
    content = (
      <div role="alert" className="flex items-start gap-3 rounded-xl bg-destructive/5 p-4 text-sm">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div><p className="font-medium">Collection health unavailable</p><p className="mt-1 text-muted-foreground">{message}</p></div>
      </div>
    );
  } else if (!data || data.status !== "success" || data.table.rows.length === 0) {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
        <Inbox className="h-7 w-7 text-muted-foreground" />
        <p className="text-sm font-medium">No outstanding balance for this selection</p>
      </div>
    );
  } else {
    const rows = readRows(data.table);
    const summary = rows.filter((row) => row.section === "Summary");
    const outstanding = summary.find((row) => row.label === "Outstanding Amount")?.amount ?? 0;
    const current = summary.find((row) => row.label === "Current")?.amount ?? 0;
    const overdue = summary.find((row) => row.label === "Overdue")?.amount ?? 0;
    const buckets = rows.filter((row) => row.section === "Bucket");
    const largest = buckets.reduce<Row | undefined>(
      (best, row) => (!best || Math.abs(row.amount) > Math.abs(best.amount) ? row : best),
      undefined
    );

    const overduePct = outstanding !== 0 ? (overdue / outstanding) * 100 : 0;
    const currentPct = outstanding !== 0 ? (current / outstanding) * 100 : 0;
    const largestPct = largest && outstanding !== 0 ? (Math.abs(largest.amount) / outstanding) * 100 : 0;

    // Semi-circle speedometer: fill carries severity (good -> warning -> critical),
    // the track is a lighter tint of that same color so state reads across the whole arc.
    const clampedPct = Math.max(0, Math.min(100, overduePct));
    const radius = 80;
    const circumference = Math.PI * radius;
    const dashOffset = circumference * (1 - clampedPct / 100);
    const needleAngleRad = ((180 - (clampedPct / 100) * 180) * Math.PI) / 180;
    const needleLength = 44;
    const needleX = 100 + needleLength * Math.cos(needleAngleRad);
    const needleY = 100 - needleLength * Math.sin(needleAngleRad);
    const severity =
      clampedPct < 20
        ? { stroke: "#2dd4bf", tint: "rgba(45,212,191,0.22)", label: "Low risk" }
        : clampedPct < 45
          ? { stroke: "#fbbf24", tint: "rgba(251,191,36,0.22)", label: "Moderate risk" }
          : { stroke: "#fb7185", tint: "rgba(251,113,133,0.22)", label: "High risk" };

    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <svg
          viewBox="0 0 200 140"
          className="w-full max-w-[150px]"
          role="img"
          aria-label={`Overdue share of outstanding is ${overduePct.toFixed(1)} percent, ${severity.label.toLowerCase()}`}
        >
          <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke={severity.tint} strokeWidth="14" strokeLinecap="round" />
          <path
            d="M20,100 A80,80 0 0 1 180,100"
            fill="none"
            stroke={severity.stroke}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
          <line x1="100" y1="100" x2={needleX} y2={needleY} stroke={severity.stroke} strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="100" r="5" fill={severity.stroke} />
          <text x="100" y="122" textAnchor="middle" fontSize="24" fontWeight="700" className="fill-foreground">{overduePct.toFixed(1)}%</text>
          <text x="100" y="136" textAnchor="middle" fontSize="10" className="fill-muted-foreground">Overdue · {severity.label}</text>
        </svg>
        <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal-500" />Current <strong className="font-semibold text-foreground">{currentPct.toFixed(0)}%</strong></span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: severity.stroke }} />Overdue <strong className="font-semibold text-foreground">{overduePct.toFixed(0)}%</strong></span>
        </div>
        {largest && (
          <div className="w-full rounded-lg bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
            Largest bucket <strong className="font-semibold text-foreground">{largest.label}</strong> · {largestPct.toFixed(0)}% of outstanding
          </div>
        )}
      </div>
    );
  }

  return (
    <motion.section initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-card to-indigo-500/10 shadow-xl shadow-black/40 transition-shadow duration-300 hover:shadow-2xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-rose-400 to-transparent" />
      <header className="flex items-start gap-3 border-b border-border/60 px-5 pb-3 pt-4">
        <span className="rounded-xl bg-amber-500/15 p-2 text-amber-400"><Percent className="h-5 w-5" /></span>
        <div><h2 className="text-visual-title font-visual-title font-bold">Collection Health</h2><p className="mt-1 text-xs text-muted-foreground">Current vs overdue share</p></div>
      </header>
      <div className="flex flex-1 flex-col px-4 py-2">{content}</div>
      <footer className="border-t border-border/60 px-5 py-2 text-xs text-muted-foreground">Point-in-time snapshot · not affected by Year/Month filters</footer>
    </motion.section>
  );
}
