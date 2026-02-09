"""
Custom scenario generator service.
Uses Gemini to generate scenarios from natural language descriptions.
"""
import json
import time
from typing import Optional
from services.gemini_client import get_feedback_client
from config import FEEDBACK_MODEL


SCENARIO_SCHEMA = {
    "id": "string - unique identifier with custom_ prefix",
    "title": "string - short title (3-5 words)",
    "description": "string - brief context for the user (1-2 sentences)",
    "icon": "string - single relevant emoji",
    "difficulty": "string - one of: easy, medium, hard, expert",
    "category": "string - custom",
    "tags": "array - 3 relevant EQ skill tags",
    "ai_role": "string - detailed persona description for AI to roleplay",
    "user_role": "string - what the user is practicing",
    "opening_line": "string - first thing the AI character says",
    "voice_style": "string - tone and style description for voice"
}


async def generate_custom_scenario(user_description: str) -> Optional[dict]:
    """
    Generate a custom scenario from a user's natural language description.
    
    Args:
        user_description: User's description of their situation
        
    Returns:
        Scenario dictionary matching the standard schema, or None on error
    """
    prompt = f"""You are a scenario generator for an EQ (Emotional Intelligence) training app.

The user wants to practice a conversation for this situation:
"{user_description}"

Generate ONE practice scenario in JSON format. The scenario should:
1. Create a realistic, challenging AI character for the user to practice with
2. The AI character should be the person the user needs to talk TO (not the user themselves)
3. Make the opening line natural and in-character
4. Include relevant EQ skill tags

RESPOND WITH ONLY VALID JSON. No markdown, no explanations, just the JSON object.

Required JSON schema:
{{
    "id": "custom_{int(time.time())}",
    "title": "Short descriptive title",
    "description": "Brief context (what the user is facing)",
    "icon": "🎯",
    "difficulty": "medium",
    "category": "custom",
    "tags": ["Skill1", "Skill2", "Skill3"],
    "ai_role": "Character name and detailed persona. Include personality, current emotional state, and how they typically react.",
    "user_role": "What the user is practicing (e.g., 'Student addressing unfair treatment')",
    "opening_line": "The first thing the AI character says to start the conversation",
    "voice_style": "Description of how the character speaks (tone, pace, emotion)"
}}

User's situation: {user_description}

JSON:"""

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
        
        scenario_text = response.text.strip()
        scenario = json.loads(scenario_text)
        
        # Ensure required fields exist
        required_fields = ["id", "title", "description", "ai_role", "user_role", "opening_line"]
        for field in required_fields:
            if field not in scenario:
                print(f"Missing required field: {field}")
                return None
        
        # Ensure id has custom_ prefix
        if not scenario["id"].startswith("custom_"):
            scenario["id"] = f"custom_{int(time.time())}"
        
        # Set category to custom
        scenario["category"] = "custom"
        
        # Add defaults for optional fields
        scenario.setdefault("icon", "🎯")
        scenario.setdefault("difficulty", "medium")
        scenario.setdefault("tags", ["Custom Scenario"])
        scenario.setdefault("voice_style", "Natural, conversational")
        
        return scenario
        
    except json.JSONDecodeError as e:
        print(f"Failed to parse scenario JSON: {e}")
        return None
    except Exception as e:
        print(f"Scenario generation error: {e}")
        return None
