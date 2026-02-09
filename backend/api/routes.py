"""
REST API routes for EQ Gym backend.
Handles HTTP endpoints for scenarios, voices, and voice previews.
"""
import base64
from fastapi import APIRouter
from pydantic import BaseModel
from services import get_all_scenarios, get_all_voices, get_voice
from services.gemini_client import get_live_client
from services.scenario_generator import generate_custom_scenario
from config import LIVE_MODEL, RECEIVE_SAMPLE_RATE

router = APIRouter()


class GenerateScenarioRequest(BaseModel):
    description: str


@router.get("/scenarios")
async def get_scenarios():
    """Get all available scenarios."""
    return get_all_scenarios()


@router.get("/voices")
async def get_voices():
    """Get all available voices."""
    return get_all_voices()


@router.post("/generate-scenario")
async def generate_scenario(request: GenerateScenarioRequest):
    """
    Generate a custom scenario from a natural language description.
    
    Args:
        request: Contains the user's situation description
        
    Returns:
        Generated scenario JSON or error
    """
    if not request.description or len(request.description.strip()) < 10:
        return {"error": "Please provide a more detailed description (at least 10 characters)"}
    
    scenario = await generate_custom_scenario(request.description)
    
    if scenario:
        return {"scenario": scenario}
    else:
        return {"error": "Failed to generate scenario. Please try again."}


@router.get("/preview-voice/{voice_id}")
async def preview_voice(voice_id: str):
    """
    Generate a short audio preview for a voice using Gemini Live API.
    
    Args:
        voice_id: The voice identifier to preview
        
    Returns:
        Dictionary with voice_id, audio_chunks (base64), and sample_rate
    """
    voice = get_voice(voice_id)
    preview_text = f"Hi, I'm {voice['name']}. Ready to challenge you?"
    
    try:
        config = {
            "response_modalities": ["AUDIO"],
            "system_instruction": "You are a voice preview bot. Say the exact phrase given, nothing more.",
            "speech_config": {
                "voice_config": {"prebuilt_voice_config": {"voice_name": voice["id"]}}
            },
        }
        
        audio_chunks = []
        client = get_live_client()
        
        async with client.aio.live.connect(model=LIVE_MODEL, config=config) as session:
            # Send the preview text
            await session.send_client_content(
                turns=[{"role": "user", "parts": [{"text": preview_text}]}],
                turn_complete=True
            )
            
            # Collect audio response
            async for response in session.receive():
                if response.server_content and response.server_content.model_turn:
                    for part in response.server_content.model_turn.parts:
                        if part.inline_data and isinstance(part.inline_data.data, bytes):
                            audio_chunks.append(
                                base64.b64encode(part.inline_data.data).decode('utf-8')
                            )
                
                if response.server_content and response.server_content.turn_complete:
                    break
        
        return {
            "voice_id": voice_id,
            "audio_chunks": audio_chunks,
            "sample_rate": RECEIVE_SAMPLE_RATE
        }
    except Exception as e:
        print(f"Voice preview error: {e}")
        return {"error": str(e)}

