interface OrbProps {
    isPlaying: boolean;
    isRecording: boolean;
    userAudioLevel: number;
    aiAudioLevel: number;
}

export default function Orb({ isPlaying, isRecording, userAudioLevel, aiAudioLevel }: OrbProps) {
    // Determine Orb State
    let scale = 1;
    let colorClass = "bg-zinc-600"; // Idle
    let glowClass = "shadow-zinc-500/20";

    if (isPlaying) {
        // AI Speaking: Golden and reacts to AI volume
        scale = 1 + (aiAudioLevel * 2);
        colorClass = "bg-[#d4a853]";
        glowClass = "shadow-amber-500/50";
    } else if (isRecording && userAudioLevel > 0.01) {
        // User Speaking: Cyan/Teal and reacts to User volume
        scale = 1 + (userAudioLevel * 3);
        colorClass = "bg-cyan-500";
        glowClass = "shadow-cyan-500/50";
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

            {/* Status Label */}
            <div className="absolute -bottom-12 text-center w-full">
                <p className="text-xl font-medium tracking-wide text-zinc-300 drop-shadow-md">
                    {isPlaying ? "AI SPEAKING" : (userAudioLevel > 0.01 ? "LISTENING" : "LISTENING (Idle)")}
                </p>
            </div>
        </div>
    );
}
