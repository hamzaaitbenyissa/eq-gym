import { Scenario } from "../types";

interface ScenarioModalProps {
    scenario: Scenario;
    isConnecting: boolean;
    onClose: () => void;
    onStart: () => void;
}

export default function ScenarioModal({ scenario, isConnecting, onClose, onStart }: ScenarioModalProps) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="bg-[#12121e] rounded-2xl border border-[#252535] max-w-2xl w-full shadow-2xl shadow-amber-500/10 relative overflow-hidden"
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
                            <p className="text-zinc-400 text-sm">
                                {scenario.description}
                            </p>
                        </div>
                        <span className={`badge-${scenario.difficulty || 'medium'} text-[10px] font-bold px-3 py-1.5 rounded uppercase tracking-wider`}>
                            {scenario.difficulty || 'medium'}
                        </span>
                    </div>

                    {/* Opening Line */}
                    <div className="bg-[#0a0a0f] p-6 rounded-xl border border-[#252535] relative overflow-hidden mb-6">
                        <div className="absolute top-0 left-0 w-1 h-full bg-[#d4a853]" />
                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mb-3 ml-4">
                            Opening Line
                        </p>
                        <p className="text-zinc-200 text-lg leading-relaxed ml-4 italic">
                            "{scenario.opening_line}"
                        </p>
                    </div>

                    {/* AI Role */}
                    <div className="mb-6">
                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mb-2">
                            Your Opponent
                        </p>
                        <p className="text-zinc-300 text-sm">
                            {scenario.ai_role}
                        </p>
                    </div>

                    {/* Tags */}
                    {scenario.tags && scenario.tags.length > 0 && (
                        <div className="mb-6">
                            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mb-2">
                                Skills Practiced
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {scenario.tags.map((tag: string, idx: number) => (
                                    <span
                                        key={idx}
                                        className="px-3 py-1 bg-[#1a1a28] border border-[#252535] rounded-full text-xs text-zinc-400"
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
                            className="px-6 py-4 bg-[#1a1a28] hover:bg-[#252535] text-zinc-400 hover:text-white rounded-full font-medium transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>

                    <p className="text-xs text-zinc-600 text-center mt-4">
                        2 minute session · Instant AI feedback
                    </p>
                </div>
            </div>
        </div>
    );
}
