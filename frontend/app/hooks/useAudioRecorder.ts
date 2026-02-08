"use client";

import { useRef, useCallback, useState } from "react";

// Constants required by Gemini Multimodal Live API
const TARGET_SAMPLE_RATE = 16000; // 16kHz
const TARGET_CHANNELS = 1; // Mono
const CHUNK_SIZE = 4096; // Size of audio chunks to send

interface AudioRecorderState {
    isRecording: boolean;
    error: string | null;
    audioLevel: number; // 0-1 for visualization
}

interface UseAudioRecorderReturn extends AudioRecorderState {
    startRecording: (onAudioData: (data: ArrayBuffer) => void) => Promise<number>;
    stopRecording: () => void;
    sampleRate: number | null;
}

/**
 * Custom hook to capture microphone audio and convert it to
 * 16kHz, 16-bit PCM mono format required by Gemini Live API.
 */
export function useAudioRecorder(): UseAudioRecorderReturn {
    const [state, setState] = useState<AudioRecorderState & { sampleRate: number | null }>({
        isRecording: false,
        error: null,
        audioLevel: 0,
        sampleRate: null,
    });

    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const workletNodeRef = useRef<AudioWorkletNode | null>(null);
    const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    /**
     * Downsample audio from the native sample rate to 16kHz
     */
    const downsample = useCallback(
        (buffer: Float32Array, fromSampleRate: number, toSampleRate: number): Float32Array => {
            if (fromSampleRate === toSampleRate) {
                return buffer;
            }
            const ratio = fromSampleRate / toSampleRate;
            const newLength = Math.round(buffer.length / ratio);
            const result = new Float32Array(newLength);

            for (let i = 0; i < newLength; i++) {
                const srcIndex = i * ratio;
                const srcIndexFloor = Math.floor(srcIndex);
                const srcIndexCeil = Math.min(srcIndexFloor + 1, buffer.length - 1);
                const frac = srcIndex - srcIndexFloor;
                // Linear interpolation for smoother downsampling
                result[i] = buffer[srcIndexFloor] * (1 - frac) + buffer[srcIndexCeil] * frac;
            }
            return result;
        },
        []
    );

    /**
     * Convert Float32Array to 16-bit PCM Int16Array
     */
    const floatTo16BitPCM = useCallback((float32Array: Float32Array): Int16Array => {
        const int16Array = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
            // Clamp to -1 to 1 range
            const s = Math.max(-1, Math.min(1, float32Array[i]));
            // Convert to 16-bit PCM
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        return int16Array;
    }, []);

    /**
     * Update audio level for visualization
     */
    const updateAudioLevel = useCallback(() => {
        if (!analyserRef.current) return;

        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate RMS (root mean square) for a more accurate level reading
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i];
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const normalizedLevel = Math.min(1, rms / 128); // Normalize to 0-1

        setState((prev) => ({ ...prev, audioLevel: normalizedLevel }));

        animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }, []);

    /**
     * Start recording audio and stream the processed data via callback
     */
    const startRecording = useCallback(
        async (onAudioData: (data: ArrayBuffer) => void): Promise<number> => {
            try {
                setState((prev) => ({ ...prev, error: null }));

                // Request microphone access
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        channelCount: TARGET_CHANNELS,
                        sampleRate: { ideal: TARGET_SAMPLE_RATE },
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                });

                mediaStreamRef.current = stream;

                // Create audio context
                const audioContext = new AudioContext();
                audioContextRef.current = audioContext;

                // Update state with actual sample rate
                setState(prev => ({ ...prev, sampleRate: audioContext.sampleRate }));

                // Create source from stream
                const sourceNode = audioContext.createMediaStreamSource(stream);
                sourceNodeRef.current = sourceNode;

                // Create analyser for audio level visualization
                const analyser = audioContext.createAnalyser();
                analyser.fftSize = 256;
                analyserRef.current = analyser;
                sourceNode.connect(analyser);

                // Since AudioWorklet requires a separate file, we'll use ScriptProcessorNode
                // Note: ScriptProcessorNode is deprecated but works well for this use case
                // For production, consider using AudioWorklet with a separate file
                const processorNode = audioContext.createScriptProcessor(CHUNK_SIZE, 1, 1);

                processorNode.onaudioprocess = (event) => {
                    const inputData = event.inputBuffer.getChannelData(0);

                    // Convert to 16-bit PCM (without downsampling for now to avoid distortion)
                    // We will send the native sample rate to the backend
                    const pcmData = floatTo16BitPCM(inputData);

                    // Send as ArrayBuffer
                    onAudioData(pcmData.buffer.slice(0) as ArrayBuffer);
                };

                // Connect nodes
                sourceNode.connect(processorNode);
                processorNode.connect(audioContext.destination);

                // Store reference for cleanup (cast since we're using ScriptProcessor)
                workletNodeRef.current = processorNode as unknown as AudioWorkletNode;

                // Start audio level monitoring
                updateAudioLevel();

                setState((prev) => ({ ...prev, isRecording: true }));
                console.log(`Audio recording started - Streaming ${audioContext.sampleRate}Hz PCM`);

                return audioContext.sampleRate;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "Failed to access microphone";
                setState((prev) => ({ ...prev, error: errorMessage }));
                console.error("Audio recording error:", error);
                throw error;
            }
        },
        [floatTo16BitPCM, updateAudioLevel]
    );

    /**
     * Stop recording and clean up resources
     */
    const stopRecording = useCallback(() => {
        // Stop animation frame
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        // Disconnect and close audio nodes
        if (workletNodeRef.current) {
            workletNodeRef.current.disconnect();
            workletNodeRef.current = null;
        }

        if (sourceNodeRef.current) {
            sourceNodeRef.current.disconnect();
            sourceNodeRef.current = null;
        }

        if (analyserRef.current) {
            analyserRef.current.disconnect();
            analyserRef.current = null;
        }

        // Close audio context
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        // Stop all media tracks
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }

        setState({ isRecording: false, error: null, audioLevel: 0, sampleRate: null });
        console.log("Audio recording stopped");
    }, []);

    return {
        ...state,
        startRecording,
        stopRecording,
    };
}
