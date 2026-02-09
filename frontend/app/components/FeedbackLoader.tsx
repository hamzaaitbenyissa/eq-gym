"use client";

import { useState, useEffect } from "react";

// Curated EQ micro-advice - practical, psychologically grounded coaching tips
const EQ_INSIGHTS = [
    {
        tip: "Pause before responding to emotional statements. The 3-second rule gives your prefrontal cortex time to engage.",
        category: "Self-Regulation"
    },
    {
        tip: "Name your emotion silently before speaking. 'I notice I'm feeling frustrated' reduces emotional intensity by 30%.",
        category: "Self-Awareness"
    },
    {
        tip: "Mirror the other person's pace. Fast talkers feel heard when you match their rhythm, then gradually slow down.",
        category: "Social Skills"
    },
    {
        tip: "Replace 'but' with 'and' in difficult conversations. 'I understand AND I need...' validates without dismissing.",
        category: "Communication"
    },
    {
        tip: "Ask 'What's the outcome I want?' before any hard conversation. Most conflicts happen without a clear goal.",
        category: "Motivation"
    },
    {
        tip: "Lower your voice when tensions rise. Calm tone is contagious and signals that you're in control.",
        category: "Self-Regulation"
    },
    {
        tip: "Acknowledge before you argue. 'I can see why you'd feel that way' costs nothing and opens doors.",
        category: "Empathy"
    },
    {
        tip: "Focus on interests, not positions. Behind every demand is an unmet need waiting to be addressed.",
        category: "Conflict Resolution"
    },
    {
        tip: "Use 'I' statements under pressure. 'I feel concerned when...' is harder to argue with than 'You always...'",
        category: "Assertiveness"
    },
    {
        tip: "Check your body language. Uncrossed arms and open posture signal safety to the other person's amygdala.",
        category: "Social Skills"
    },
    {
        tip: "Silence is a tool, not a void. Strategic pauses signal confidence and give others space to think.",
        category: "Communication"
    },
    {
        tip: "Separate the person from the problem. 'This situation is frustrating' is easier to solve than 'You are frustrating.'",
        category: "Empathy"
    },
    {
        tip: "Notice your breathing pattern. Shallow breathing triggers fight-or-flight. Deep exhales activate calm.",
        category: "Self-Regulation"
    },
    {
        tip: "Clarify before you respond. 'Help me understand what you mean by...' prevents 80% of misunderstandings.",
        category: "Active Listening"
    },
    {
        tip: "End difficult conversations with the relationship in mind. Win the point, lose the person - that's not winning.",
        category: "Social Skills"
    }
];

interface FeedbackLoaderProps {
    isDarkTheme?: boolean;
}

export default function FeedbackLoader({ isDarkTheme = true }: FeedbackLoaderProps) {
    const [currentInsight, setCurrentInsight] = useState(() =>
        EQ_INSIGHTS[Math.floor(Math.random() * EQ_INSIGHTS.length)]
    );
    const [fadeIn, setFadeIn] = useState(true);

    // Rotate insights every 6 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            setFadeIn(false);

            // After fade out, change insight and fade in
            setTimeout(() => {
                setCurrentInsight(
                    EQ_INSIGHTS[Math.floor(Math.random() * EQ_INSIGHTS.length)]
                );
                setFadeIn(true);
            }, 400);
        }, 6000);

        return () => clearInterval(interval);
    }, []);

    return (
        <main className={`min-h-screen flex items-center justify-center p-6 ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className="max-w-lg w-full text-center">
                {/* Animated thinking indicator */}
                <div className="relative mb-8">
                    {/* Outer pulsing ring */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className={`w-24 h-24 rounded-full animate-ping opacity-20 ${isDarkTheme ? 'bg-[#d4a853]' : 'bg-amber-400'}`} />
                    </div>

                    {/* Middle breathing ring */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div
                            className={`w-20 h-20 rounded-full border-2 ${isDarkTheme ? 'border-[#d4a853]/40' : 'border-amber-400/50'}`}
                            style={{
                                animation: 'breathe 3s ease-in-out infinite'
                            }}
                        />
                    </div>

                    {/* Inner rotating dots */}
                    <div className="relative w-24 h-24 mx-auto">
                        <div
                            className="absolute inset-0"
                            style={{ animation: 'spin 4s linear infinite' }}
                        >
                            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                                <div
                                    key={i}
                                    className="absolute w-2.5 h-2.5 rounded-full bg-[#d4a853]"
                                    style={{
                                        top: '50%',
                                        left: '50%',
                                        transform: `rotate(${deg}deg) translateY(-36px) translateX(-50%)`,
                                        opacity: 0.3 + (i * 0.1)
                                    }}
                                />
                            ))}
                        </div>

                        {/* Center brain icon */}
                        <div className={`absolute inset-0 flex items-center justify-center ${isDarkTheme ? 'text-[#d4a853]' : 'text-amber-500'}`}>
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Status text */}
                <h2 className="text-2xl font-bold text-[#d4a853] mb-2" style={{ fontFamily: 'Georgia, serif' }}>
                    Analyzing Your Session
                </h2>
                <p className={`text-sm mb-8 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                    AI is reviewing your conversation for emotional intelligence patterns
                </p>

                {/* EQ Insight Card */}
                <div
                    className={`transition-all duration-400 ${fadeIn ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                >
                    <div className={`p-6 rounded-2xl ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                        {/* Category badge */}
                        <span className={`inline-block text-[10px] uppercase tracking-wider px-3 py-1 rounded-full mb-4 ${isDarkTheme ? 'bg-[#d4a853]/20 text-[#d4a853]' : 'bg-amber-100 text-amber-700'}`}>
                            💡 {currentInsight.category}
                        </span>

                        {/* Tip text */}
                        <p className={`text-base leading-relaxed ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                            {currentInsight.tip}
                        </p>
                    </div>
                </div>

                {/* Progress dots */}
                <div className="flex justify-center gap-1.5 mt-6">
                    {[0, 1, 2].map((i) => (
                        <div
                            key={i}
                            className={`w-1.5 h-1.5 rounded-full ${isDarkTheme ? 'bg-[#d4a853]' : 'bg-amber-400'}`}
                            style={{
                                animation: `pulse 1.5s ease-in-out ${i * 0.2}s infinite`
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Global styles for animations */}
            <style jsx>{`
                @keyframes breathe {
                    0%, 100% { transform: scale(1); opacity: 0.4; }
                    50% { transform: scale(1.1); opacity: 0.7; }
                }
                @keyframes pulse {
                    0%, 100% { opacity: 0.3; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.3); }
                }
            `}</style>
        </main>
    );
}
