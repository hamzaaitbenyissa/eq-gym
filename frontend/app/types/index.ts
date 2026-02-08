export interface TranscriptMessage {
    role: "user" | "opponent" | "system";
    text: string;
    timestamp: Date;
}

export interface FeedbackData {
    scores: {
        empathy: number;
        clarity: number;
        assertiveness: number;
        emotional_control: number;
    };
    strengths: string[];
    improvements: string[];
    rewrite: {
        original: string;
        better: string;
    };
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
