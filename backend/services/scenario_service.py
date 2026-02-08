"""
Scenario and voice management service.
Handles loading and retrieval of scenarios and voice configurations.
"""
import json
from typing import List, Optional
from models.schemas import Scenario, Voice
from config import AVAILABLE_VOICES


# Cache for loaded scenarios
_scenarios_cache: Optional[List[dict]] = None


def load_scenarios() -> List[dict]:
    """
    Load scenarios from scenarios.json file.
    
    Returns:
        List of scenario dictionaries
    """
    global _scenarios_cache
    
    if _scenarios_cache is None:
        with open("scenarios.json", "r") as f:
            _scenarios_cache = json.load(f)
    
    return _scenarios_cache


def get_all_scenarios() -> List[dict]:
    """
    Get all available scenarios.
    
    Returns:
        List of all scenarios
    """
    return load_scenarios()


def get_scenario(scenario_id: str) -> dict:
    """
    Get a specific scenario by ID.
    
    Args:
        scenario_id: The scenario identifier
        
    Returns:
        Scenario dictionary, or first scenario if not found
    """
    scenarios = load_scenarios()
    return next(
        (s for s in scenarios if s["id"] == scenario_id),
        scenarios[0]  # Default to first scenario
    )


def get_all_voices() -> List[dict]:
    """
    Get all available voices.
    
    Returns:
        List of all voice configurations
    """
    return AVAILABLE_VOICES


def get_voice(voice_id: str) -> dict:
    """
    Get a specific voice by ID.
    
    Args:
        voice_id: The voice identifier
        
    Returns:
        Voice dictionary, or Kore (index 2) as default if not found
    """
    return next(
        (v for v in AVAILABLE_VOICES if v["id"] == voice_id),
        AVAILABLE_VOICES[2]  # Default to Kore
    )
