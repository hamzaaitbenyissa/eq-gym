import { Scenario } from "../types";

interface ScenarioCardProps {
    scenario: Scenario;
    isSelected: boolean;
    onClick: () => void;
}

export default function ScenarioCard({ scenario, isSelected, onClick }: ScenarioCardProps) {
    return (
        <button
            onClick={onClick}
            className={`quest-card text-left p-5 rounded-xl transition-all flex flex-col cursor-pointer min-h-[180px] ${isSelected ? 'selected' : ''
                }`}
        >
            {/* Icon and Badge */}
            <div className="flex justify-between items-start mb-3">
                <span className="text-3xl">{scenario.icon || '💬'}</span>
                <span className={`badge-${scenario.difficulty || 'medium'} text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider`}>
                    {scenario.difficulty || 'medium'}
                </span>
            </div>

            {/* Title */}
            <h3 className="font-semibold text-lg mb-2 text-[#d4a853]">
                {scenario.title}
            </h3>

            {/* Description */}
            <p className="text-sm text-zinc-500 line-clamp-2 mb-3 flex-1">
                {scenario.description}
            </p>

            {/* Roleplay hint */}
            <p className="text-xs text-[#b8923a]">
                Roleplay: {scenario.ai_role?.split('.')[0]?.split(',')[0] || 'AI Character'}
            </p>
        </button>
    );
}
