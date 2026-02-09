"""
Voice selection service for gender-aware scenario adaptation.
Selects appropriate AI voice based on scenario context and user gender.
"""
import random
from typing import Optional
from config import VOICE_GENDER_MAP


def select_voice_for_scenario(
    scenario: dict,
    user_gender: Optional[str],
    default_voice: str = "Kore"
) -> str:
    """
    Select the appropriate AI voice based on scenario context and user gender.
    
    For relationship scenarios with ai_gender_role defined:
    - partner_opposite: AI voice is opposite gender to user
    - partner_same: AI voice matches user gender
    - parent/neutral: Use neutral voice selection
    
    For other scenarios, returns the default (user-selected) voice.
    
    Args:
        scenario: Scenario dictionary with optional ai_gender_role field
        user_gender: User's gender ("male", "female", "non-binary", "prefer_not_to_say")
        default_voice: Fallback voice if no context-based selection applies
        
    Returns:
        Voice ID string
    """
    ai_gender_role = scenario.get("ai_gender_role")
    
    # If no gender role defined, use default voice
    if not ai_gender_role:
        return default_voice
    
    # If user didn't specify gender, use neutral selection
    if not user_gender or user_gender in ("non-binary", "prefer_not_to_say"):
        return random.choice(VOICE_GENDER_MAP.get("neutral", [default_voice]))
    
    # Determine target voice gender based on role
    if ai_gender_role == "partner_opposite":
        target_gender = "female" if user_gender == "male" else "male"
    elif ai_gender_role == "partner_same":
        target_gender = user_gender
    elif ai_gender_role in ("parent", "neutral"):
        target_gender = "neutral"
    else:
        return default_voice
    
    # Select random voice from target gender pool
    voice_pool = VOICE_GENDER_MAP.get(target_gender, [default_voice])
    return random.choice(voice_pool) if voice_pool else default_voice
