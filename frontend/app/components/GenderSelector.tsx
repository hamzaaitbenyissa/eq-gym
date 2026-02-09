"use client";

import { useState } from "react";

export type UserGender = "male" | "female" | "non-binary" | "prefer_not_to_say";

interface GenderSelectorProps {
    onSelect: (gender: UserGender) => void;
    isDarkTheme?: boolean;
}

const GENDER_OPTIONS: { id: UserGender; label: string; icon: string }[] = [
    { id: "male", label: "Male", icon: "👨" },
    { id: "female", label: "Female", icon: "👩" },
    { id: "non-binary", label: "Non-binary", icon: "🧑" },
    { id: "prefer_not_to_say", label: "Prefer not to say", icon: "🤷" },
];

export default function GenderSelector({ onSelect, isDarkTheme = true }: GenderSelectorProps) {
    const [selectedGender, setSelectedGender] = useState<UserGender | null>(null);
    const [isHovering, setIsHovering] = useState<UserGender | null>(null);

    const handleSelect = (gender: UserGender) => {
        setSelectedGender(gender);
    };

    const handleContinue = () => {
        if (selectedGender) {
            onSelect(selectedGender);
        }
    };

    return (
        <main className={`min-h-screen flex items-center justify-center p-6 ${isDarkTheme ? 'bg-[#0a0a0f] text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className="max-w-md w-full text-center">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-[#d4a853] mb-3" style={{ fontFamily: 'Georgia, serif' }}>
                        Welcome to EQ Gym
                    </h1>
                    <p className={`text-sm ${isDarkTheme ? 'text-zinc-400' : 'text-gray-600'}`}>
                        To personalize your practice scenarios, please share your gender. This helps us adapt relationship dynamics and AI personas for more realistic roleplay.
                    </p>
                </div>

                {/* Gender Options */}
                <div className="grid grid-cols-2 gap-3 mb-8">
                    {GENDER_OPTIONS.map((option) => (
                        <button
                            key={option.id}
                            onClick={() => handleSelect(option.id)}
                            onMouseEnter={() => setIsHovering(option.id)}
                            onMouseLeave={() => setIsHovering(null)}
                            className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${selectedGender === option.id
                                    ? 'border-[#d4a853] bg-[#d4a853]/10'
                                    : isDarkTheme
                                        ? `border-[#252535] hover:border-[#d4a853]/50 ${isHovering === option.id ? 'bg-[#1a1a28]' : 'bg-[#12121e]'}`
                                        : `border-gray-200 hover:border-amber-300 ${isHovering === option.id ? 'bg-gray-50' : 'bg-white'}`
                                }`}
                        >
                            <span className="text-3xl mb-2 block">{option.icon}</span>
                            <span className={`text-sm font-medium ${selectedGender === option.id
                                    ? 'text-[#d4a853]'
                                    : isDarkTheme ? 'text-zinc-300' : 'text-gray-700'
                                }`}>
                                {option.label}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Privacy note */}
                <p className={`text-xs mb-6 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-500'}`}>
                    🔒 Your selection is stored locally and never sent to any server.
                </p>

                {/* Continue Button */}
                <button
                    onClick={handleContinue}
                    disabled={!selectedGender}
                    className={`w-full py-4 rounded-full font-bold transition-all transform ${selectedGender
                            ? 'bg-gradient-to-r from-[#d4a853] to-[#b8923a] hover:from-[#e8c97a] hover:to-[#d4a853] text-[#0a0a0f] hover:scale-[1.02] cursor-pointer'
                            : isDarkTheme
                                ? 'bg-[#1a1a28] text-zinc-600 cursor-not-allowed'
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                >
                    Continue to Scenarios
                </button>
            </div>
        </main>
    );
}
