"""
Gemini API client initialization and management.
Handles Vertex AI authentication and regional configuration.
"""
from google import genai
from config import (
    GOOGLE_CLOUD_PROJECT,
    GOOGLE_CLOUD_LOCATION_LIVE,
    GOOGLE_CLOUD_LOCATION_FEEDBACK,
)


def get_live_client() -> genai.Client:
    """
    Get Gemini Live API client for real-time audio streaming.
    
    Returns:
        Configured Gemini client for Live API (us-central1 region)
    """
    return genai.Client(
        vertexai=True,
        project=GOOGLE_CLOUD_PROJECT,
        location=GOOGLE_CLOUD_LOCATION_LIVE,
    )


def get_feedback_client() -> genai.Client:
    """
    Get Gemini client for feedback generation.
    
    Returns:
        Configured Gemini client for feedback API (global region)
    """
    return genai.Client(
        vertexai=True,
        project=GOOGLE_CLOUD_PROJECT,
        location=GOOGLE_CLOUD_LOCATION_FEEDBACK,
    )
