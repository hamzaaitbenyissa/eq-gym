"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import FeedbackReport from "../components/FeedbackReport";
import { FeedbackData } from "../types";

// Sample feedback data demonstrating the new dynamic EQ structure
const sampleFeedbackData: FeedbackData = {
    eq_components: [
        {
            id: "assertiveness",
            name: "Assertiveness",
            score: 3,
            why_it_matters: "In salary negotiations, assertiveness determines whether you can advocate for your worth without backing down when challenged.",
            strengths: [
                "You clearly stated your request for a raise at the start",
                "You mentioned specific achievements to support your case"
            ],
            weaknesses: [
                "You softened your position when the manager pushed back",
                "Used hedging language like 'I think' and 'maybe' which weakened your stance"
            ],
            improvement_tips: [
                "Replace 'I think I deserve' with 'Based on my contributions, I'm requesting'",
                "Prepare 3 specific data points about your impact before the conversation",
                "Practice the 'broken record' technique - calmly repeat your key point when deflected"
            ],
            improved_examples: [
                {
                    original: "I think I deserve a raise because I've been working really hard.",
                    better: "Based on my performance this quarter, including leading the cloud migration that saved $50K annually, I'm requesting a 15% salary adjustment.",
                    focus: "Data-backed assertion"
                },
                {
                    original: "Well, maybe we could discuss it later...",
                    better: "I understand timing concerns. I'd like to schedule a follow-up next week to continue this discussion.",
                    focus: "Maintaining momentum"
                },
                {
                    original: "I guess that makes sense...",
                    better: "I hear your perspective. My request remains based on my contributions and market rate for this role.",
                    focus: "Standing firm politely"
                }
            ]
        },
        {
            id: "composure",
            name: "Composure",
            score: 4,
            why_it_matters: "When your manager is dismissive or challenges you, maintaining composure prevents emotional reactions that could derail the negotiation.",
            strengths: [
                "You stayed calm when the manager mentioned budget constraints",
                "Your tone remained professional throughout the conversation",
                "You didn't react defensively to the initial dismissive response"
            ],
            weaknesses: [
                "Voice pitch rose slightly when challenged about timing",
                "Spoke faster toward the end, suggesting building anxiety"
            ],
            improvement_tips: [
                "Take a 2-second pause before responding to any challenging statement",
                "Practice box breathing (4-4-4-4) before difficult conversations",
                "Keep water nearby and take a sip if you feel tension rising"
            ],
            improved_examples: [
                {
                    original: "But I've been here for three years and I think—",
                    better: "[Pause] I appreciate you sharing that context. My request is based on three years of documented contributions.",
                    focus: "Strategic pause"
                },
                {
                    original: "That's not fair, I've done so much!",
                    better: "I understand this is a significant request. Let me walk you through the specific value I've added.",
                    focus: "Emotional reset"
                },
                {
                    original: "Fine, I guess we'll talk later then.",
                    better: "Thank you for your time today. I'll send a follow-up email with the specifics we discussed.",
                    focus: "Professional close"
                }
            ]
        },
        {
            id: "communication_clarity",
            name: "Communication Clarity",
            score: 3,
            why_it_matters: "Clear communication ensures your message lands without ambiguity, making it easier for decision-makers to understand and act on your request.",
            strengths: [
                "You stated your purpose for the meeting clearly at the start",
                "You provided context about your role and contributions"
            ],
            weaknesses: [
                "Some sentences were too long and complex",
                "Key points got buried within longer explanations",
                "Could have structured your ask more memorably"
            ],
            improvement_tips: [
                "Use the 'headline first' approach - state your main point, then support it",
                "Limit explanations to 2 sentences before pausing for acknowledgment",
                "Prepare a one-sentence summary of your request to repeat if needed"
            ],
            improved_examples: [
                {
                    original: "I wanted to talk about, you know, how things have been going and about the work I've been doing and how I feel like compensation-wise there might be room for some adjustment based on everything.",
                    better: "I'm here to discuss a salary adjustment. Based on my contributions this year, I'm requesting a 15% increase.",
                    focus: "Headline-first structure"
                },
                {
                    original: "There were a lot of things I did, like the presentation for the client and also the report for Q2 and then that project with the engineering team where we fixed the issue...",
                    better: "Three key contributions: the client presentation that closed a $200K deal, the Q2 report that executive praised, and leading the engineering fix that reduced downtime by 40%.",
                    focus: "Numbered specifics"
                },
                {
                    original: "So basically what I'm hoping for is maybe a bit more money if possible.",
                    better: "My request is a 15% increase, bringing my salary to $X, aligned with market rate for this role and my performance.",
                    focus: "Specific ask"
                }
            ]
        },
        {
            id: "active_listening",
            name: "Active Listening",
            score: 4,
            why_it_matters: "Active listening helps you pick up on concerns or openings that can inform your response and show the other person you value their perspective.",
            strengths: [
                "You acknowledged the manager's concern about timing",
                "You picked up on the budget constraint and addressed it",
                "You asked clarifying questions when unclear"
            ],
            weaknesses: [
                "Missed an opportunity when the manager mentioned 'other ways to reward'",
                "Occasionally interrupted before they finished their thought"
            ],
            improvement_tips: [
                "Count to 2 after they stop speaking before you respond",
                "Paraphrase what you heard: 'So what I'm hearing is...'",
                "Listen for 'yes, but' statements which often contain hidden openings"
            ],
            improved_examples: [
                {
                    original: "But I need the raise now—",
                    better: "I hear that timing is a concern. Can you tell me more about what would need to happen for this to be the right time?",
                    focus: "Exploring concerns"
                },
                {
                    original: "Right, so anyway, about my raise...",
                    better: "You mentioned 'other ways to reward performance' - could you share what options might be available?",
                    focus: "Following up on hints"
                },
                {
                    original: "I understand.",
                    better: "Let me make sure I understand correctly: you're saying the formal process is in Q3, but there may be flexibility on the bonus structure?",
                    focus: "Confirming understanding"
                }
            ]
        }
    ],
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
                <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${isDarkTheme ? 'bg-[#d4a853]/20 text-[#d4a853]' : 'bg-amber-100 text-amber-700'}`}>
                            Example
                        </span>
                        <span className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                            Sample feedback from a salary negotiation session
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
