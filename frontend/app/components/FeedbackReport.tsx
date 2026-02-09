import { useMemo } from "react";
import { FeedbackData } from "../types";

interface FeedbackReportProps {
    feedbackData: FeedbackData;
    onReset: () => void;
    isDarkTheme?: boolean;
}

export default function FeedbackReport({ feedbackData, onReset, isDarkTheme = true }: FeedbackReportProps) {
    // Merge consecutive messages from the same speaker
    const mergedTranscript = useMemo(() => {
        if (!feedbackData.transcript || feedbackData.transcript.length === 0) {
            return [];
        }

        const merged: { role: string; content: string }[] = [];
        for (const msg of feedbackData.transcript) {
            if (merged.length > 0 && merged[merged.length - 1].role === msg.role) {
                merged[merged.length - 1].content += " " + msg.content;
            } else {
                merged.push({ role: msg.role, content: msg.content });
            }
        }
        return merged;
    }, [feedbackData.transcript]);

    return (
        <main className={`flex min-h-screen flex-col items-center justify-center p-4 md:p-8 font-sans ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className={`w-full max-w-2xl rounded-2xl p-8 shadow-2xl ${isDarkTheme ? 'bg-[#0f0f18] border border-[#1a1a28]' : 'bg-white border border-gray-200'}`}>
                <h2 className="text-3xl font-bold mb-6 text-center text-[#d4a853]" style={{ fontFamily: 'Georgia, serif' }}>
                    Session Analysis
                </h2>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    {Object.entries(feedbackData.scores).map(([key, score]) => (
                        <div key={key} className={`p-4 rounded-xl ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-gray-50 border border-gray-200'}`}>
                            <p className={`text-[10px] uppercase tracking-wider mb-2 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>{key.replace('_', ' ')}</p>
                            <div className="flex items-end gap-2">
                                <span className="text-3xl font-bold text-[#d4a853]">{score}</span>
                                <span className={`text-sm mb-1 ${isDarkTheme ? 'text-zinc-600' : 'text-gray-400'}`}>/ 5</span>
                            </div>
                            <div className={`w-full h-1.5 mt-3 rounded-full overflow-hidden ${isDarkTheme ? 'bg-[#1a1a28]' : 'bg-gray-200'}`}>
                                <div
                                    className={`h-full rounded-full ${score >= 4 ? 'bg-emerald-500' : score >= 3 ? 'bg-[#d4a853]' : 'bg-red-500'}`}
                                    style={{ width: `${(score / 5) * 100}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="space-y-6 mb-8">
                    <div>
                        <h3 className="text-lg font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                            <span className="text-xl">✨</span> What You Did Well
                        </h3>
                        <ul className="space-y-2">
                            {feedbackData.strengths.map((s, i) => (
                                <li key={i} className={`flex gap-3 text-sm ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                                    <span className="text-emerald-500/50">•</span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-[#d4a853] mb-3 flex items-center gap-2">
                            <span className="text-xl">💡</span> Areas for Improvement
                        </h3>
                        <ul className="space-y-2">
                            {feedbackData.improvements.map((s, i) => (
                                <li key={i} className={`flex gap-3 text-sm ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                                    <span className="text-[#b8923a]/50">•</span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className={`p-5 rounded-xl ${isDarkTheme ? 'bg-[#12121e]/50 border border-[#252535]' : 'bg-gray-50 border border-gray-200'}`}>
                        <h3 className="text-xs font-semibold text-[#d4a853] mb-3 uppercase tracking-wide">Better Approach Example</h3>
                        <div className="space-y-3 text-sm">
                            <div>
                                <p className="text-[10px] text-red-400/70 mb-1 uppercase">Original (Suboptimal):</p>
                                <p className={`italic ${isDarkTheme ? 'text-zinc-400' : 'text-gray-500'}`}>&quot;{feedbackData.rewrite.original}&quot;</p>
                            </div>
                            <div className={`w-full h-px ${isDarkTheme ? 'bg-[#252535]' : 'bg-gray-200'}`} />
                            <div>
                                <p className="text-[10px] text-emerald-400/70 mb-1 uppercase">Better Version:</p>
                                <p className={isDarkTheme ? 'text-zinc-200' : 'text-gray-800'}>&quot;{feedbackData.rewrite.better}&quot;</p>
                            </div>
                        </div>
                    </div>

                    {/* Conversation Transcript */}
                    {mergedTranscript.length > 0 && (
                        <div className={`p-5 rounded-xl ${isDarkTheme ? 'bg-[#12121e]/50 border border-[#252535]' : 'bg-gray-50 border border-gray-200'}`}>
                            <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                                <span className="text-xl">💬</span> Conversation Transcript
                            </h3>
                            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                                {mergedTranscript.map((msg, i) => (
                                    <div
                                        key={i}
                                        className={`p-3 rounded-lg text-sm ${msg.role === 'user'
                                            ? 'bg-blue-500/10 border border-blue-500/20 ml-4'
                                            : isDarkTheme
                                                ? 'bg-[#1a1a28] border border-[#252535] mr-4'
                                                : 'bg-gray-100 border border-gray-200 mr-4'
                                            }`}
                                    >
                                        <p className={`text-[10px] uppercase mb-1 ${msg.role === 'user' ? 'text-blue-400' : 'text-[#d4a853]'
                                            }`}>
                                            {msg.role === 'user' ? 'You' : 'AI'}
                                        </p>
                                        <p className={isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}>{msg.content}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <button
                    onClick={onReset}
                    className="w-full py-4 bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] text-[#0a0a0f] rounded-full font-bold transition-all transform hover:scale-[1.02] cursor-pointer"
                >
                    Start New Session
                </button>
            </div>
        </main>
    );
}
