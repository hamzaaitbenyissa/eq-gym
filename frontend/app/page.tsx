"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { TranscriptMessage, FeedbackData, Scenario, Voice, Category } from "./types";
import FeedbackReport from "./components/FeedbackReport";
import VoiceSelector from "./components/VoiceSelector";
import ScenarioGrid from "./components/ScenarioGrid";
import SessionView from "./components/SessionView";

export default function Home() {
  const [isCalling, setIsCalling] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);

  const ws = useRef<WebSocket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const sessionStartTimeRef = useRef<Date | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { isRecording, error: audioError, audioLevel: userAudioLevel, startRecording, stopRecording } = useAudioRecorder();
  const { isPlaying, audioLevel: aiAudioLevel, playAudioChunk, stopPlayback } = useAudioPlayer();

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [timeWarning, setTimeWarning] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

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
        if (data.length > 0) setSelectedScenario(data[0]);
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
    setIsCalling(false);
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
   * Start the practice session
   */
  const startCall = async () => {
    if (!selectedScenario) return;

    setIsConnecting(true);
    setTranscript([]);
    setSessionDuration(0);
    setFeedbackData(null);
    setTimeWarning(null);

    try {
      const voiceId = selectedVoice?.id || "Kore";
      const wsUrl = `${WS_BASE_URL}/ws/chat?scenario_id=${selectedScenario.id}&voice_id=${voiceId}`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = async () => {
        console.log("WebSocket connected");
        setIsCalling(true);
        setIsConnecting(false);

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
          await playAudioChunk(data.data);
        } else if (data.type === "transcript") {
          setTranscript((prev) => [
            ...prev,
            {
              role: data.role === "user" ? "user" : "opponent",
              text: data.content,
              timestamp: new Date(),
            },
          ]);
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
          setFeedbackData(data.data);
          endCall();
        } else if (data.type === "time_warning") {
          setTimeWarning(data.content);
          setTimeout(() => setTimeWarning(null), 5000);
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
   * End the practice session gracefully
   */
  const endCall = () => {
    stopRecording();
    stopPlayback();

    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "end_session" }));
    } else {
      setIsCalling(false);
    }
  };

  // Show feedback report if available
  if (feedbackData) {
    return <FeedbackReport feedbackData={feedbackData} onReset={resetSession} />;
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white overflow-auto">
      {/* Background Ambient Effect */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-amber-500/5 blur-3xl rounded-full" />
      </div>

      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-[#0a0a0f]/80 backdrop-blur-md border-b border-[#1a1a28]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[#d4a853]" style={{ fontFamily: 'Georgia, serif' }}>
            EQ Gym
          </h1>

          {/* Voice Selector */}
          {!isCalling && (
            <VoiceSelector
              voices={voices}
              selectedVoice={selectedVoice}
              onVoiceSelect={setSelectedVoice}
              onPreview={previewVoice}
              previewingVoice={previewingVoice}
              apiBaseUrl={API_BASE_URL}
            />
          )}
        </div>
      </nav>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-10">
        {!isCalling ? (
          <ScenarioGrid
            scenarios={scenarios}
            categories={categories}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            selectedScenario={selectedScenario}
            isConnecting={isConnecting}
            onCategorySelect={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onScenarioSelect={setSelectedScenario}
            onStartCall={startCall}
          />
        ) : (
          <SessionView
            scenario={selectedScenario!}
            sessionDuration={sessionDuration}
            timeWarning={timeWarning}
            isRecording={isRecording}
            isPlaying={isPlaying}
            userAudioLevel={userAudioLevel}
            aiAudioLevel={aiAudioLevel}
            onEndCall={endCall}
          />
        )}
      </div>
    </main>
  );
}