import { useState, useEffect } from "react";
import { Voice } from "../types";

interface VoiceSelectorProps {
    voices: Voice[];
    selectedVoice: Voice | null;
    onVoiceSelect: (voice: Voice) => void;
    onPreview: (voiceId: string) => void;
    previewingVoice: string | null;
    apiBaseUrl: string;
    isDarkTheme?: boolean;
}

export default function VoiceSelector({
    voices,
    selectedVoice,
    onVoiceSelect,
    onPreview,
    previewingVoice,
    isDarkTheme = true,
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
                className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors cursor-pointer ${isDarkTheme
                        ? 'bg-[#12121e] border-[#252535] hover:border-[#3a3a50]'
                        : 'bg-white border-gray-300 hover:border-gray-400'
                    }`}
            >
                <span className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-500'}`}>Voice:</span>
                <span className="text-sm font-medium text-[#d4a853]">{selectedVoice?.name || 'Select'}</span>
                <svg className={`w-4 h-4 transition-transform ${isDarkTheme ? 'text-zinc-500' : 'text-gray-400'} ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className={`absolute right-0 mt-2 w-72 rounded-xl shadow-xl overflow-hidden z-50 ${isDarkTheme
                        ? 'bg-[#12121e] border border-[#252535]'
                        : 'bg-white border border-gray-200'
                    }`}>
                    {voices.map((voice) => (
                        <div
                            key={voice.id}
                            className={`flex items-center justify-between p-3 cursor-pointer border-b last:border-0 ${isDarkTheme
                                    ? `hover:bg-[#1a1a28] border-[#1a1a28] ${selectedVoice?.id === voice.id ? 'bg-[#1a1a28]' : ''}`
                                    : `hover:bg-gray-50 border-gray-100 ${selectedVoice?.id === voice.id ? 'bg-gray-50' : ''}`
                                }`}
                        >
                            <button
                                onClick={() => {
                                    onVoiceSelect(voice);
                                    setIsOpen(false);
                                }}
                                className="flex-1 text-left cursor-pointer"
                            >
                                <span className={`font-medium ${selectedVoice?.id === voice.id ? 'text-[#d4a853]' : isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                                    {voice.name}
                                </span>
                                <span className={`text-xs block ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>{voice.description}</span>
                            </button>

                            {/* Preview/Stop Button */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPreview(voice.id);
                                }}
                                className={`ml-3 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isDarkTheme
                                        ? 'bg-[#252535] hover:bg-[#3a3a50]'
                                        : 'bg-gray-200 hover:bg-gray-300'
                                    }`}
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
