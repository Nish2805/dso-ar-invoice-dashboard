import { useMemo } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { companyStatus, type CompanyStatusFilters, RAW_NAME_COLUMN, RAW_AMOUNT_COLUMN } from "@/queries/company-status";
import { RankedBarList } from "./RankedBarList";

interface CompanyStatusAnalysisProps {
    filters?: CompanyStatusFilters;
}

const STATUS_LABELS: Record<string, string> = { A: "Active", I: "Inactive" };

export function CompanyStatusAnalysis({ filters }: CompanyStatusAnalysisProps) {
    const config = useMemo(() => companyStatus(filters), [filters]);
    const { data, isLoading, error } = useSemanticModelQuery(config);

    if (isLoading && !data) {
        return <div className="h-80 animate-pulse rounded-2xl bg-muted" />;
    }

    if (error || data?.status === "error") {
        const message = error?.message ?? (data?.status === "error" ? data.error.message : "Unknown error");
        return (
            <div className="rounded-2xl border border-destructive bg-destructive/10 p-4 text-300 text-destructive">
                Failed to load company status analysis: {message}
            </div>
        );
    }

    const nameIdx = data?.table.columns.findIndex((c) => c.name === RAW_NAME_COLUMN) ?? -1;
    const amountIdx = data?.table.columns.findIndex((c) => c.name === RAW_AMOUNT_COLUMN) ?? -1;

    const items =
        data?.status === "success" && nameIdx >= 0 && amountIdx >= 0
            ? data.table.rows
                  .filter((row) => typeof row[nameIdx] === "string")
                  .map((row) => {
                      const code = row[nameIdx] as string;
                      return {
                          id: code,
                          label: STATUS_LABELS[code] ?? code,
                          value: typeof row[amountIdx] === "number" ? (row[amountIdx] as number) : 0,
                      };
                  })
            : [];

    return <RankedBarList title="Company Status Analysis" items={items} />;
}
