//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { useCallback, useRef, useState } from "react";
import { useThemeContext } from "./hooks/theme.context";
import { downloadElementAsPdf } from "./lib/export-pdf";
import diezLogo from "./assets/diez-logo.png";
import { Kpis } from "./components/Kpis";
import { TrendChart } from "./components/TrendChart";
import { TrendVolumeChart } from "./components/TrendVolumeChart";
import { InvoiceTypeContribution } from "./components/InvoiceTypeContribution";
import { TopCustomers } from "./components/TopCustomers";
import { ConcentrationDonut } from "./components/ConcentrationDonut";
import { InvoiceSourceAnalysis } from "./components/InvoiceSourceAnalysis";
import { CompanyStatusAnalysis } from "./components/CompanyStatusAnalysis";
import { KeyInsights } from "./components/KeyInsights";
import { ExceptionsPanel } from "./components/ExceptionsPanel";
import { EconomicsRow } from "./components/EconomicsRow";
import { RecentInvoices } from "./components/RecentInvoices";
import { InvoiceDetailsTable } from "./components/InvoiceDetailsTable";
import { FilterBar } from "./components/FilterBar";
import { ActiveFilters } from "./components/ActiveFilters";
import { useFilterState } from "./hooks/use-filter-state";

function App() {
    const { filters, setFilter, setFilters, toggleFilter, clearFilters } = useFilterState();
    const { isDark, toggleTheme } = useThemeContext();
    const reportRef = useRef<HTMLDivElement>(null);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    const [pdfError, setPdfError] = useState<string | null>(null);

    const handleDownloadPdf = useCallback(async () => {
        if (!reportRef.current || isDownloadingPdf) return;
        setIsDownloadingPdf(true);
        setPdfError(null);
        try {
            await downloadElementAsPdf(reportRef.current, "AR-Invoice-Analysis.pdf");
        } catch (error) {
            console.error("Failed to generate PDF report", error);
            setPdfError(error instanceof Error ? error.message : "Unknown error");
        } finally {
            setIsDownloadingPdf(false);
        }
    }, [isDownloadingPdf]);

    const handleMonthRangeChange = useCallback(
        (monthFrom: number | undefined, monthTo: number | undefined) => {
            setFilters((prev) => {
                const next = { ...prev };
                if (monthFrom === undefined) delete next.monthFrom;
                else next.monthFrom = monthFrom;
                if (monthTo === undefined) delete next.monthTo;
                else next.monthTo = monthTo;
                return next;
            });
        },
        [setFilters],
    );

    return (
        <div className="min-h-full">
            <header className="diez-pattern-header relative overflow-hidden border-b border-white/10">
                <div className="relative mx-auto flex max-w-[1400px] items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 items-center rounded-xl bg-white px-2.5 shadow-container-2">
                            <img src={diezLogo} alt="DIEZ — Dubai Integrated Economic Zones" className="h-8 w-auto" />
                        </div>
                        <div className="h-8 w-px bg-white/25" />
                        <h1 className="text-500 font-bold tracking-tight text-white">AR Invoice Analysis</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <p className="hidden text-200 text-white/75 sm:block">Dubai Silicon Oasis · DIEZ-Finance</p>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                            className="print-hide flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 text-white/80 transition hover:border-white hover:bg-white/10 hover:text-white"
                        >
                            {isDark ? (
                                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                    <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
                                    <path
                                        d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                    <path
                                        d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            disabled={isDownloadingPdf}
                            className="print-hide rounded-lg bg-white px-3 py-1.5 text-200 font-semibold text-header-from transition hover:bg-white/90 disabled:cursor-wait disabled:opacity-60"
                        >
                            {isDownloadingPdf ? "Generating PDF…" : "Download PDF Report"}
                        </button>
                    </div>
                </div>
            </header>

            <main ref={reportRef} className="mx-auto max-w-[1400px] space-y-6 px-6 py-6">
                {pdfError && (
                    <p className="print-hide rounded-lg border border-destructive bg-destructive/10 px-4 py-2 text-200 text-destructive">
                        Couldn't generate the PDF: {pdfError}
                    </p>
                )}
                <div className="print-hide">
                    <FilterBar filters={filters} setFilter={setFilter} clearFilters={clearFilters} />
                </div>
                <ActiveFilters
                    filters={filters}
                    onRemove={(key) => setFilter(key, undefined)}
                    onClear={clearFilters}
                />

                <Kpis filters={filters} />

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="h-[320px]">
                        <TrendChart filters={filters} onMonthRangeChange={handleMonthRangeChange} />
                    </div>
                    <div className="h-[320px]">
                        <TrendVolumeChart filters={filters} onMonthRangeChange={handleMonthRangeChange} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="h-[420px]">
                        <InvoiceTypeContribution
                            filters={filters}
                            activeInvoiceType={filters.invoiceType}
                            onSelect={(name) => toggleFilter("invoiceType", name)}
                        />
                    </div>
                    <div className="h-[420px]">
                        <TopCustomers
                            filters={filters}
                            activeCustomerId={filters.customerId}
                            onSelect={(id) => toggleFilter("customerId", id)}
                        />
                    </div>
                    <div className="h-[420px]">
                        <ConcentrationDonut filters={filters} />
                    </div>
                </div>

                <div className="h-[420px]">
                    <InvoiceSourceAnalysis
                        filters={filters}
                        activeSource={filters.invoiceSource}
                        onSelect={(name) => toggleFilter("invoiceSource", name)}
                    />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    <div className="h-[280px]">
                        <KeyInsights filters={filters} />
                    </div>
                    <div className="h-[280px]">
                        <ExceptionsPanel filters={filters} />
                    </div>
                    <div className="h-[280px]">
                        <EconomicsRow filters={filters} />
                    </div>
                    <div className="h-[280px]">
                        <RecentInvoices filters={filters} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    <div className="lg:col-span-1">
                        <CompanyStatusAnalysis filters={filters} />
                    </div>
                    <div className="lg:col-span-3">
                        <InvoiceDetailsTable filters={filters} />
                    </div>
                </div>

                <footer className="py-6 text-center text-100 text-muted-foreground">
                    Live from the DIEZ-Finance semantic model.
                </footer>
            </main>
        </div>
    );
}

export default App;
