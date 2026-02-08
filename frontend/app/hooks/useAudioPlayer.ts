"use client";

import { useRef, useCallback, useState, useEffect } from "react";

// Constants for Gemini Live API audio formats
const RECEIVE_SAMPLE_RATE = 24000; // Gemini outputs 24kHz audio
const RECEIVE_CHANNELS = 1;

interface AudioPlayerState {
    isPlaying: boolean;
    error: string | null;
}

interface UseAudioPlayerReturn extends AudioPlayerState {
    audioLevel: number;
    playAudioChunk: (base64Audio: string) => Promise<void>;
    stopPlayback: () => void;
}

/**
 * Custom hook to handle audio playback from Gemini Live API.
 * Receives 24kHz 16-bit PCM audio and plays it through the speakers.
 */
export function useAudioPlayer(): UseAudioPlayerReturn {
    const [state, setState] = useState<AudioPlayerState>({
        isPlaying: false,
        error: null,
    });

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioQueueRef = useRef<AudioBuffer[]>([]);
    const isPlayingRef = useRef<boolean>(false);
    const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const nextPlayTimeRef = useRef<number>(0);

    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const [audioLevel, setAudioLevel] = useState(0);

    /**
     * Initialize audio context and analyser
     */
    const getAudioContext = useCallback((): AudioContext => {
        if (!audioContextRef.current) {
            const ctx = new AudioContext({ sampleRate: RECEIVE_SAMPLE_RATE });
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyserRef.current = analyser;
            audioContextRef.current = ctx;

            // key: Analyser must be connected to destination to work if it's the last node?
            // Actually, source -> analyser -> destination
        }
        return audioContextRef.current;
    }, []);

    /**
     * Update audio level for visualization
     */
    const updateAudioLevel = useCallback(() => {
        if (!analyserRef.current || !isPlayingRef.current) {
            if (!isPlayingRef.current) setAudioLevel(0);
            return;
        }

        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate RMS
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i];
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const normalizedLevel = Math.min(1, rms / 128);

        setAudioLevel(normalizedLevel);
        animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }, []);

    /**
     * Convert base64-encoded PCM16 audio to AudioBuffer
     */
    const base64ToAudioBuffer = useCallback(
        (base64Audio: string): AudioBuffer => {
            const audioContext = getAudioContext();

            // Decode base64 to binary
            const binaryString = atob(base64Audio);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }

            // Convert bytes to Int16Array (16-bit PCM)
            const int16Array = new Int16Array(bytes.buffer);

            // Convert Int16 to Float32 for Web Audio API
            const float32Array = new Float32Array(int16Array.length);
            for (let i = 0; i < int16Array.length; i++) {
                // Convert 16-bit PCM to float (-1 to 1)
                float32Array[i] = int16Array[i] / 32768;
            }

            // Create AudioBuffer
            const audioBuffer = audioContext.createBuffer(
                RECEIVE_CHANNELS,
                float32Array.length,
                RECEIVE_SAMPLE_RATE
            );
            audioBuffer.copyToChannel(float32Array, 0);

            return audioBuffer;
        },
        [getAudioContext]
    );

    /**
     * Schedule audio playback using Web Audio API for seamless streaming
     */
    const schedulePlayback = useCallback(() => {
        if (audioQueueRef.current.length === 0) {
            isPlayingRef.current = false;
            setState((prev) => ({ ...prev, isPlaying: false }));
            setAudioLevel(0);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            return;
        }

        const audioContext = getAudioContext();
        const analyser = analyserRef.current!;
        const audioBuffer = audioQueueRef.current.shift()!;

        // Create source node
        const sourceNode = audioContext.createBufferSource();
        sourceNode.buffer = audioBuffer;

        // Connect: Source -> Analyser -> Destination
        sourceNode.connect(analyser);
        analyser.connect(audioContext.destination);

        // Calculate start time for seamless playback
        const currentTime = audioContext.currentTime;
        const startTime = Math.max(currentTime, nextPlayTimeRef.current);

        // Schedule the audio
        sourceNode.start(startTime);
        nextPlayTimeRef.current = startTime + audioBuffer.duration;

        // Store reference for potential cancellation
        currentSourceRef.current = sourceNode;

        // Start visualization loop if not already running
        if (!animationFrameRef.current) {
            updateAudioLevel();
        }

        // Schedule next chunk when this one is about to end
        sourceNode.onended = () => {
            if (audioQueueRef.current.length > 0) {
                schedulePlayback();
            } else {
                // Only stop if queue is empty (and wait a bit for buffer to clear/event delay)
                // Check separately
                setTimeout(() => {
                    if (audioQueueRef.current.length === 0) {
                        isPlayingRef.current = false;
                        setState((prev) => ({ ...prev, isPlaying: false }));
                        setAudioLevel(0);
                        if (animationFrameRef.current) {
                            cancelAnimationFrame(animationFrameRef.current);
                            animationFrameRef.current = null;
                        }
                    }
                }, 100);
            }
        };
    }, [getAudioContext, updateAudioLevel]);

    /**
     * Play an audio chunk received from Gemini
     */
    const playAudioChunk = useCallback(
        async (base64Audio: string): Promise<void> => {
            try {
                // Convert base64 to AudioBuffer
                const audioBuffer = base64ToAudioBuffer(base64Audio);

                // Add to queue
                audioQueueRef.current.push(audioBuffer);

                // Start playback if not already playing
                if (!isPlayingRef.current) {
                    isPlayingRef.current = true;
                    setState((prev) => ({ ...prev, isPlaying: true }));

                    // Resume audio context if suspended (browser autoplay policy)
                    const audioContext = getAudioContext();
                    if (audioContext.state === "suspended") {
                        await audioContext.resume();
                    }

                    schedulePlayback();
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "Audio playback failed";
                setState((prev) => ({ ...prev, error: errorMessage }));
                console.error("Audio playback error:", error);
            }
        },
        [base64ToAudioBuffer, getAudioContext, schedulePlayback]
    );

    /**
     * Stop all audio playback and clear the queue
     */
    const stopPlayback = useCallback(() => {
        // Clear the audio queue
        audioQueueRef.current = [];

        // Stop current playback
        if (currentSourceRef.current) {
            try {
                currentSourceRef.current.stop();
            } catch {
                // Source may already be stopped
            }
            currentSourceRef.current = null;
        }

        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        // Reset timing
        nextPlayTimeRef.current = 0;

        // Don't close context, just suspend or keep open for next utterance?
        // Closing makes it hard to reuse. Let's keep it open but maybe suspend if needed.
        // For now, simple state reset.

        isPlayingRef.current = false;
        setState({ isPlaying: false, error: null });
        setAudioLevel(0);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, []);

    return {
        ...state,
        audioLevel,
        playAudioChunk,
        stopPlayback,
    };
}
