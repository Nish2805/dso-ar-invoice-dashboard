import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { invoiceSource, type InvoiceSourceFilters, RAW_NAME_COLUMN, RAW_AMOUNT_COLUMN } from "@/queries/invoice-source";
import { RankedBarList } from "./RankedBarList";

interface InvoiceSourceAnalysisProps {
    filters?: InvoiceSourceFilters;
    activeSource?: string;
    onSelect: (name: string) => void;
}

export function InvoiceSourceAnalysis({ filters, activeSource, onSelect }: InvoiceSourceAnalysisProps) {
    const config = useMemo(() => invoiceSource(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery(config);

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load invoice source analysis: {message}
            </div>
        );
    }

    const nameIdx = data?.table.columns.findIndex((c) => c.name === RAW_NAME_COLUMN) ?? -1;
    const amountIdx = data?.table.columns.findIndex((c) => c.name === RAW_AMOUNT_COLUMN) ?? -1;

    const items =
        data?.status === "success" && nameIdx >= 0 && amountIdx >= 0
            ? data.table.rows
                  .filter((row) => typeof row[nameIdx] === "string")
                  .map((row) => ({
                      id: row[nameIdx] as string,
                      label: row[nameIdx] as string,
                      value: typeof row[amountIdx] === "number" ? (row[amountIdx] as number) : 0,
                  }))
            : [];

    return <RankedBarList title="Invoice Source Analysis" items={items} activeId={activeSource} onSelect={onSelect} />;
}
