import { useFilterState } from "./hooks/use-filter-state";
import { FilterBar } from "./components/FilterBar";
import { GeneratedVisuals } from "./components/GeneratedVisuals";
import { filterDefs } from "./lib/generated-filter-defs";

function App() {
    const { filters, setFilter, clearFilters } = useFilterState(filterDefs.map((def) => def.key));

    return (
        <div className="mx-auto max-w-[1400px] space-y-6 px-6 py-6">
            <FilterBar
                connectorAlias="diezfinance"
                defs={filterDefs}
                filters={filters}
                onChange={setFilter}
                onClear={clearFilters}
            />
            <GeneratedVisuals filters={filters} onFilterChange={setFilter} />
        </div>
    );
}

export default App;
