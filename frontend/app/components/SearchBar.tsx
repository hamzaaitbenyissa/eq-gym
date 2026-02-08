interface SearchBarProps {
    value: string;
    onChange: (value: string) => void;
    isDarkTheme: boolean;
}

export default function SearchBar({ value, onChange, isDarkTheme }: SearchBarProps) {
    return (
        <div className="relative max-w-md mx-auto">
            <input
                type="text"
                placeholder="Search scenarios..."
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full rounded-full py-3 px-12 focus:outline-none focus:border-[#d4a853] transition-colors ${isDarkTheme
                        ? 'bg-[#12121e] border border-[#252535] text-white'
                        : 'bg-white border border-gray-300 text-gray-900'
                    }`}
            />
            <svg className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${isDarkTheme ? 'text-zinc-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {value && (
                <button
                    onClick={() => onChange("")}
                    className={`absolute right-4 top-1/2 -translate-y-1/2 ${isDarkTheme ? 'text-zinc-500 hover:text-white' : 'text-gray-400 hover:text-gray-900'}`}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            )}
        </div>
    );
}
