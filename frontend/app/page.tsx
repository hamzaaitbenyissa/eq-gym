"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { TranscriptMessage, FeedbackData, Scenario, Voice, Category, UserGender } from "./types";
import FeedbackReport from "./components/FeedbackReport";
import FeedbackLoader from "./components/FeedbackLoader";
import VoiceSelector from "./components/VoiceSelector";
import ScenarioGrid from "./components/ScenarioGrid";
import SessionView from "./components/SessionView";
import GenderSelector from "./components/GenderSelector";
import ScenarioGenerator from "./components/ScenarioGenerator";

export default function Home() {
  const [isCalling, setIsCalling] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  const ws = useRef<WebSocket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const sessionStartTimeRef = useRef<Date | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { isRecording, error: audioError, audioLevel: userAudioLevel, startRecording, stopRecording } = useAudioRecorder();
  const { isPlaying, audioLevel: aiAudioLevel, playAudioChunk, stopPlayback, interrupt } = useAudioPlayer();

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [userGender, setUserGender] = useState<UserGender | null>(null);
  const [generatedScenarios, setGeneratedScenarios] = useState<Scenario[]>([]);

  const categories: Category[] = [
    { id: "all", name: "All", icon: "🔍" },
    { id: "workplace", name: "Workplace", icon: "💼" },
    { id: "customer_service", name: "Customer Service", icon: "🎧" },
    { id: "relationships", name: "Relationships", icon: "❤️" },
    { id: "roommates", name: "Roommates", icon: "🏠" },
    { id: "public_speaking", name: "Public Speaking", icon: "🎤" },
    { id: "negotiations", name: "Negotiations", icon: "🤝" },
    { id: "healthcare", name: "Healthcare", icon: "🏥" },
    { id: "education", name: "Education", icon: "📚" },
  ];

  // API Base URL
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");

  // Fetch scenarios and voices on mount
  useEffect(() => {
    fetch(`${API_BASE_URL}/scenarios`)
      .then((res) => res.json())
      .then((data) => {
        setScenarios(data);
      })
      .catch((err) => console.error("Failed to fetch scenarios:", err));

    fetch(`${API_BASE_URL}/voices`)
      .then((res) => res.json())
      .then((data) => {
        setVoices(data);
        if (data.length > 0) setSelectedVoice(data[2]); // Default to Kore
      })
      .catch((err) => console.error("Failed to fetch voices:", err));
  }, [API_BASE_URL]);

  // Load theme and gender preference from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      setIsDarkTheme(false);
    }
    const savedGender = localStorage.getItem('userGender') as UserGender | null;
    if (savedGender) {
      setUserGender(savedGender);
    }
    // Load generated scenarios
    const savedGenerated = localStorage.getItem('generatedScenarios');
    if (savedGenerated) {
      try {
        setGeneratedScenarios(JSON.parse(savedGenerated));
      } catch (e) {
        console.error('Failed to parse generated scenarios:', e);
      }
    }
  }, []);

  // Toggle theme and save to localStorage
  const toggleTheme = () => {
    const newTheme = !isDarkTheme;
    setIsDarkTheme(newTheme);
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
  };

  // Auto-scroll to bottom of transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // Session duration timer
  useEffect(() => {
    if (isCalling && !durationIntervalRef.current) {
      sessionStartTimeRef.current = new Date();
      durationIntervalRef.current = setInterval(() => {
        if (sessionStartTimeRef.current) {
          const elapsed = Math.floor((Date.now() - sessionStartTimeRef.current.getTime()) / 1000);
          setSessionDuration(elapsed);
        }
      }, 1000);
    } else if (!isCalling && durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [isCalling]);

  // Auto-end session when time limit is reached
  const SESSION_LIMIT = 120;
  useEffect(() => {
    if (isCalling && sessionDuration >= SESSION_LIMIT) {
      console.log("⏱️ Time limit reached - auto-ending session");
      stopRecording();
      stopPlayback();
      setIsCalling(false);
      setIsGeneratingFeedback(true);

      // Send end_session to backend
      if (ws.current?.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: "end_session" }));
      }
    }
  }, [sessionDuration, isCalling, stopRecording, stopPlayback]);

  /**
   * Preview a voice by playing a short audio sample
   */
  const previewVoice = async (voiceId: string) => {
    if (previewingVoice) {
      stopPlayback();
      setPreviewingVoice(null);
      return;
    }

    setPreviewingVoice(voiceId);

    try {
      const response = await fetch(`${API_BASE_URL}/preview-voice/${voiceId}`);
      const data = await response.json();

      if (data.error) {
        console.error("Voice preview error:", data.error);
        setPreviewingVoice(null);
        return;
      }

      for (const chunk of data.audio_chunks) {
        await playAudioChunk(chunk);
      }
    } catch (err) {
      console.error("Failed to preview voice:", err);
    } finally {
      setPreviewingVoice(null);
    }
  };

  /**
   * Reset the session state to start over
   */
  const resetSession = () => {
    setFeedbackData(null);
    setTranscript([]);
    setSessionDuration(0);
    setSessionEnded(false);
    setIsCalling(false);
    setIsGeneratingFeedback(false);
  };

  /**
   * Handle incoming audio data from the recorder
   */
  const handleAudioData = useCallback((data: ArrayBuffer) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const bytes = new Uint8Array(data);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Audio = btoa(binary);

      ws.current.send(
        JSON.stringify({
          type: "audio",
          format: "pcm16",
          sampleRate: 16000,
          channels: 1,
          data: base64Audio,
        })
      );
    }
  }, []);

  /**
   * Handle gender selection
   */
  const handleGenderSelect = (gender: UserGender) => {
    setUserGender(gender);
    localStorage.setItem('userGender', gender);
  };

  /**
   * Start the practice session
   */
  const startCall = async () => {
    if (!selectedScenario) return;

    setIsConnecting(true);
    setTranscript([]);
    setSessionDuration(0);
    setFeedbackData(null);

    try {
      const voiceId = selectedVoice?.id || "Kore";
      const genderParam = userGender ? `&user_gender=${userGender}` : "";
      const isCustomScenario = selectedScenario.category === 'custom';
      const wsUrl = `${WS_BASE_URL}/ws/chat?scenario_id=${selectedScenario.id}&voice_id=${voiceId}${genderParam}`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = async () => {
        console.log("WebSocket connected");
        setIsCalling(true);
        setIsConnecting(false);

        try {
          // Start recording and get the sample rate
          const recordingSampleRate = await startRecording(handleAudioData);

          // Send configuration to backend
          if (recordingSampleRate) {
            console.log(`Sending audio config: ${recordingSampleRate}Hz`);
            const configMessage: Record<string, unknown> = {
              type: "config",
              audio: {
                sampleRate: recordingSampleRate
              }
            };

            // For custom scenarios, send the full scenario data
            if (isCustomScenario) {
              configMessage.custom_scenario = {
                id: selectedScenario.id,
                title: selectedScenario.title,
                description: selectedScenario.description,
                ai_role: selectedScenario.ai_role,
                user_role: selectedScenario.user_role || '',
                opening_line: selectedScenario.opening_line,
                icon: selectedScenario.icon,
                difficulty: selectedScenario.difficulty,
                category: selectedScenario.category,
                tags: selectedScenario.tags || []
              };
            }

            ws.current?.send(JSON.stringify(configMessage));
          }
        } catch (err) {
          console.error("Failed to start recording:", err);
          setTranscript((prev) => [
            ...prev,
            {
              role: "system",
              text: "⚠️ Microphone access denied. Please allow microphone access to continue.",
              timestamp: new Date(),
            },
          ]);
        }
      };

      ws.current.onmessage = async (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "audio") {
          await playAudioChunk(data.data);
        } else if (data.type === "transcript") {
          const newRole = data.role === "user" ? "user" : "opponent";
          setTranscript((prev) => {
            // Check if last message is from the same speaker
            if (prev.length > 0 && prev[prev.length - 1].role === newRole) {
              // Append to the last message
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                text: updated[updated.length - 1].text + " " + data.content,
              };
              return updated;
            }
            // Create new message if different speaker
            return [
              ...prev,
              {
                role: newRole,
                text: data.content,
                timestamp: new Date(),
              },
            ];
          });
        } else if (data.type === "system") {
          setTranscript((prev) => [
            ...prev,
            {
              role: "system",
              text: data.content,
              timestamp: new Date(),
            },
          ]);
        } else if (data.type === "error") {
          setTranscript((prev) => [
            ...prev,
            {
              role: "system",
              text: `⚠️ ${data.content}`,
              timestamp: new Date(),
            },
          ]);
        } else if (data.type === "feedback_report") {
          // Include transcript in feedbackData
          setFeedbackData({
            ...data.data,
            transcript: data.transcript || []
          });
          setIsGeneratingFeedback(false);
          setFeedbackError(null);
          setIsCalling(false);
          stopRecording();
          stopPlayback();
        } else if (data.type === "feedback_error") {
          // Feedback generation failed
          setFeedbackError(data.error || "Failed to generate feedback");
          setIsGeneratingFeedback(false);
        } else if (data.type === "system" && data.content?.includes("Time limit")) {
          // Time expired - immediately end session and show loading
          setSessionEnded(true);
          setIsCalling(false);
          setIsGeneratingFeedback(true);
          stopRecording();
          stopPlayback();
        } else if (data.type === "interrupted") {
          // User spoke while AI was talking - immediately stop AI audio
          console.log("User interrupted AI - stopping playback");
          interrupt();
        }
      };

      ws.current.onerror = (error) => {
        console.error("WebSocket error:", error);
        setIsConnecting(false);
        setTranscript((prev) => [
          ...prev,
          {
            role: "system",
            text: "⚠️ Connection error. Please ensure the backend server is running.",
            timestamp: new Date(),
          },
        ]);
      };

      ws.current.onclose = () => {
        console.log("WebSocket closed");
        stopRecording();
        stopPlayback();
        setIsCalling(false);
        // If we were waiting for feedback but WebSocket closed, reset the flag
        setIsGeneratingFeedback(false);
      };
    } catch (error) {
      console.error("Failed to start call:", error);
      setIsConnecting(false);
    }
  };

  /**
   * End the practice session gracefully
   */
  const endCall = () => {
    stopRecording();
    stopPlayback();
    setIsGeneratingFeedback(true);

    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "end_session" }));
    } else {
      setIsCalling(false);
      setIsGeneratingFeedback(false);
    }
  };

  // Handle feedback error - retry or cancel
  const handleRetryFeedback = () => {
    setFeedbackError(null);
    setIsGeneratingFeedback(true);
    // Reconnect just for feedback
    if (selectedScenario) {
      const voiceId = selectedVoice?.id || "Kore";
      const wsUrl = `${WS_BASE_URL}/ws/chat?scenario_id=${selectedScenario.id}&voice_id=${voiceId}`;
      const retryWs = new WebSocket(wsUrl);

      retryWs.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "feedback_report") {
          setFeedbackData({
            ...data.data,
            transcript: data.transcript || []
          });
          setIsGeneratingFeedback(false);
          setFeedbackError(null);
        } else if (data.type === "feedback_error") {
          setFeedbackError(data.error || "Failed to generate feedback");
          setIsGeneratingFeedback(false);
        }
      };

      retryWs.onerror = () => {
        setFeedbackError("Connection failed. Please try again.");
        setIsGeneratingFeedback(false);
      };
    }
  };

  const handleCancelFeedback = () => {
    setFeedbackError(null);
    setIsGeneratingFeedback(false);
    resetSession();
  };

  // Show feedback error state
  if (feedbackError) {
    return (
      <main className={`min-h-screen flex items-center justify-center ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-red-500 mb-3">Feedback Generation Failed</h2>
          <p className={`mb-6 ${isDarkTheme ? 'text-gray-400' : 'text-gray-600'}`}>
            {feedbackError}
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={handleRetryFeedback}
              className="px-6 py-3 bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] text-[#0a0a0f] rounded-full font-bold transition-all cursor-pointer"
            >
              Retry
            </button>
            <button
              onClick={handleCancelFeedback}
              className={`px-6 py-3 rounded-full font-medium transition-all cursor-pointer ${isDarkTheme ? 'bg-[#1a1a28] hover:bg-[#252538] text-zinc-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
            >
              Cancel
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Show feedback loading state
  if (isGeneratingFeedback) {
    return <FeedbackLoader isDarkTheme={isDarkTheme} />;
  }

  // Show feedback report if available
  if (feedbackData) {
    return <FeedbackReport feedbackData={feedbackData} onReset={resetSession} isDarkTheme={isDarkTheme} />;
  }

  // Show gender selector if no gender set
  if (!userGender) {
    return <GenderSelector onSelect={handleGenderSelect} isDarkTheme={isDarkTheme} />;
  }

  return (
    <main className={`min-h-screen overflow-auto ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Background Ambient Effect */}
      <div className="fixed inset-0 pointer-events-none">
        <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] blur-3xl rounded-full ${isDarkTheme ? 'bg-amber-500/5' : 'bg-amber-500/10'}`} />
      </div>

      {/* Top Navigation Bar */}
      <nav className={`sticky top-0 z-50 backdrop-blur-md border-b ${isDarkTheme ? 'bg-[#0a0a0f]/80 border-[#1a1a28]' : 'bg-white/80 border-gray-200'}`}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Left side: Logo */}
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-bold text-[#d4a853]" style={{ fontFamily: 'Georgia, serif' }}>
              EQ Gym
            </h1>
          </div>

          {/* Right side: About + Voice Selector + GitHub + Theme Toggle */}
          <div className="flex items-center gap-3">
            <Link
              href="/about"
              className={`p-2 rounded-lg transition-colors ${isDarkTheme ? 'bg-[#1a1a28] hover:bg-[#252538] text-zinc-400 hover:text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900'}`}
              aria-label="About"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </Link>
            {!isCalling && (
              <VoiceSelector
                voices={voices}
                selectedVoice={selectedVoice}
                onVoiceSelect={setSelectedVoice}
                onPreview={previewVoice}
                previewingVoice={previewingVoice}
                apiBaseUrl={API_BASE_URL}
                isDarkTheme={isDarkTheme}
              />
            )}
            <a
              href="https://github.com/hamzaaitbenyissa/eq-gym"
              target="_blank"
              rel="noopener noreferrer"
              className={`p-2 rounded-lg transition-colors ${isDarkTheme ? 'bg-[#1a1a28] hover:bg-[#252538] text-zinc-400 hover:text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900'}`}
              aria-label="View on GitHub"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
              </svg>
            </a>
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${isDarkTheme ? 'bg-[#1a1a28] hover:bg-[#252538] text-amber-400' : 'bg-gray-100 hover:bg-gray-200 text-amber-600'}`}
              aria-label="Toggle theme"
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

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-10">
        {/* Show feedback report when available */}
        {feedbackData ? (
          <FeedbackReport
            feedbackData={feedbackData}
            onReset={resetSession}
          />
        ) : isGeneratingFeedback ? (
          /* Show generating feedback loading state */
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 rounded-full border-4 border-[#d4a853]/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-[#d4a853] animate-spin"></div>
            </div>
            <div className="text-center">
              <h2 className="text-xl font-semibold text-[#d4a853] mb-2" style={{ fontFamily: 'Georgia, serif' }}>
                Generating Feedback...
              </h2>
              <p className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                Analyzing your session performance
              </p>
            </div>
          </div>
        ) : isCalling ? (
          <SessionView
            scenario={selectedScenario!}
            sessionDuration={sessionDuration}
            isRecording={isRecording}
            isPlaying={isPlaying}
            userAudioLevel={userAudioLevel}
            aiAudioLevel={aiAudioLevel}
            isDarkTheme={isDarkTheme}
            onEndCall={endCall}
          />
        ) : (
          <>
            {/* Custom Scenario Generator */}
            <div className="mb-8">
              <ScenarioGenerator
                onGenerate={(scenario) => {
                  const updated = [scenario, ...generatedScenarios];
                  setGeneratedScenarios(updated);
                  localStorage.setItem('generatedScenarios', JSON.stringify(updated));
                  setSelectedScenario(scenario);
                }}
                isDarkTheme={isDarkTheme}
              />
            </div>

            {/* Generated Scenarios Section */}
            {generatedScenarios.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className={`text-lg font-semibold ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                    ✨ Generated Scenarios
                  </h2>
                  <button
                    onClick={() => {
                      setGeneratedScenarios([]);
                      localStorage.removeItem('generatedScenarios');
                    }}
                    className={`text-sm px-3 py-1 rounded-lg transition-colors cursor-pointer ${isDarkTheme ? 'text-zinc-400 hover:text-white hover:bg-[#1a1a28]' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
                  >
                    Clear All
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {generatedScenarios.map((scenario) => (
                    <button
                      key={scenario.id}
                      onClick={() => setSelectedScenario(scenario)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${selectedScenario?.id === scenario.id
                        ? 'border-[#d4a853] bg-[#d4a853]/10'
                        : isDarkTheme
                          ? 'border-[#252535] bg-[#12121e] hover:border-[#d4a853]/50'
                          : 'border-gray-200 bg-white hover:border-amber-300'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{scenario.icon || '🎯'}</span>
                        <div>
                          <h3 className={`font-medium ${selectedScenario?.id === scenario.id ? 'text-[#d4a853]' : isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                            {scenario.title}
                          </h3>
                          <p className={`text-sm mt-1 line-clamp-2 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                            {scenario.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                {selectedScenario && selectedScenario.category === 'custom' && (
                  <div className="mt-4 flex justify-center">
                    <button
                      onClick={startCall}
                      disabled={isConnecting}
                      className="px-8 py-3 rounded-full font-bold bg-gradient-to-r from-[#d4a853] to-[#b8923a] text-[#0a0a0f] hover:from-[#e8c97a] hover:to-[#d4a853] transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isConnecting ? 'Connecting...' : 'Start Practice'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Default Scenarios */}
            <ScenarioGrid
              scenarios={scenarios}
              categories={categories}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              selectedScenario={selectedScenario}
              isConnecting={isConnecting}
              isDarkTheme={isDarkTheme}
              onCategorySelect={setSelectedCategory}
              onSearchChange={setSearchQuery}
              onScenarioSelect={setSelectedScenario}
              onStartCall={startCall}
            />
          </>
        )}
      </div>
    </main>
  );
}