// Auto-generated barrel — composes every visual the generator has produced so far.
// Regenerated each run; do not hand-edit (edits here are overwritten on the next `npm run generate`).
import type { DashboardFilters } from "@/lib/filters";
import { InvoiceKpis } from "./InvoiceKpis.generated";
import { MonthlyInvoiceAmount } from "./MonthlyInvoiceAmount.generated";
import { MonthlyInvoiceVolume } from "./MonthlyInvoiceVolume.generated";
import { TopCustomers } from "./TopCustomers.generated";
import { InvoiceSourceBreakdown } from "./InvoiceSourceBreakdown.generated";
import { TransactionClassMix } from "./TransactionClassMix.generated";
import { InvoiceValueExceptions } from "./InvoiceValueExceptions.generated";
import { InvoiceDetail } from "./InvoiceDetail.generated";

interface GeneratedVisualsProps {
    filters?: DashboardFilters;
    /** Lets a visual (e.g. a clicked bar/slice) set or clear a cross-filter on every other visual. */
    onFilterChange?: (key: string, value: string | number | undefined) => void;
}

export function GeneratedVisuals({ filters, onFilterChange }: GeneratedVisualsProps) {
    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2"><InvoiceKpis filters={filters} /></div>
            <div className="lg:col-span-4 lg:min-h-[420px]"><MonthlyInvoiceAmount filters={filters} onFilterChange={onFilterChange} /></div>
            <div className="lg:col-span-2"><MonthlyInvoiceVolume filters={filters} onFilterChange={onFilterChange} /></div>
            <div className="lg:col-span-2"><TopCustomers filters={filters} onFilterChange={onFilterChange} /></div>
            <div className="lg:col-span-2"><InvoiceSourceBreakdown filters={filters} onFilterChange={onFilterChange} /></div>
            <div className="lg:col-span-2"><TransactionClassMix filters={filters} onFilterChange={onFilterChange} /></div>
            <div className="lg:col-span-1"><InvoiceValueExceptions filters={filters} /></div>
            <div className="lg:col-span-4"><InvoiceDetail filters={filters} /></div>
        </div>
    );
}
