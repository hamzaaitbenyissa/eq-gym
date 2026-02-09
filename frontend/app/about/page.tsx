"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

export default function AboutPage() {
    const [isDarkTheme, setIsDarkTheme] = useState(true);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            setIsDarkTheme(false);
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = !isDarkTheme;
        setIsDarkTheme(newTheme);
        localStorage.setItem('theme', newTheme ? 'dark' : 'light');
    };

    return (
        <main className={`min-h-screen ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
            {/* Navigation */}
            <nav className={`sticky top-0 z-50 backdrop-blur-md border-b ${isDarkTheme ? 'bg-[#0a0a0f]/80 border-[#1a1a28]' : 'bg-white/80 border-gray-200'}`}>
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                    <Link href="/" className="text-2xl font-bold text-[#d4a853] hover:opacity-80 transition-opacity" style={{ fontFamily: 'Georgia, serif' }}>
                        EQ Gym
                    </Link>
                    <div className="flex items-center gap-4">
                        <Link
                            href="/"
                            className={`text-sm font-medium transition-colors ${isDarkTheme ? 'text-zinc-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
                        >
                            Practice
                        </Link>
                        <button
                            onClick={toggleTheme}
                            className={`p-2 rounded-lg transition-colors ${isDarkTheme ? 'bg-[#1a1a28] hover:bg-[#252538] text-amber-400' : 'bg-gray-100 hover:bg-gray-200 text-amber-600'}`}
                        >
                            {isDarkTheme ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <div className="max-w-4xl mx-auto px-6 py-16">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-bold text-[#d4a853] mb-4" style={{ fontFamily: 'Georgia, serif' }}>
                        Train Your Emotional Intelligence
                    </h1>
                    <p className={`text-xl ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                        Practice difficult conversations in a safe, AI-powered environment
                    </p>
                </div>

                {/* What is EQ Gym */}
                <section className={`rounded-2xl p-8 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                    <h2 className="text-2xl font-semibold text-[#d4a853] mb-4 flex items-center gap-3">
                        <span className="text-3xl">🎯</span> What is EQ Gym?
                    </h2>
                    <p className={`leading-relaxed ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                        EQ Gym is your personal <strong>flight simulator for difficult conversations</strong>. Just like pilots practice in simulators before flying real planes, EQ Gym lets you practice challenging social situations before facing them in real life.
                    </p>
                    <p className={`mt-4 leading-relaxed ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                        Using advanced AI voice technology, you can have realistic practice conversations with AI characters that respond naturally to what you say and <em>how you say it</em>.
                    </p>
                </section>

                {/* The Problem We Solve */}
                <section className={`rounded-2xl p-8 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                    <h2 className="text-2xl font-semibold text-[#d4a853] mb-4 flex items-center gap-3">
                        <span className="text-3xl">💡</span> The Problem We Solve
                    </h2>
                    <p className={`leading-relaxed ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                        Have you ever frozen up during an important conversation? Struggled to find the right words when talking to an angry customer, negotiating your salary, or having a difficult discussion with a family member?
                    </p>
                    <p className={`mt-4 leading-relaxed ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                        The truth is, <strong>emotional intelligence can be trained</strong> - but most people never get the practice they need. EQ Gym gives you that practice in a completely safe environment where you can make mistakes, learn, and improve without any real-world consequences.
                    </p>
                </section>

                {/* How It Works */}
                <section className={`rounded-2xl p-8 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                    <h2 className="text-2xl font-semibold text-[#d4a853] mb-4 flex items-center gap-3">
                        <span className="text-3xl">⚡</span> How It Works
                    </h2>
                    <div className="space-y-4">
                        <div className={`flex gap-4 items-start p-4 rounded-xl ${isDarkTheme ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
                            <span className="text-2xl">1️⃣</span>
                            <div>
                                <h3 className={`font-semibold mb-1 ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>Choose a Scenario</h3>
                                <p className={isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}>Pick from 50+ real-world situations across workplace, customer service, relationships, and more.</p>
                            </div>
                        </div>
                        <div className={`flex gap-4 items-start p-4 rounded-xl ${isDarkTheme ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
                            <span className="text-2xl">2️⃣</span>
                            <div>
                                <h3 className={`font-semibold mb-1 ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>Start the Conversation</h3>
                                <p className={isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}>Speak naturally with the AI. It listens to your words and tone, responding in real-time.</p>
                            </div>
                        </div>
                        <div className={`flex gap-4 items-start p-4 rounded-xl ${isDarkTheme ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
                            <span className="text-2xl">3️⃣</span>
                            <div>
                                <h3 className={`font-semibold mb-1 ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>Get AI Feedback</h3>
                                <p className={isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}>After each session, receive detailed analysis of your performance with specific tips to improve.</p>
                                <Link
                                    href="/example-feedback"
                                    className="inline-flex items-center gap-2 mt-3 text-sm font-medium text-[#d4a853] hover:text-[#e8c97a] transition-colors"
                                >
                                    <span>👀</span> See an example feedback report →
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Tips for Best Results */}
                <section className={`rounded-2xl p-8 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                    <h2 className="text-2xl font-semibold text-[#d4a853] mb-4 flex items-center gap-3">
                        <span className="text-3xl">🚀</span> Tips for Best Results
                    </h2>
                    <ul className={`space-y-3 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>
                        <li className="flex gap-3">
                            <span className="text-[#d4a853]">✓</span>
                            <span><strong>Use headphones</strong> for better audio quality and to hear the AI clearly.</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-[#d4a853]">✓</span>
                            <span><strong>Find a quiet space</strong> so the AI can understand you without background noise.</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-[#d4a853]">✓</span>
                            <span><strong>Speak naturally</strong> - don&apos;t worry about being perfect. This is practice!</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-[#d4a853]">✓</span>
                            <span><strong>Practice the same scenario multiple times</strong> to build muscle memory for difficult situations.</span>
                        </li>
                        <li className="flex gap-3">
                            <span className="text-[#d4a853]">✓</span>
                            <span><strong>Review your feedback</strong> carefully and try implementing suggestions in your next session.</span>
                        </li>
                    </ul>
                </section>

                {/* Built With - Technology Showcase */}
                <section className={`rounded-2xl p-8 mb-8 ${isDarkTheme ? 'bg-[#12121e] border border-[#252535]' : 'bg-white border border-gray-200 shadow-sm'}`}>
                    <h2 className="text-2xl font-semibold text-[#d4a853] mb-6 flex items-center gap-3">
                        <span className="text-3xl">⚙️</span> Built With
                    </h2>

                    {/* Hero Technologies */}
                    <div className="grid md:grid-cols-2 gap-4 mb-6">
                        {/* Gemini 3 */}
                        <div className={`p-5 rounded-xl ${isDarkTheme ? 'bg-gradient-to-br from-[#1a1a28] to-[#12121e] border border-[#252535]' : 'bg-gradient-to-br from-blue-50 to-white border border-blue-100'}`}>
                            <div className="flex items-center gap-3 mb-3">
                                <span className="text-3xl">🧠</span>
                                <div>
                                    <h3 className={`font-bold text-lg ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>Gemini 3</h3>
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${isDarkTheme ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>Core AI</span>
                                </div>
                            </div>
                            <p className={`text-sm leading-relaxed ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                                Powers all AI capabilities in EQ Gym:
                            </p>
                            <ul className={`mt-2 space-y-1 text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> Real-time voice conversations via Gemini Live API</li>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> Scenario generation from natural language</li>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> Deep EQ feedback analysis post-session</li>
                            </ul>
                        </div>

                        {/* AntiGravity */}
                        <div className={`p-5 rounded-xl ${isDarkTheme ? 'bg-gradient-to-br from-[#1a1a28] to-[#12121e] border border-[#252535]' : 'bg-gradient-to-br from-purple-50 to-white border border-purple-100'}`}>
                            <div className="flex items-center gap-3 mb-3">
                                <span className="text-3xl">🚀</span>
                                <div>
                                    <h3 className={`font-bold text-lg ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>AntiGravity</h3>
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${isDarkTheme ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>Development</span>
                                </div>
                            </div>
                            <p className={`text-sm leading-relaxed ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                                AI-powered coding assistant used to build this entire application:
                            </p>
                            <ul className={`mt-2 space-y-1 text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> Full-stack development & architecture</li>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> Real-time WebSocket implementation</li>
                                <li className="flex gap-2"><span className="text-[#d4a853]">•</span> UI/UX design & component creation</li>
                            </ul>
                        </div>
                    </div>

                    {/* Full Stack */}
                    <h3 className={`font-semibold mb-4 ${isDarkTheme ? 'text-zinc-300' : 'text-gray-700'}`}>Full Technology Stack</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                            { name: "Next.js 16", desc: "React framework", icon: "▲" },
                            { name: "FastAPI", desc: "Python backend", icon: "⚡" },
                            { name: "TypeScript", desc: "Type safety", icon: "📘" },
                            { name: "Tailwind CSS", desc: "Styling", icon: "🎨" },
                            { name: "Web Audio API", desc: "Audio capture", icon: "🎤" },
                            { name: "WebSockets", desc: "Real-time comms", icon: "🔌" },
                            { name: "Vertex AI", desc: "Cloud platform", icon: "☁️" },
                            { name: "jsPDF", desc: "PDF export", icon: "📄" },
                        ].map((tech) => (
                            <div
                                key={tech.name}
                                className={`p-3 rounded-lg text-center ${isDarkTheme ? 'bg-[#0a0a0f] border border-[#1a1a28]' : 'bg-gray-50 border border-gray-100'}`}
                            >
                                <span className="text-xl">{tech.icon}</span>
                                <div className={`text-sm font-medium mt-1 ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>{tech.name}</div>
                                <div className={`text-xs ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>{tech.desc}</div>
                            </div>
                        ))}
                    </div>

                    {/* Architecture note */}
                    <div className={`mt-6 p-4 rounded-lg ${isDarkTheme ? 'bg-[#0a0a0f] border border-[#1a1a28]' : 'bg-gray-50 border border-gray-100'}`}>
                        <p className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                            <strong className="text-[#d4a853]">Architecture:</strong> The frontend captures audio at native sample rate, streams it via WebSocket to a FastAPI backend, which bridges to Gemini Live API for real-time voice AI.
                            Post-session, Gemini 3 analyzes the transcript for personalized EQ coaching feedback.
                        </p>
                    </div>
                </section>

                {/* CTA */}
                <div className="text-center py-8">
                    <Link
                        href="/"
                        className="inline-block px-8 py-4 bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] text-[#0a0a0f] rounded-full font-bold text-lg transition-all transform hover:scale-105"
                    >
                        Start Practicing Now
                    </Link>
                    <p className={`mt-4 text-sm ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                        No account required. Just pick a scenario and start talking.
                    </p>
                </div>
            </div>

            {/* Footer */}
            <footer className={`border-t py-8 ${isDarkTheme ? 'border-[#1a1a28]' : 'border-gray-200'}`}>
                <div className="max-w-4xl mx-auto px-6 text-center">
                    <p className={`text-sm ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                        EQ Gym — Train your emotional intelligence, one conversation at a time.
                    </p>
                </div>
            </footer>
        </main>
    );
}
