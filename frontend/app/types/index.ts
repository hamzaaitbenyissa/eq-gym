export interface TranscriptMessage {
    role: "user" | "opponent" | "system";
    text: string;
    timestamp: Date;
}

// Individual EQ component evaluation
export interface EQComponent {
    id: string;
    name: string;
    score: number;
    why_it_matters: string;
    strengths: string[];
    weaknesses: string[];
    improvement_tips: string[];
    improved_examples: Array<{
        original: string;
        better: string;
        focus: string;
    }>;
}

// New dynamic feedback structure
export interface FeedbackData {
    eq_components: EQComponent[];
    transcript?: Array<{ role: string; content: string }>;
}

export interface Scenario {
    id: string;
    title: string;
    description: string;
    category: string;
    difficulty: string;
    icon?: string;
    opening_line: string;
    ai_role: string;
    tags?: string[];
}

export interface Voice {
    id: string;
    name: string;
    description: string;
}

export interface Category {
    id: string;
    name: string;
    icon: string;
}
