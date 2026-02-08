import Orb from "./Orb";
import { Scenario } from "../types";

interface SessionViewProps {
    scenario: Scenario;
    sessionDuration: number;
    timeWarning: string | null;
    isRecording: boolean;
    isPlaying: boolean;
    userAudioLevel: number;
    aiAudioLevel: number;
    isDarkTheme: boolean;
    onEndCall: () => void;
}

const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

export default function SessionView({
    scenario,
    sessionDuration,
    timeWarning,
    isRecording,
    isPlaying,
    userAudioLevel,
    aiAudioLevel,
    isDarkTheme,
    onEndCall,
}: SessionViewProps) {
    return (
        <div className="flex flex-col items-center w-full h-full justify-between py-4">
            {/* Time Warning Banner */}
            {timeWarning && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 animate-pulse">
                    <div className="bg-gradient-to-r from-[#d4a853] to-[#b8923a] text-[#0a0a0f] px-6 py-3 rounded-full font-bold shadow-lg shadow-amber-500/30 flex items-center gap-2">
                        <span className="text-xl">⏱️</span>
                        <span>{timeWarning}</span>
                    </div>
                </div>
            )}

            {/* Session Header */}
            <div className="w-full flex justify-between items-start mb-8">
                <div className="flex flex-col text-left">
                    <h2 className="text-xl font-semibold text-[#d4a853] tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>
                        {scenario.title}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                        <div className="w-2 h-2 rounded-full bg-[#d4a853] animate-pulse"></div>
                        <p className="text-xs text-[#b8923a] font-mono uppercase tracking-widest">LIVE SESSION</p>
                    </div>
                </div>
                <div className={`font-mono text-2xl tracking-widest font-light ${timeWarning ? 'text-[#d4a853]' : isDarkTheme ? 'text-zinc-500' : 'text-gray-600'}`}>
                    {formatDuration(sessionDuration)}
                </div>
            </div>

            {/* THE ORB VISUALIZER */}
            <div className="flex-1 flex items-center justify-center w-full mb-8">
                <Orb
                    isPlaying={isPlaying}
                    isRecording={isRecording}
                    userAudioLevel={userAudioLevel}
                    aiAudioLevel={aiAudioLevel}
                />
            </div>

            {/* Footer Controls */}
            <div className="w-full flex justify-center mt-auto">
                <button
                    onClick={onEndCall}
                    className={`group flex items-center gap-3 px-6 py-3 rounded-full border transition-all z-20 cursor-pointer ${isDarkTheme
                            ? 'bg-[#12121e] hover:bg-[#1a1a2a] border-[#252535] hover:border-[#d4a853]/50'
                            : 'bg-white hover:bg-gray-50 border-gray-300 hover:border-[#d4a853]/50'
                        }`}
                >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isDarkTheme
                            ? 'bg-[#1a1a2a] group-hover:bg-[#d4a853]'
                            : 'bg-gray-100 group-hover:bg-[#d4a853]'
                        }`}>
                        <svg className={`w-4 h-4 transition-colors ${isDarkTheme
                                ? 'text-zinc-400 group-hover:text-[#0a0a0f]'
                                : 'text-gray-600 group-hover:text-[#0a0a0f]'
                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                    <span className={`font-medium transition-colors ${isDarkTheme
                            ? 'text-zinc-400 group-hover:text-[#d4a853]'
                            : 'text-gray-600 group-hover:text-[#d4a853]'
                        }`}>End Session</span>
                </button>
            </div>
        </div>
    );
}
