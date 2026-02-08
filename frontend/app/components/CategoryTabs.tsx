import { Category } from "../types";

interface CategoryTabsProps {
    categories: Category[];
    selectedCategory: string;
    onCategorySelect: (categoryId: string) => void;
}

export default function CategoryTabs({ categories, selectedCategory, onCategorySelect }: CategoryTabsProps) {
    return (
        <div className="flex flex-wrap gap-2 pb-2 justify-center">
            {categories.map((cat) => (
                <button
                    key={cat.id}
                    onClick={() => onCategorySelect(cat.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all border ${selectedCategory === cat.id
                            ? "bg-[#d4a853] text-[#0a0a0f] border-[#d4a853]"
                            : "bg-[#12121e] text-zinc-400 border-[#252535] hover:border-[#3a3a50] hover:text-zinc-200"
                        }`}
                >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                </button>
            ))}
        </div>
    );
}
