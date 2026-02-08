import { useState, useEffect } from "react";
import { Voice } from "../types";

interface VoiceSelectorProps {
    voices: Voice[];
    selectedVoice: Voice | null;
    onVoiceSelect: (voice: Voice) => void;
    onPreview: (voiceId: string) => void;
    previewingVoice: string | null;
    apiBaseUrl: string;
}

export default function VoiceSelector({
    voices,
    selectedVoice,
    onVoiceSelect,
    onPreview,
    previewingVoice,
}: VoiceSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (isOpen && !target.closest('[data-voice-menu]')) {
                setIsOpen(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isOpen]);

    if (voices.length === 0) return null;

    return (
        <div className="relative" data-voice-menu>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-[#12121e] border border-[#252535] rounded-lg hover:border-[#3a3a50] transition-colors cursor-pointer"
            >
                <span className="text-sm text-zinc-400">Voice:</span>
                <span className="text-sm font-medium text-[#d4a853]">{selectedVoice?.name || 'Select'}</span>
                <svg className={`w-4 h-4 text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#12121e] border border-[#252535] rounded-xl shadow-xl overflow-hidden">
                    {voices.map((voice) => (
                        <div
                            key={voice.id}
                            className={`flex items-center justify-between p-3 hover:bg-[#1a1a28] cursor-pointer border-b border-[#1a1a28] last:border-0 ${selectedVoice?.id === voice.id ? 'bg-[#1a1a28]' : ''
                                }`}
                        >
                            <button
                                onClick={() => {
                                    onVoiceSelect(voice);
                                    setIsOpen(false);
                                }}
                                className="flex-1 text-left cursor-pointer"
                            >
                                <span className={`font-medium ${selectedVoice?.id === voice.id ? 'text-[#d4a853]' : 'text-white'}`}>
                                    {voice.name}
                                </span>
                                <span className="text-xs text-zinc-500 block">{voice.description}</span>
                            </button>

                            {/* Preview/Stop Button */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPreview(voice.id);
                                }}
                                className="ml-3 w-8 h-8 rounded-full bg-[#252535] hover:bg-[#3a3a50] flex items-center justify-center cursor-pointer transition-colors"
                                title={previewingVoice === voice.id ? 'Stop' : 'Preview'}
                            >
                                {previewingVoice === voice.id ? (
                                    <svg className="w-3 h-3 text-[#d4a853]" fill="currentColor" viewBox="0 0 24 24">
                                        <rect x="6" y="6" width="12" height="12" />
                                    </svg>
                                ) : (
                                    <svg className="w-3 h-3 text-[#d4a853]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
