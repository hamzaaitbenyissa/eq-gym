import { Scenario } from "../types";

interface ScenarioModalProps {
    scenario: Scenario;
    isConnecting: boolean;
    onClose: () => void;
    onStart: () => void;
    isDarkTheme: boolean;
}

export default function ScenarioModal({ scenario, isConnecting, onClose, onStart, isDarkTheme }: ScenarioModalProps) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className={`rounded-2xl border max-w-2xl w-full shadow-2xl shadow-amber-500/10 relative overflow-hidden ${isDarkTheme ? 'bg-[#12121e] border-[#252535]' : 'bg-white border-gray-200'
                    }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Content */}
                <div className="p-8">
                    {/* Header */}
                    <div className="flex items-start gap-4 mb-6">
                        <span className="text-5xl">{scenario.icon || '💬'}</span>
                        <div className="flex-1">
                            <h2 className="text-2xl font-bold text-[#d4a853] mb-2" style={{ fontFamily: 'Georgia, serif' }}>
                                {scenario.title}
                            </h2>
                            <p className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                                {scenario.description}
                            </p>
                        </div>
                        <span className={`text-[10px] font-bold px-3 py-1.5 rounded uppercase tracking-wider ${scenario.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                                scenario.difficulty === 'hard' ? 'bg-red-500/20 text-red-400' :
                                    'bg-amber-500/20 text-amber-400'
                            }`}>
                            {scenario.difficulty || 'medium'}
                        </span>
                    </div>

                    {/* Opening Line */}
                    <div className={`p-6 rounded-xl border relative overflow-hidden mb-6 ${isDarkTheme ? 'bg-[#0a0a0f] border-[#252535]' : 'bg-gray-50 border-gray-200'
                        }`}>
                        <div className="absolute top-0 left-0 w-1 h-full bg-[#d4a853]" />
                        <p className={`text-[10px] uppercase tracking-widest font-semibold mb-3 ml-4 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'
                            }`}>
                            Opening Line
                        </p>
                        <p className={`text-lg leading-relaxed ml-4 italic ${isDarkTheme ? 'text-zinc-200' : 'text-gray-900'
                            }`}>
                            "{scenario.opening_line}"
                        </p>
                    </div>

                    {/* AI Role */}
                    <div className="mb-6">
                        <p className={`text-[10px] uppercase tracking-widest font-semibold mb-2 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'
                            }`}>
                            Your Opponent
                        </p>
                        <p className={`text-sm ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                            {scenario.ai_role}
                        </p>
                    </div>

                    {/* Tags */}
                    {scenario.tags && scenario.tags.length > 0 && (
                        <div className="mb-6">
                            <p className={`text-[10px] uppercase tracking-widest font-semibold mb-2 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'
                                }`}>
                                Skills Practiced
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {scenario.tags.map((tag: string, idx: number) => (
                                    <span
                                        key={idx}
                                        className={`px-3 py-1 border rounded-full text-xs ${isDarkTheme
                                                ? 'bg-[#1a1a28] border-[#252535] text-zinc-400'
                                                : 'bg-gray-100 border-gray-300 text-gray-700'
                                            }`}
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <button
                            onClick={onStart}
                            disabled={isConnecting}
                            className="flex-1 bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] disabled:opacity-50 disabled:cursor-not-allowed text-[#0a0a0f] px-6 py-4 rounded-full font-bold transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                        >
                            {isConnecting ? (
                                <span className="flex items-center gap-2 justify-center">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Connecting...
                                </span>
                            ) : (
                                "Begin Training"
                            )}
                        </button>
                        <button
                            onClick={onClose}
                            className={`px-6 py-4 rounded-full font-medium transition-colors cursor-pointer ${isDarkTheme
                                    ? 'bg-[#1a1a28] hover:bg-[#252535] text-zinc-400 hover:text-white'
                                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900'
                                }`}
                        >
                            Cancel
                        </button>
                    </div>

                    <p className={`text-xs text-center mt-4 ${isDarkTheme ? 'text-zinc-600' : 'text-gray-500'}`}>
                        2 minute session · Instant AI feedback
                    </p>
                </div>
            </div>
        </div>
    );
}
