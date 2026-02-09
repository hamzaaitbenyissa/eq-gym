"use client";

import { useState, useMemo } from "react";
import { FeedbackData, EQComponent } from "../types";

interface FeedbackReportProps {
    feedbackData: FeedbackData;
    onReset: () => void;
    isDarkTheme?: boolean;
}

// Individual EQ Component Card
function EQComponentCard({
    component,
    isDarkTheme,
    isExpanded,
    onToggle
}: {
    component: EQComponent;
    isDarkTheme: boolean;
    isExpanded: boolean;
    onToggle: () => void;
}) {
    const scoreColor = component.score >= 4 ? 'bg-emerald-500' : component.score >= 3 ? 'bg-[#d4a853]' : 'bg-red-500';

    return (
        <div className={`rounded-xl overflow-hidden ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200'}`}>
            {/* Header - Always visible */}
            <button
                onClick={onToggle}
                className={`w-full p-4 flex items-center justify-between cursor-pointer transition-colors ${isDarkTheme ? 'hover:bg-[#1a1a28]' : 'hover:bg-gray-50'}`}
            >
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center">
                        <span className="text-2xl font-bold text-[#d4a853]">{component.score}</span>
                        <span className={`text-[10px] ${isDarkTheme ? 'text-zinc-500' : 'text-gray-400'}`}>/5</span>
                    </div>
                    <div className={`w-1.5 h-10 rounded-full ${scoreColor}`} />
                    <div className="text-left">
                        <h3 className={`font-semibold ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                            {component.name}
                        </h3>
                        <p className={`text-xs line-clamp-1 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                            {component.why_it_matters}
                        </p>
                    </div>
                </div>
                <svg
                    className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''} ${isDarkTheme ? 'text-zinc-400' : 'text-gray-400'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
                <div className={`p-4 pt-0 space-y-4 ${isDarkTheme ? 'bg-[#0f0f18]' : 'bg-gray-50'}`}>
                    {/* Why It Matters */}
                    <div className={`p-3 rounded-lg ${isDarkTheme ? 'bg-[#1a1a28]' : 'bg-white border border-gray-100'}`}>
                        <p className={`text-sm italic ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                            💡 {component.why_it_matters}
                        </p>
                    </div>

                    {/* Strengths */}
                    <div>
                        <h4 className="text-sm font-semibold text-emerald-400 mb-2 flex items-center gap-2">
                            <span>✅</span> Strengths
                        </h4>
                        <ul className="space-y-1">
                            {component.strengths.map((s, i) => (
                                <li key={i} className={`text-sm flex gap-2 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                                    <span className="text-emerald-500/50">•</span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Weaknesses */}
                    <div>
                        <h4 className="text-sm font-semibold text-amber-400 mb-2 flex items-center gap-2">
                            <span>⚠️</span> Areas to Improve
                        </h4>
                        <ul className="space-y-1">
                            {component.weaknesses.map((w, i) => (
                                <li key={i} className={`text-sm flex gap-2 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                                    <span className="text-amber-500/50">•</span> {w}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Improvement Tips */}
                    <div>
                        <h4 className="text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2">
                            <span>🎯</span> Actionable Tips
                        </h4>
                        <ul className="space-y-2">
                            {component.improvement_tips.map((tip, i) => (
                                <li key={i} className={`text-sm p-2 rounded-lg flex gap-3 ${isDarkTheme ? 'bg-blue-500/10 text-blue-200' : 'bg-blue-50 text-blue-800'}`}>
                                    <span className="font-bold text-blue-400">{i + 1}.</span> {tip}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Improved Examples */}
                    <div>
                        <h4 className="text-sm font-semibold text-purple-400 mb-2 flex items-center gap-2">
                            <span>📝</span> Better Ways to Say It
                        </h4>
                        <div className="space-y-3">
                            {component.improved_examples.map((ex, i) => (
                                <div key={i} className={`p-3 rounded-lg ${isDarkTheme ? 'bg-[#1a1a28]' : 'bg-white border border-gray-100'}`}>
                                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${isDarkTheme ? 'bg-purple-500/20 text-purple-300' : 'bg-purple-100 text-purple-700'}`}>
                                        {ex.focus}
                                    </span>
                                    <div className="mt-2 space-y-2">
                                        <div>
                                            <span className={`text-[10px] uppercase ${isDarkTheme ? 'text-red-400/70' : 'text-red-500'}`}>Instead of:</span>
                                            <p className={`text-sm italic ${isDarkTheme ? 'text-zinc-400' : 'text-gray-500'}`}>"{ex.original}"</p>
                                        </div>
                                        <div>
                                            <span className={`text-[10px] uppercase ${isDarkTheme ? 'text-emerald-400/70' : 'text-emerald-600'}`}>Try:</span>
                                            <p className={`text-sm ${isDarkTheme ? 'text-zinc-200' : 'text-gray-800'}`}>"{ex.better}"</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function FeedbackReport({ feedbackData, onReset, isDarkTheme = true }: FeedbackReportProps) {
    const [expandedComponents, setExpandedComponents] = useState<Set<string>>(new Set());

    // Merge consecutive transcript messages from the same speaker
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

    const toggleComponent = (id: string) => {
        setExpandedComponents(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const expandAll = () => {
        if (feedbackData.eq_components) {
            setExpandedComponents(new Set(feedbackData.eq_components.map(c => c.id)));
        }
    };

    const collapseAll = () => {
        setExpandedComponents(new Set());
    };

    // Calculate average score
    const averageScore = feedbackData.eq_components && feedbackData.eq_components.length > 0
        ? (feedbackData.eq_components.reduce((sum, c) => sum + c.score, 0) / feedbackData.eq_components.length).toFixed(1)
        : "0";

    return (
        <main className={`flex min-h-screen flex-col items-center p-4 md:p-8 font-sans ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className="w-full max-w-3xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-[#d4a853] mb-2" style={{ fontFamily: 'Georgia, serif' }}>
                        Session Analysis
                    </h1>
                    <div className="flex items-center justify-center gap-4">
                        <div className={`px-4 py-2 rounded-full ${isDarkTheme ? 'bg-[#12121e]' : 'bg-white border border-gray-200'}`}>
                            <span className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-500'}`}>Overall: </span>
                            <span className="text-xl font-bold text-[#d4a853]">{averageScore}</span>
                            <span className={`text-sm ${isDarkTheme ? 'text-zinc-500' : 'text-gray-400'}`}>/5</span>
                        </div>
                        <div className={`text-sm ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                            {feedbackData.eq_components?.length || 0} EQ dimensions evaluated
                        </div>
                    </div>
                </div>

                {/* Expand/Collapse Controls */}
                <div className="flex justify-end gap-2 mb-4">
                    <button
                        onClick={expandAll}
                        className={`text-xs px-3 py-1 rounded-full cursor-pointer transition-colors ${isDarkTheme ? 'bg-[#1a1a28] text-zinc-400 hover:text-white' : 'bg-gray-100 text-gray-600 hover:text-gray-900'}`}
                    >
                        Expand All
                    </button>
                    <button
                        onClick={collapseAll}
                        className={`text-xs px-3 py-1 rounded-full cursor-pointer transition-colors ${isDarkTheme ? 'bg-[#1a1a28] text-zinc-400 hover:text-white' : 'bg-gray-100 text-gray-600 hover:text-gray-900'}`}
                    >
                        Collapse All
                    </button>
                </div>

                {/* EQ Component Cards */}
                <div className="space-y-3 mb-8">
                    {feedbackData.eq_components?.map((component) => (
                        <EQComponentCard
                            key={component.id}
                            component={component}
                            isDarkTheme={isDarkTheme}
                            isExpanded={expandedComponents.has(component.id)}
                            onToggle={() => toggleComponent(component.id)}
                        />
                    ))}
                </div>

                {/* Conversation Transcript */}
                {mergedTranscript.length > 0 && (
                    <div className={`rounded-2xl p-6 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200'}`}>
                        <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                            <span>💬</span> Conversation Transcript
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
                                    <p className={`text-[10px] uppercase mb-1 ${msg.role === 'user' ? 'text-blue-400' : 'text-[#d4a853]'}`}>
                                        {msg.role === 'user' ? 'You' : 'AI'}
                                    </p>
                                    <p className={isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}>{msg.content}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Action Button */}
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
