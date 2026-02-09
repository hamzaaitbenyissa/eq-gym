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
    interrupt: () => void;
}

/**
 * Custom hook to handle audio playback from Gemini Live API.
 * Receives 24kHz 16-bit PCM audio and plays it through the speakers.
 * Uses AudioWorklet for smooth, low-latency playback with interrupt support.
 */
export function useAudioPlayer(): UseAudioPlayerReturn {
    const [state, setState] = useState<AudioPlayerState>({
        isPlaying: false,
        error: null,
    });

    const audioContextRef = useRef<AudioContext | null>(null);
    const workletNodeRef = useRef<AudioWorkletNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const isInitializedRef = useRef<boolean>(false);
    const isPlayingRef = useRef<boolean>(false);

    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const [audioLevel, setAudioLevel] = useState(0);

    // Legacy fallback refs
    const audioQueueRef = useRef<AudioBuffer[]>([]);
    const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const nextPlayTimeRef = useRef<number>(0);
    const useLegacyRef = useRef<boolean>(false);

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
     * Initialize audio context and worklet
     */
    const initAudio = useCallback(async (): Promise<AudioContext> => {
        if (audioContextRef.current && isInitializedRef.current) {
            return audioContextRef.current;
        }

        // Create audio context at 24kHz to match Gemini output
        const ctx = new AudioContext({ sampleRate: RECEIVE_SAMPLE_RATE });
        audioContextRef.current = ctx;

        // Create analyser for visualization
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyserRef.current = analyser;

        // Create gain node for volume control
        const gainNode = ctx.createGain();
        gainNode.gain.value = 1.0;
        gainNodeRef.current = gainNode;

        // Try to use AudioWorklet
        try {
            await ctx.audioWorklet.addModule("/audio-processors/playback.worklet.js");

            const workletNode = new AudioWorkletNode(ctx, "pcm-processor");
            workletNodeRef.current = workletNode;

            // Connect: worklet -> analyser -> gain -> destination
            workletNode.connect(analyser);
            analyser.connect(gainNode);
            gainNode.connect(ctx.destination);

            useLegacyRef.current = false;
            console.log("🔊 AudioWorklet player initialized");
        } catch (error) {
            console.warn("AudioWorklet not available, using legacy playback:", error);
            useLegacyRef.current = true;

            // Connect analyser for legacy mode
            analyser.connect(gainNode);
            gainNode.connect(ctx.destination);
        }

        isInitializedRef.current = true;
        return ctx;
    }, []);

    /**
     * Convert base64-encoded PCM16 to Float32Array
     */
    const base64ToFloat32 = useCallback((base64Audio: string): Float32Array => {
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
            float32Array[i] = int16Array[i] / 32768;
        }

        return float32Array;
    }, []);

    /**
     * Legacy schedule playback (fallback for browsers without AudioWorklet)
     */
    const scheduleLegacyPlayback = useCallback(() => {
        if (audioQueueRef.current.length === 0) {
            isPlayingRef.current = false;
            setState((prev) => ({ ...prev, isPlaying: false }));
            setAudioLevel(0);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            return;
        }

        const audioContext = audioContextRef.current!;
        const analyser = analyserRef.current!;
        const audioBuffer = audioQueueRef.current.shift()!;

        const sourceNode = audioContext.createBufferSource();
        sourceNode.buffer = audioBuffer;

        sourceNode.connect(analyser);

        const currentTime = audioContext.currentTime;
        const startTime = Math.max(currentTime, nextPlayTimeRef.current);

        sourceNode.start(startTime);
        nextPlayTimeRef.current = startTime + audioBuffer.duration;
        currentSourceRef.current = sourceNode;

        if (!animationFrameRef.current) {
            updateAudioLevel();
        }

        sourceNode.onended = () => {
            if (audioQueueRef.current.length > 0) {
                scheduleLegacyPlayback();
            } else {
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
    }, [updateAudioLevel]);

    /**
     * Play an audio chunk received from Gemini
     */
    const playAudioChunk = useCallback(
        async (base64Audio: string): Promise<void> => {
            try {
                const audioContext = await initAudio();

                // Resume audio context if suspended (browser autoplay policy)
                if (audioContext.state === "suspended") {
                    await audioContext.resume();
                }

                // Convert to Float32
                const float32Data = base64ToFloat32(base64Audio);

                if (useLegacyRef.current) {
                    // Legacy mode: create AudioBuffer and queue
                    const audioBuffer = audioContext.createBuffer(
                        RECEIVE_CHANNELS,
                        float32Data.length,
                        RECEIVE_SAMPLE_RATE
                    );
                    audioBuffer.copyToChannel(new Float32Array(float32Data), 0);
                    audioQueueRef.current.push(audioBuffer);

                    if (!isPlayingRef.current) {
                        isPlayingRef.current = true;
                        setState((prev) => ({ ...prev, isPlaying: true }));
                        scheduleLegacyPlayback();
                    }
                } else {
                    // Modern mode: send to AudioWorklet
                    if (workletNodeRef.current) {
                        workletNodeRef.current.port.postMessage(float32Data);

                        if (!isPlayingRef.current) {
                            isPlayingRef.current = true;
                            setState((prev) => ({ ...prev, isPlaying: true }));
                            updateAudioLevel();
                        }
                    }
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "Audio playback failed";
                setState((prev) => ({ ...prev, error: errorMessage }));
                console.error("Audio playback error:", error);
            }
        },
        [initAudio, base64ToFloat32, scheduleLegacyPlayback, updateAudioLevel]
    );

    /**
     * Interrupt - immediately stop playback (for when user starts speaking)
     */
    const interrupt = useCallback(() => {
        if (useLegacyRef.current) {
            // Legacy mode: clear queue and stop current source
            audioQueueRef.current = [];
            if (currentSourceRef.current) {
                try {
                    currentSourceRef.current.stop();
                } catch {
                    // Source may already be stopped
                }
                currentSourceRef.current = null;
            }
        } else {
            // Modern mode: send interrupt command to worklet
            if (workletNodeRef.current) {
                workletNodeRef.current.port.postMessage("interrupt");
            }
        }

        nextPlayTimeRef.current = 0;
        isPlayingRef.current = false;
        setState({ isPlaying: false, error: null });
        setAudioLevel(0);

        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        console.log("🔇 Audio playback interrupted");
    }, []);

    /**
     * Stop all audio playback and clear the queue
     */
    const stopPlayback = useCallback(() => {
        interrupt();
    }, [interrupt]);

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
        interrupt,
    };
}
