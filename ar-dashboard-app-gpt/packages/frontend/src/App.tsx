import { useCallback, useRef, useState } from "react";
import { useFilterState } from "./hooks/use-filter-state";
import { FilterBar } from "./components/FilterBar";
import { filterDefs } from "./lib/generated-filter-defs";
import { GeneratedVisuals } from "./components/GeneratedVisuals";
import { FilterWarmup } from "./components/FilterWarmup";
import { downloadElementAsPdf } from "./lib/export-pdf";
import dashboardLogo from "./assets/diez-logo.png";

function App() {
    const { filters, setFilter, clearFilters } = useFilterState(filterDefs.map((def) => def.key));
    const reportRef = useRef<HTMLDivElement>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownloadPdf = useCallback(async () => {
        if (!reportRef.current || isDownloading) return;
        setIsDownloading(true);
        try {
            await downloadElementAsPdf(reportRef.current, "AR-Invoice-Analysis.pdf");
        } catch (error) {
            console.error("Failed to generate PDF report", error);
        } finally {
            setIsDownloading(false);
        }
    }, [isDownloading]);

    return (
        <div ref={reportRef} className="relative min-h-full bg-gradient-to-br from-slate-950 via-[#0d1326] to-slate-900">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(56,189,248,0.1),transparent_50%)]" />
            <header className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(56,189,248,0.25),transparent_55%)]" />
                <div className="relative mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-5">
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 items-center rounded-xl bg-white/95 px-2.5 shadow-lg shadow-black/10">
                            <img src={dashboardLogo} alt="" className="h-7 w-auto" />
                        </div>
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight text-white">AR Invoice Analysis</h1>
                            <p className="mt-0.5 text-sm text-blue-200/80">Dubai Silicon Oasis · DIEZ-Finance</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={isDownloading}
                        className="print-hide rounded-md bg-sky-400 px-2.5 py-1 text-xs font-semibold text-slate-950 shadow-md shadow-black/20 transition hover:bg-sky-300 disabled:opacity-60"
                    >
                        {isDownloading ? "Preparing…" : "Download PDF Report"}
                    </button>
                </div>
            </header>
            <div className="mx-auto max-w-[1400px] space-y-6 px-6 py-6">
            <FilterBar
                connectorAlias="diezfinance"
                defs={filterDefs}
                filters={filters}
                onChange={setFilter}
                onClear={clearFilters}
            />
            <GeneratedVisuals filters={filters} onFilterChange={setFilter} />
            <FilterWarmup />
            </div>
        </div>
    );
}

export default App;
