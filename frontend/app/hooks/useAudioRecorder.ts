"use client";

import { useRef, useCallback, useState } from "react";

// Constants required by Gemini Multimodal Live API
const TARGET_SAMPLE_RATE = 16000; // 16kHz - Gemini input requirement
const TARGET_CHANNELS = 1; // Mono

interface AudioRecorderState {
    isRecording: boolean;
    error: string | null;
    audioLevel: number;
}

interface UseAudioRecorderReturn extends AudioRecorderState {
    startRecording: (onAudioData: (data: ArrayBuffer) => void) => Promise<number>;
    stopRecording: () => void;
    sampleRate: number | null;
}

/**
 * Hook to capture microphone audio and convert to 16kHz 16-bit PCM.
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
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    const floatTo16BitPCM = useCallback((float32Array: Float32Array): Int16Array => {
        const int16Array = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
            const s = Math.max(-1, Math.min(1, float32Array[i]));
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        return int16Array;
    }, []);

    const updateAudioLevel = useCallback(() => {
        if (!analyserRef.current) return;

        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i];
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const normalizedLevel = Math.min(1, rms / 128);

        setState((prev) => ({ ...prev, audioLevel: normalizedLevel }));
        animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }, []);

    const startRecording = useCallback(
        async (onAudioData: (data: ArrayBuffer) => void): Promise<number> => {
            try {
                setState((prev) => ({ ...prev, error: null }));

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

                const audioContext = new AudioContext({
                    sampleRate: TARGET_SAMPLE_RATE,
                });
                audioContextRef.current = audioContext;
                setState(prev => ({ ...prev, sampleRate: audioContext.sampleRate }));

                const sourceNode = audioContext.createMediaStreamSource(stream);
                sourceNodeRef.current = sourceNode;

                const analyser = audioContext.createAnalyser();
                analyser.fftSize = 256;
                analyserRef.current = analyser;
                sourceNode.connect(analyser);

                const processorNode = audioContext.createScriptProcessor(4096, 1, 1);
                processorRef.current = processorNode;

                processorNode.onaudioprocess = (event) => {
                    const inputData = event.inputBuffer.getChannelData(0);
                    const pcmData = floatTo16BitPCM(inputData);
                    onAudioData(pcmData.buffer.slice(0) as ArrayBuffer);
                };

                sourceNode.connect(processorNode);
                processorNode.connect(audioContext.destination);

                updateAudioLevel();
                setState((prev) => ({ ...prev, isRecording: true }));

                console.log(`🎤 Recording started at ${audioContext.sampleRate}Hz`);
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

    const stopRecording = useCallback(() => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }

        if (sourceNodeRef.current) {
            sourceNodeRef.current.disconnect();
            sourceNodeRef.current = null;
        }

        if (analyserRef.current) {
            analyserRef.current.disconnect();
            analyserRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }

        setState({ isRecording: false, error: null, audioLevel: 0, sampleRate: null });
        console.log("🛑 Recording stopped");
    }, []);

    return {
        ...state,
        startRecording,
        stopRecording,
    };
}
