"""
Configuration module for EQ Gym backend.
Centralizes all environment variables, constants, and configuration settings.
"""
import os
from dotenv import load_dotenv

load_dotenv()

# Session Configuration
SESSION_TIME_LIMIT = 120  # 2 minutes per session (limited by Gemini API rate limits)
TIME_WARNING = 90  # Show warning at 30 seconds remaining

# Gemini API Configuration
GOOGLE_CLOUD_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT")
GOOGLE_CLOUD_LOCATION_LIVE = os.getenv("GOOGLE_CLOUD_LOCATION_LIVE", "us-central1")
GOOGLE_CLOUD_LOCATION_FEEDBACK = os.getenv("GOOGLE_CLOUD_LOCATION_FEEDBACK", "global")

# Model Configuration
LIVE_MODEL = os.getenv("LIVE_MODEL", "gemini-live-2.5-flash-native-audio")
FEEDBACK_MODEL = os.getenv("FEEDBACK_MODEL", "gemini-3-pro-preview")  # Required for hackathon

# Audio Configuration
SEND_SAMPLE_RATE = 16000  # 16kHz input audio
RECEIVE_SAMPLE_RATE = 24000  # 24kHz output audio

# Connection Configuration
MIN_RECONNECT_INTERVAL = 5  # Minimum seconds between reconnect attempts
MAX_CONNECTIONS = 15  # Maximum number of reconnection attempts
MAX_RATE_LIMIT_RETRIES = 3  # Maximum rate limit retry attempts

# Available Gemini Live API voices
AVAILABLE_VOICES = [
    {"id": "Puck", "name": "Puck", "description": "Youthful, energetic"},
    {"id": "Charon", "name": "Charon", "description": "Deep, authoritative"},
    {"id": "Kore", "name": "Kore", "description": "Warm, professional"},
    {"id": "Fenrir", "name": "Fenrir", "description": "Bold, confident"},
    {"id": "Aoede", "name": "Aoede", "description": "Calm, melodic"},
]

# Voice gender mapping for scenario-based voice selection
VOICE_GENDER_MAP = {
    "male": ["Charon", "Fenrir"],  # Deep, bold voices
    "female": ["Kore", "Aoede"],   # Warm, melodic voices
    "neutral": ["Puck", "Kore"],   # Youthful/warm, gender-neutral
}

# CORS Configuration
CORS_ORIGINS = ["*"]  # Allow all origins for public demo

