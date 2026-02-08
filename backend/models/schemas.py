"""
Data models and schemas for EQ Gym backend.
Defines Pydantic models for type safety and validation.
"""
from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class Voice(BaseModel):
    """Voice configuration model."""
    id: str
    name: str
    description: str


class Scenario(BaseModel):
    """Scenario configuration model."""
    id: str
    title: str
    description: str
    category: str
    difficulty: str
    ai_role: str
    user_role: str
    voice_style: str
    opening_line: str


class TranscriptMessage(BaseModel):
    """Transcript message model."""
    role: str  # "user" or "model"
    content: str


class FeedbackScores(BaseModel):
    """Feedback scores model."""
    empathy: int
    clarity: int
    assertiveness: int
    emotional_control: int


class FeedbackRewrite(BaseModel):
    """Feedback rewrite suggestion model."""
    original: str
    better: str


class FeedbackReport(BaseModel):
    """Complete feedback report model."""
    scores: FeedbackScores
    strengths: List[str]
    improvements: List[str]
    rewrite: FeedbackRewrite
