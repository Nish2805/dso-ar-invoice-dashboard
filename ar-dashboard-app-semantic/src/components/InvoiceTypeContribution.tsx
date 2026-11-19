import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import {
    invoiceTypeContribution,
    type InvoiceTypeContributionFilters,
    RAW_NAME_COLUMN,
    RAW_AMOUNT_COLUMN,
} from "@/queries/invoice-type-contribution";
import { RankedBarList } from "./RankedBarList";

interface InvoiceTypeContributionProps {
    filters?: InvoiceTypeContributionFilters;
    activeInvoiceType?: string;
    onSelect: (name: string) => void;
}

export function InvoiceTypeContribution({ filters, activeInvoiceType, onSelect }: InvoiceTypeContributionProps) {
    const config = useMemo(() => invoiceTypeContribution(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery(config);

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load invoice type contribution: {message}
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

    return (
        <RankedBarList
            title="Invoice Type Contribution"
            items={items}
            activeId={activeInvoiceType}
            onSelect={onSelect}
        />
    );
}
