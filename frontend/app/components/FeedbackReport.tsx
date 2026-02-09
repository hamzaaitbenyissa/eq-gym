"use client";

import { useState, useMemo, useCallback } from "react";
import { FeedbackData, EQComponent } from "../types";
import jsPDF from "jspdf";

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
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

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

    // Generate PDF directly (no html2canvas)
    const downloadPdf = useCallback(async () => {
        if (isGeneratingPdf) return;
        setIsGeneratingPdf(true);

        try {
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const margin = 15;
            const contentWidth = pageWidth - margin * 2;
            let y = 20;

            // Helper function to add wrapped text
            const addWrappedText = (text: string, x: number, startY: number, maxWidth: number, lineHeight: number = 5): number => {
                const lines = pdf.splitTextToSize(text, maxWidth);
                for (const line of lines) {
                    if (startY > 270) {
                        pdf.addPage();
                        startY = 20;
                    }
                    pdf.text(line, x, startY);
                    startY += lineHeight;
                }
                return startY;
            };

            // Title
            pdf.setFontSize(24);
            pdf.setTextColor(212, 168, 83); // Gold color
            pdf.text('EQ Gym - Session Analysis', margin, y);
            y += 15;

            // Overall Score
            pdf.setFontSize(14);
            pdf.setTextColor(100, 100, 100);
            pdf.text(`Overall Score: ${averageScore}/5`, margin, y);
            y += 5;
            pdf.text(`${feedbackData.eq_components?.length || 0} EQ dimensions evaluated`, margin, y);
            y += 10;

            // Date
            const date = new Date().toLocaleDateString();
            pdf.setFontSize(10);
            pdf.text(`Generated: ${date}`, margin, y);
            y += 15;

            // EQ Components
            for (const component of feedbackData.eq_components || []) {
                // Check for page break
                if (y > 250) {
                    pdf.addPage();
                    y = 20;
                }

                // Component Header
                pdf.setFontSize(16);
                pdf.setTextColor(212, 168, 83);
                pdf.text(`${component.name} - ${component.score}/5`, margin, y);
                y += 8;

                // Why it matters
                pdf.setFontSize(10);
                pdf.setTextColor(80, 80, 80);
                pdf.setFont('helvetica', 'italic');
                y = addWrappedText(component.why_it_matters, margin, y, contentWidth);
                pdf.setFont('helvetica', 'normal');
                y += 5;

                // Strengths
                pdf.setFontSize(11);
                pdf.setTextColor(34, 197, 94); // Green
                pdf.text('Strengths:', margin, y);
                y += 5;
                pdf.setFontSize(10);
                pdf.setTextColor(60, 60, 60);
                for (const strength of component.strengths) {
                    y = addWrappedText(`• ${strength}`, margin + 3, y, contentWidth - 3);
                }
                y += 3;

                // Weaknesses
                pdf.setFontSize(11);
                pdf.setTextColor(245, 158, 11); // Amber
                pdf.text('Areas to Improve:', margin, y);
                y += 5;
                pdf.setFontSize(10);
                pdf.setTextColor(60, 60, 60);
                for (const weakness of component.weaknesses) {
                    y = addWrappedText(`• ${weakness}`, margin + 3, y, contentWidth - 3);
                }
                y += 3;

                // Tips
                pdf.setFontSize(11);
                pdf.setTextColor(59, 130, 246); // Blue
                pdf.text('Actionable Tips:', margin, y);
                y += 5;
                pdf.setFontSize(10);
                pdf.setTextColor(60, 60, 60);
                component.improvement_tips.forEach((tip, i) => {
                    y = addWrappedText(`${i + 1}. ${tip}`, margin + 3, y, contentWidth - 3);
                });
                y += 3;

                // Improved Examples
                pdf.setFontSize(11);
                pdf.setTextColor(147, 51, 234); // Purple
                pdf.text('Better Ways to Say It:', margin, y);
                y += 5;
                for (const example of component.improved_examples) {
                    if (y > 250) {
                        pdf.addPage();
                        y = 20;
                    }
                    pdf.setFontSize(9);
                    pdf.setTextColor(147, 51, 234);
                    pdf.text(`[${example.focus}]`, margin + 3, y);
                    y += 4;
                    pdf.setTextColor(180, 50, 50);
                    pdf.setFont('helvetica', 'italic');
                    y = addWrappedText(`Instead of: "${example.original}"`, margin + 3, y, contentWidth - 6, 4);
                    pdf.setTextColor(34, 150, 94);
                    y = addWrappedText(`Try: "${example.better}"`, margin + 3, y, contentWidth - 6, 4);
                    pdf.setFont('helvetica', 'normal');
                    y += 3;
                }

                y += 10; // Space between components
            }

            // Transcript section
            if (mergedTranscript.length > 0) {
                if (y > 200) {
                    pdf.addPage();
                    y = 20;
                }

                pdf.setFontSize(14);
                pdf.setTextColor(212, 168, 83);
                pdf.text('Conversation Transcript', margin, y);
                y += 8;

                pdf.setFontSize(9);
                for (const msg of mergedTranscript) {
                    if (y > 270) {
                        pdf.addPage();
                        y = 20;
                    }
                    pdf.setTextColor(msg.role === 'user' ? 59 : 212, msg.role === 'user' ? 130 : 168, msg.role === 'user' ? 246 : 83);
                    pdf.text(msg.role === 'user' ? 'You:' : 'AI:', margin, y);
                    pdf.setTextColor(80, 80, 80);
                    y = addWrappedText(msg.content, margin + 15, y, contentWidth - 15, 4);
                    y += 3;
                }
            }

            // Save PDF
            const dateStr = new Date().toISOString().split('T')[0];
            pdf.save(`eq-gym-feedback-${dateStr}.pdf`);
        } catch (error) {
            console.error('Failed to generate PDF:', error);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            setIsGeneratingPdf(false);
        }
    }, [feedbackData.eq_components, averageScore, mergedTranscript, isGeneratingPdf]);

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

                {/* Action Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={downloadPdf}
                        disabled={isGeneratingPdf}
                        className={`flex-1 py-4 rounded-full font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${isDarkTheme ? 'bg-[#1a1a28] text-[#d4a853] hover:bg-[#252535]' : 'bg-gray-200 text-amber-700 hover:bg-gray-300'} ${isGeneratingPdf ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {isGeneratingPdf ? (
                            <>
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Generating PDF...
                            </>
                        ) : (
                            <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                Download PDF
                            </>
                        )}
                    </button>
                    <button
                        onClick={onReset}
                        className="flex-1 py-4 bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] text-[#0a0a0f] rounded-full font-bold transition-all transform hover:scale-[1.02] cursor-pointer"
                    >
                        Start New Session
                    </button>
                </div>
            </div>
        </main>
    );
}
