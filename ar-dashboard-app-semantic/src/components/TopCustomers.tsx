import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { topCustomers, type TopCustomersFilters, RAW_ID_COLUMN, RAW_NAME_COLUMN, RAW_AMOUNT_COLUMN } from "@/queries/top-customers";
import { RankedBarList } from "./RankedBarList";

interface TopCustomersProps {
    filters?: TopCustomersFilters;
    activeCustomerId?: string;
    onSelect: (id: string) => void;
}

export function TopCustomers({ filters, activeCustomerId, onSelect }: TopCustomersProps) {
    const config = useMemo(() => topCustomers(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery(config);

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load top customers: {message}
            </div>
        );
    }

    const idIdx = data?.table.columns.findIndex((c) => c.name === RAW_ID_COLUMN) ?? -1;
    const nameIdx = data?.table.columns.findIndex((c) => c.name === RAW_NAME_COLUMN) ?? -1;
    const amountIdx = data?.table.columns.findIndex((c) => c.name === RAW_AMOUNT_COLUMN) ?? -1;

    const items =
        data?.status === "success" && idIdx >= 0 && nameIdx >= 0 && amountIdx >= 0
            ? data.table.rows
                  .filter((row) => typeof row[idIdx] === "string")
                  .map((row) => ({
                      id: row[idIdx] as string,
                      label: typeof row[nameIdx] === "string" ? (row[nameIdx] as string) : "(Unnamed)",
                      value: typeof row[amountIdx] === "number" ? (row[amountIdx] as number) : 0,
                  }))
            : [];

    return <RankedBarList title="Top 10 Customers" items={items} activeId={activeCustomerId} onSelect={onSelect} />;
}
