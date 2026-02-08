"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { useAudioPlayer } from "./hooks/useAudioPlayer";

interface TranscriptMessage {
  role: "user" | "opponent" | "system";
  text: string;
  timestamp: Date;
}

export default function Home() {
  const [isCalling, setIsCalling] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [sessionDuration, setSessionDuration] = useState(0);
  const ws = useRef<WebSocket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const sessionStartTimeRef = useRef<Date | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { isRecording, error: audioError, audioLevel: userAudioLevel, startRecording, stopRecording } = useAudioRecorder();
  const { isPlaying, audioLevel: aiAudioLevel, playAudioChunk, stopPlayback } = useAudioPlayer();

  const [scenarios, setScenarios] = useState<any[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<any>(null);

  // API Base URL (default to localhost for dev, use env var for prod)
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");

  // Fetch scenarios on mount
  useEffect(() => {
    fetch(`${API_BASE_URL}/scenarios`)
      .then((res) => res.json())
      .then((data) => {
        setScenarios(data);
        if (data.length > 0) setSelectedScenario(data[0]);
      })
      .catch((err) => console.error("Failed to fetch scenarios:", err));
  }, []);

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

  /**
   * Format seconds to MM:SS
   */
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  /**
   * Handle incoming audio data from the recorder
   * Convert ArrayBuffer to base64 and send via WebSocket
   */
  const handleAudioData = useCallback((data: ArrayBuffer) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      // Convert ArrayBuffer to base64 for JSON transport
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
   * Start the practice session
   */
  const startCall = async () => {
    if (!selectedScenario) return;

    setIsConnecting(true);
    setTranscript([]);
    setSessionDuration(0);

    try {
      // Connect to FastAPI WebSocket with selected scenario
      const wsUrl = `${WS_BASE_URL}/ws/chat?scenario_id=${selectedScenario.id}`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = async () => {
        console.log("WebSocket connected");
        setIsCalling(true);
        setIsConnecting(false);

        // Start audio recording
        try {
          await startRecording(handleAudioData);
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
          // Play incoming audio from Gemini
          await playAudioChunk(data.data);
        } else if (data.type === "transcript") {
          // Add transcript message (keep in background for potential review)
          setTranscript((prev) => [
            ...prev,
            {
              role: data.role === "user" ? "user" : "opponent",
              text: data.content,
              timestamp: new Date(),
            },
          ]);
        } else if (data.type === "system") {
          // System message from backend
          setTranscript((prev) => [
            ...prev,
            {
              role: "system",
              text: data.content,
              timestamp: new Date(),
            },
          ]);
        } else if (data.type === "error") {
          // Error message
          setTranscript((prev) => [
            ...prev,
            {
              role: "system",
              text: `⚠️ ${data.content}`,
              timestamp: new Date(),
            },
          ]);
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
      };
    } catch (error) {
      console.error("Failed to start call:", error);
      setIsConnecting(false);
    }
  };

  /**
   * End the practice session
   */
  const endCall = () => {
    stopRecording();
    stopPlayback();
    ws.current?.close();
    setIsCalling(false);

    // Optional: Could switch to a "Review" view here instead of just ending
  };

  /**
   * The Orb Visualizer
   */
  const renderOrb = () => {
    // Determine Orb State
    let scale = 1;
    let colorClass = "bg-zinc-500"; // Idle
    let glowClass = "shadow-zinc-500/20";

    if (isPlaying) {
      // AI Speaking: Red and reacts to AI volume
      scale = 1 + (aiAudioLevel * 2); // AI volume drives size usually 0-1
      colorClass = "bg-red-500";
      glowClass = "shadow-red-500/50";
    } else if (isRecording && userAudioLevel > 0.01) {
      // User Speaking: Blue/Green and reacts to User volume
      scale = 1 + (userAudioLevel * 3); // User volume drives size
      colorClass = "bg-blue-500";
      glowClass = "shadow-blue-500/50";
    } else {
      // Idle breathing
      scale = 1;
    }

    return (
      <div className="relative flex items-center justify-center w-64 h-64 mt-8 mb-12">
        {/* Outer Glow Ring */}
        <div
          className={`absolute w-full h-full rounded-full opacity-30 blur-3xl transition-all duration-100 ${colorClass}`}
          style={{ transform: `scale(${scale * 1.5})` }}
        />
        {/* Inner Glow Ring */}
        <div
          className={`absolute w-48 h-48 rounded-full opacity-60 blur-xl transition-all duration-75 ${colorClass}`}
          style={{ transform: `scale(${scale * 1.2})` }}
        />
        {/* Core Orb */}
        <div
          className={`relative w-32 h-32 rounded-full transition-all duration-75 shadow-2xl ${colorClass} ${glowClass}`}
          style={{ transform: `scale(${scale})` }}
        >
          {/* Texture/Sheen */}
          <div className="absolute top-0 left-0 w-full h-full rounded-full bg-gradient-to-tr from-white/20 to-transparent" />
        </div>

        {/* Status Label - Moved inside the orb container but with better spacing */}
        <div className="absolute -bottom-12 text-center w-full">
          <p className="text-xl font-medium tracking-wide text-zinc-300 drop-shadow-md">
            {isPlaying ? "AI SPEAKING" : (userAudioLevel > 0.01 ? "LISTENING" : "LISTENING (Idle)")}
          </p>
        </div>
      </div>
    );
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 md:p-12 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-white overflow-hidden">
      {/* Background Ambient Effect */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-800/20 via-zinc-950 to-zinc-950" />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-white via-red-200 to-red-500 bg-clip-text text-transparent">
            EQ Gym
          </h1>
          {!isCalling && (
            <p className="text-zinc-400 max-w-md mx-auto">
              Master high-stakes conversations with AI. Choose a scenario.
            </p>
          )}
        </div>

        {/* Main Interface */}
        <div className="w-full bg-zinc-900/80 backdrop-blur-md rounded-3xl p-8 border border-zinc-800 shadow-2xl shadow-red-500/5 min-h-[500px] flex flex-col items-center justify-center relative">
          {!isCalling ? (
            // Idle State - Scenario Selection
            <div className="text-center w-full">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {scenarios.map((scenario) => (
                  <button
                    key={scenario.id}
                    onClick={() => setSelectedScenario(scenario)}
                    className={`text-left p-4 rounded-xl border transition-all ${selectedScenario?.id === scenario.id
                      ? "bg-red-900/20 border-red-500 ring-1 ring-red-500"
                      : "bg-zinc-800/50 border-zinc-700 hover:bg-zinc-800 hover:border-zinc-600"
                      }`}
                  >
                    <h3 className={`font-semibold text-sm mb-1 ${selectedScenario?.id === scenario.id ? "text-red-200" : "text-zinc-200"
                      }`}>
                      {scenario.title}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2">
                      {scenario.description}
                    </p>
                  </button>
                ))}
                {scenarios.length === 0 && (
                  <div className="col-span-2 text-zinc-500 py-8">Loading scenarios... (Check if backend is running)</div>
                )}
              </div>

              <div className="mb-8 h-20 flex items-center justify-center">
                {selectedScenario ? (
                  <div className="bg-zinc-800/80 p-4 rounded-xl border border-zinc-700 mx-auto max-w-md w-full">
                    <p className="text-sm text-zinc-300 font-medium text-left">Goal:</p>
                    <p className="text-sm text-zinc-400 italic text-left">"{selectedScenario.opening_line}"</p>
                  </div>
                ) : (
                  <p className="text-zinc-600 italic">Select a scenario to begin</p>
                )}
              </div>

              <button
                onClick={startCall}
                disabled={isConnecting || !selectedScenario}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-10 py-4 rounded-full font-bold transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-red-500/25 active:scale-95 w-full md:w-auto"
              >
                {isConnecting ? (
                  <span className="flex items-center gap-2 justify-center">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Connecting...
                  </span>
                ) : (
                  "Start Practice Session"
                )}
              </button>
            </div>
          ) : (
            // Active Session State (The Orb)
            <div className="flex flex-col items-center w-full h-full justify-between py-4">
              {/* Session Header */}
              <div className="w-full flex justify-between items-start mb-8">
                <div className="flex flex-col">
                  <h2 className="text-lg font-semibold text-white tracking-tight">{selectedScenario?.title}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                    <p className="text-xs text-red-400 font-mono uppercase tracking-widest">LIVE</p>
                  </div>
                </div>
                <div className="font-mono text-xl text-zinc-500 tracking-widest font-light">
                  {formatDuration(sessionDuration)}
                </div>
              </div>

              {/* THE ORB VISUALIZER */}
              <div className="flex-1 flex items-center justify-center w-full mb-8">
                {renderOrb()}
              </div>

              {/* Footer Controls */}
              <div className="w-full flex justify-center mt-auto">
                <button
                  onClick={endCall}
                  className="group flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-800 hover:bg-red-900/30 border border-zinc-700 hover:border-red-500/50 transition-all z-20"
                >
                  <div className="w-8 h-8 rounded-full bg-zinc-700 group-hover:bg-red-600 flex items-center justify-center transition-colors">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <span className="text-zinc-300 group-hover:text-white font-medium">End Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}