"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import FeedbackReport from "../components/FeedbackReport";
import { FeedbackData } from "../types";

// Sample feedback data demonstrating the app's capabilities
const sampleFeedbackData: FeedbackData = {
    scores: {
        empathy: 4,
        clarity: 3,
        assertiveness: 3,
        emotional_control: 4,
    },
    strengths: [
        "You maintained a calm and professional tone throughout the conversation",
        "Good use of specific examples when explaining your accomplishments",
        "You listened actively and responded to the manager's concerns",
        "Strong opening statement that set a positive tone for the negotiation",
    ],
    improvements: [
        "Consider pausing more before responding to give yourself time to think",
        "Try to use more 'I' statements instead of 'you' statements when expressing concerns",
        "Practice quantifying your achievements with specific numbers and metrics",
        "Work on transitioning smoothly between topics during the conversation",
    ],
    rewrite: {
        original: "I think I deserve a raise because I've been working really hard.",
        better: "Based on my performance this year, including leading the Q3 project that increased revenue by 15%, I'd like to discuss adjusting my compensation to reflect my contributions.",
    },
    transcript: [
        { role: "model", content: "Good morning. I've been reviewing your request for a meeting. What would you like to discuss?" },
        { role: "user", content: "Thank you for meeting with me. I wanted to discuss my compensation and the value I've been bringing to the team." },
        { role: "model", content: "I see. Well, you know the company has had a challenging year. What makes you think now is a good time for this conversation?" },
        { role: "user", content: "I understand the challenges, but I believe my contributions have directly helped address them. I led the Q3 project that brought in significant new revenue for the department." },
        { role: "model", content: "That project did go well. However, salary increases are typically handled during annual reviews. Why should we make an exception?" },
        { role: "user", content: "I appreciate that there's a standard process. Given my track record and the market rate for my role, I was hoping we could have an open discussion about my growth here." },
    ],
};

export default function ExampleFeedbackPage() {
    const [isDarkTheme, setIsDarkTheme] = useState(true);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            setIsDarkTheme(false);
        }
    }, []);

    return (
        <div className={`min-h-screen ${isDarkTheme ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
            {/* Back to About Banner */}
            <div className={`sticky top-0 z-50 border-b ${isDarkTheme ? 'bg-[#0a0a0f]/90 border-[#1a1a28]' : 'bg-white/90 border-gray-200'} backdrop-blur-md`}>
                <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${isDarkTheme ? 'bg-[#d4a853]/20 text-[#d4a853]' : 'bg-amber-100 text-amber-700'}`}>
                            Example
                        </span>
                        <span className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                            This is a sample feedback report
                        </span>
                    </div>
                    <Link
                        href="/about"
                        className={`text-sm font-medium transition-colors ${isDarkTheme ? 'text-[#d4a853] hover:text-[#e8c97a]' : 'text-amber-600 hover:text-amber-700'}`}
                    >
                        ← Back to About
                    </Link>
                </div>
            </div>

            {/* Feedback Report */}
            <FeedbackReport
                feedbackData={sampleFeedbackData}
                onReset={() => window.location.href = '/about'}
                isDarkTheme={isDarkTheme}
            />
        </div>
    );
}
