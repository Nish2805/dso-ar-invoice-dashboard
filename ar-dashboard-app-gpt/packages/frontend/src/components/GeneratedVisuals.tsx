// Auto-generated barrel — composes every visual the generator has produced so far.
// Regenerated each run; do not hand-edit (edits here are overwritten on the next `npm run generate`).
import type { DashboardFilters } from "@/lib/filters";
import { InvoiceKpis } from "./InvoiceKpis.generated";
import { MonthlyInvoiceAmount } from "./MonthlyInvoiceAmount.generated";
import { TopCustomers } from "./TopCustomers.generated";
import { InvoiceSourceBreakdown } from "./InvoiceSourceBreakdown.generated";
import { TransactionClassMix } from "./TransactionClassMix.generated";
import { InvoiceExceptions } from "./InvoiceExceptions.generated";
import { InvoiceAging } from "./InvoiceAging.generated";
import { InvoiceAgingPulse } from "./InvoiceAgingPulse.generated";
import { InvoiceDetail } from "./InvoiceDetail.generated";

interface GeneratedVisualsProps {
    filters?: DashboardFilters;
    /** Lets a visual (e.g. a clicked bar/slice) set or clear a cross-filter on every other visual. */
    onFilterChange?: (key: string, value: string | number | undefined) => void;
}

export function GeneratedVisuals({ filters, onFilterChange }: GeneratedVisualsProps) {
    return (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <InvoiceKpis filters={filters} />
            <MonthlyInvoiceAmount filters={filters} onFilterChange={onFilterChange} />
            <TopCustomers filters={filters} onFilterChange={onFilterChange} />
            <InvoiceSourceBreakdown filters={filters} onFilterChange={onFilterChange} />
            <TransactionClassMix filters={filters} onFilterChange={onFilterChange} />
            <InvoiceExceptions filters={filters} />
            <div className="grid grid-cols-1 gap-8 lg:col-span-2 lg:grid-cols-3">
                <div className="lg:col-span-2"><InvoiceAging filters={filters} /></div>
                <InvoiceAgingPulse filters={filters} />
            </div>
            <div className="lg:col-span-2"><InvoiceDetail filters={filters} /></div>
        </div>
    );
}
