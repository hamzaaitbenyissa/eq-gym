"use client";

import { useState } from "react";
import { Scenario } from "../types";

interface ScenarioGeneratorProps {
    onGenerate: (scenario: Scenario) => void;
    isDarkTheme?: boolean;
}

export default function ScenarioGenerator({ onGenerate, isDarkTheme = true }: ScenarioGeneratorProps) {
    const [description, setDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(false);

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    const handleGenerate = async () => {
        if (description.trim().length < 10) {
            setError("Please describe your situation in more detail (at least 10 characters)");
            return;
        }

        setIsGenerating(true);
        setError(null);

        try {
            const response = await fetch(`${API_BASE_URL}/generate-scenario`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ description: description.trim() }),
            });

            const data = await response.json();

            if (data.error) {
                setError(data.error);
            } else if (data.scenario) {
                onGenerate(data.scenario);
                setDescription("");
                setIsExpanded(false);
            }
        } catch (err) {
            setError("Failed to connect to server. Please try again.");
            console.error("Scenario generation error:", err);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className={`rounded-2xl border overflow-hidden transition-all ${isDarkTheme ? 'bg-[#12121e] border-[#252535]' : 'bg-white border-gray-200'
            }`}>
            {/* Header - Always visible */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className={`w-full p-4 flex items-center justify-between cursor-pointer transition-colors ${isDarkTheme ? 'hover:bg-[#1a1a28]' : 'hover:bg-gray-50'
                    }`}
            >
                <div className="flex items-center gap-3">
                    <span className="text-2xl">✨</span>
                    <div className="text-left">
                        <h3 className={`font-semibold ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                            Create Custom Scenario
                        </h3>
                        <p className={`text-sm ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                            Describe your situation and AI will generate a practice scenario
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
                <div className={`p-4 pt-0 border-t ${isDarkTheme ? 'border-[#252535]' : 'border-gray-200'}`}>
                    <div className="pt-4">
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Example: I'm a student and my professor accused me of plagiarism unfairly. I need to defend myself calmly while the professor is already upset..."
                            rows={3}
                            disabled={isGenerating}
                            className={`w-full p-3 rounded-xl border resize-none transition-colors ${isDarkTheme
                                    ? 'bg-[#0a0a0f] border-[#252535] text-white placeholder:text-zinc-600 focus:border-[#d4a853]'
                                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-amber-400'
                                } focus:outline-none disabled:opacity-50`}
                        />

                        {error && (
                            <p className="text-red-400 text-sm mt-2">{error}</p>
                        )}

                        <button
                            onClick={handleGenerate}
                            disabled={isGenerating || description.trim().length < 10}
                            className={`mt-3 w-full py-3 rounded-xl font-medium transition-all ${isGenerating || description.trim().length < 10
                                    ? isDarkTheme
                                        ? 'bg-[#1a1a28] text-zinc-600 cursor-not-allowed'
                                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-[#d4a853] to-[#b8923a] text-[#0a0a0f] hover:from-[#e8c97a] hover:to-[#d4a853] cursor-pointer'
                                }`}
                        >
                            {isGenerating ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Generating with AI...
                                </span>
                            ) : (
                                "Generate Scenario"
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
