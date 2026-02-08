import { Scenario } from "../types";

interface ScenarioCardProps {
    scenario: Scenario;
    isSelected: boolean;
    onClick: () => void;
    isDarkTheme: boolean;
}

export default function ScenarioCard({ scenario, isSelected, onClick, isDarkTheme }: ScenarioCardProps) {
    return (
        <button
            onClick={onClick}
            className={`text-left p-5 rounded-xl transition-all flex flex-col cursor-pointer min-h-[180px] ${isDarkTheme
                    ? `bg-[#12121e] border ${isSelected ? 'border-[#d4a853] shadow-lg shadow-[#d4a853]/20' : 'border-[#252535] hover:border-[#3a3a50]'}`
                    : `bg-white border ${isSelected ? 'border-[#d4a853] shadow-lg shadow-[#d4a853]/20' : 'border-gray-200 hover:border-gray-300'}`
                }`}
        >
            {/* Icon and Badge */}
            <div className="flex justify-between items-start mb-3">
                <span className="text-3xl">{scenario.icon || '💬'}</span>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider ${scenario.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                        scenario.difficulty === 'hard' ? 'bg-red-500/20 text-red-400' :
                            'bg-amber-500/20 text-amber-400'
                    }`}>
                    {scenario.difficulty || 'medium'}
                </span>
            </div>

            {/* Title */}
            <h3 className="font-semibold text-lg mb-2 text-[#d4a853]">
                {scenario.title}
            </h3>

            {/* Description */}
            <p className={`text-sm line-clamp-2 mb-3 flex-1 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-600'}`}>
                {scenario.description}
            </p>

            {/* Roleplay hint */}
            <p className="text-xs text-[#b8923a]">
                Roleplay: {scenario.ai_role?.split('.')[0]?.split(',')[0] || 'AI Character'}
            </p>
        </button>
    );
}
