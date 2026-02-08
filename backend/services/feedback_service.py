"""
AI feedback generation service.
Handles generating structured feedback reports using Gemini API.
"""
import json
from typing import List, Dict, Optional
from services.gemini_client import get_feedback_client
from config import FEEDBACK_MODEL


async def generate_feedback(
    transcript: List[Dict[str, str]], 
    scenario_title: str
) -> Optional[dict]:
    """
    Generate structured feedback using Gemini based on session transcript.
    
    Args:
        transcript: List of transcript messages with 'role' and 'content'
        scenario_title: Title of the scenario that was practiced
        
    Returns:
        Feedback report dictionary with scores, strengths, improvements, and rewrite
        Returns None if generation fails or transcript is empty
    """
    if not transcript:
        return None

    prompt = f"""
    Analyze this role-play conversation for the scenario: "{scenario_title}".
    
    TRANSCRIPT:
    {json.dumps(transcript, indent=2)}
    
    Provide structured feedback in VALID JSON format with the following fields:
    - scores: Object with 'empathy', 'clarity', 'assertiveness', 'emotional_control' (1-5 integer ratings).
    - strengths: Array of 2-3 specific things the user did well.
    - improvements: Array of 1-2 concrete actionable tips.
    - rewrite: Object with 'original' (a suboptimal user line) and 'better' (a more effective version).
    
    IMPORTANT: Respond ONLY with the JSON object. No markdown, no code blocks, no explanations.
    """
    
    try:
        client = get_feedback_client()
        response = await client.aio.models.generate_content(
            model=FEEDBACK_MODEL,
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "temperature": 0.7,
            }
        )
        
        # Extract text, ignoring thought signatures
        feedback_text = response.text
        return json.loads(feedback_text)
    except json.JSONDecodeError as e:
        print(f"Failed to parse feedback JSON: {e}")
        print(f"Response text: {response.text if 'response' in locals() else 'No response'}")
        return None
    except Exception as e:
        print(f"Feedback generation error: {e}")
        return None
