import { Scenario, Category } from "../types";
import SearchBar from "./SearchBar";
import CategoryTabs from "./CategoryTabs";
import ScenarioCard from "./ScenarioCard";
import ScenarioModal from "./ScenarioModal";

interface ScenarioGridProps {
    scenarios: Scenario[];
    categories: Category[];
    selectedCategory: string;
    searchQuery: string;
    selectedScenario: Scenario | null;
    isConnecting: boolean;
    onCategorySelect: (categoryId: string) => void;
    onSearchChange: (query: string) => void;
    onScenarioSelect: (scenario: Scenario | null) => void;
    onStartCall: () => void;
}

export default function ScenarioGrid({
    scenarios,
    categories,
    selectedCategory,
    searchQuery,
    selectedScenario,
    isConnecting,
    onCategorySelect,
    onSearchChange,
    onScenarioSelect,
    onStartCall,
}: ScenarioGridProps) {
    const filteredScenarios = scenarios.filter((s) => {
        const matchesCategory = selectedCategory === "all" || s.category === selectedCategory;
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = s.title.toLowerCase().includes(searchLower) ||
            s.description.toLowerCase().includes(searchLower) ||
            s.tags?.some((t: string) => t.toLowerCase().includes(searchLower));
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="w-full">
            {/* Section Title */}
            <div className="text-center mb-10">
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-3" style={{ fontFamily: 'Georgia, serif' }}>
                    Choose Your Quest
                </h2>
                <p className="text-zinc-500 text-sm">Select a scenario to begin your immersive practice</p>
            </div>

            {/* Search and Filter */}
            <div className="mb-8 space-y-4">
                {/* Search Bar */}
                <SearchBar value={searchQuery} onChange={onSearchChange} />

                {/* Category Tabs */}
                <CategoryTabs
                    categories={categories}
                    selectedCategory={selectedCategory}
                    onCategorySelect={onCategorySelect}
                />

                {/* Scenario Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                    {scenarios.length === 0 ? (
                        <div className="col-span-3 text-zinc-500 py-16 text-center">
                            <div className="animate-pulse text-lg">Loading scenarios...</div>
                            <p className="text-sm mt-2">Check if backend is running at localhost:8000</p>
                        </div>
                    ) : filteredScenarios.length === 0 ? (
                        <div className="col-span-3 text-zinc-500 py-12 text-center">
                            <p className="text-lg">No scenarios found matching your search.</p>
                            <button
                                onClick={() => { onCategorySelect("all"); onSearchChange(""); }}
                                className="mt-4 text-[#d4a853] hover:underline cursor-pointer"
                            >
                                Clear filters
                            </button>
                        </div>
                    ) : (
                        filteredScenarios.map((scenario) => (
                            <ScenarioCard
                                key={scenario.id}
                                scenario={scenario}
                                isSelected={selectedScenario?.id === scenario.id}
                                onClick={() => onScenarioSelect(scenario)}
                            />
                        ))
                    )}
                </div>

                {/* Scenario Details Modal */}
                {selectedScenario && (
                    <ScenarioModal
                        scenario={selectedScenario}
                        isConnecting={isConnecting}
                        onClose={() => onScenarioSelect(null)}
                        onStart={onStartCall}
                    />
                )}

                {/* Safety Disclaimer */}
                <div className="mt-16 pt-6 border-t border-[#1a1a28] text-center">
                    <p className="text-[10px] text-zinc-700 uppercase tracking-widest">
                        This is a training simulation, not therapy.
                    </p>
                </div>
            </div>
        </div>
    );
}
