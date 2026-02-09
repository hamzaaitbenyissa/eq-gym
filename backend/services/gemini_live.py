"""
GeminiLive service class for real-time audio streaming.
Based on the reference implementation from immersive-language-learning project.
Uses async queues and a single session without reconnection for stable audio.
"""
import asyncio
import inspect
import json
import logging
from typing import Optional, Dict, Callable, AsyncGenerator

from google import genai
from google.genai import types

from config import (
    GOOGLE_CLOUD_PROJECT,
    GOOGLE_CLOUD_LOCATION_LIVE,
    LIVE_MODEL,
    SEND_SAMPLE_RATE,
)

logger = logging.getLogger(__name__)


class GeminiLive:
    """
    A clean, async Gemini Live API client.
    Uses queues for input and yields events for output.
    """
    
    def __init__(
        self,
        project_id: str = GOOGLE_CLOUD_PROJECT,
        location: str = GOOGLE_CLOUD_LOCATION_LIVE,
        model: str = LIVE_MODEL,
        input_sample_rate: int = SEND_SAMPLE_RATE,
    ):
        self.project_id = project_id
        self.location = location
        self.model = model
        self.input_sample_rate = input_sample_rate
        
        print(f"🚀 GeminiLive initialized:")
        print(f"   Project: {project_id}")
        print(f"   Location: {location}")
        print(f"   Model: {model}")
        print(f"   Sample Rate: {input_sample_rate}Hz")
        
        # Initialize Vertex AI client
        self.client = genai.Client(
            vertexai=True,
            project=project_id,
            location=location,
        )

    async def start_session(
        self,
        audio_input_queue: asyncio.Queue,
        audio_output_callback: Callable,
        audio_interrupt_callback: Optional[Callable] = None,
        system_instruction: Optional[str] = None,
        voice_name: str = "Kore",
    ) -> AsyncGenerator[Dict, None]:
        """
        Connects to Gemini Live and proxies data between queues/callbacks.
        
        Args:
            audio_input_queue: Queue of raw audio bytes to send to Gemini
            audio_output_callback: Callback for audio bytes from Gemini
            audio_interrupt_callback: Callback when user interrupts AI
            system_instruction: System prompt for the AI
            voice_name: Voice to use for responses
            
        Yields:
            Events dict containing transcriptions, turn status, etc.
        """
        
        # Build config
        config_args = {
            "response_modalities": [types.Modality.AUDIO],
            "speech_config": types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_name)
                )
            ),
            "input_audio_transcription": types.AudioTranscriptionConfig(),
            "output_audio_transcription": types.AudioTranscriptionConfig(),
        }
        
        # Add system instruction if provided
        if system_instruction:
            config_args["system_instruction"] = types.Content(
                parts=[types.Part(text=system_instruction)]
            )
            print(f"📝 System instruction set ({len(system_instruction)} chars)")
        
        config = types.LiveConnectConfig(**config_args)
        
        print(f"⚡ Connecting to Gemini Live API...")
        
        # Single session - no reconnection loop
        async with self.client.aio.live.connect(model=self.model, config=config) as session:
            print(f"✅ Connected to Gemini Live API")
            
            # Event queue for yielding to caller
            event_queue = asyncio.Queue()
            
            async def send_audio():
                """Send audio chunks from queue to Gemini."""
                try:
                    while True:
                        chunk = await audio_input_queue.get()
                        await session.send_realtime_input(
                            audio=types.Blob(
                                data=chunk,
                                mime_type=f"audio/pcm;rate={self.input_sample_rate}"
                            )
                        )
                except asyncio.CancelledError:
                    pass
            
            async def receive_loop():
                """Receive responses from Gemini and process them."""
                try:
                    while True:
                        async for response in session.receive():
                            server_content = response.server_content
                            
                            if server_content:
                                # Handle audio output
                                if server_content.model_turn:
                                    for part in server_content.model_turn.parts:
                                        if part.inline_data:
                                            # Send audio to callback
                                            if inspect.iscoroutinefunction(audio_output_callback):
                                                await audio_output_callback(part.inline_data.data)
                                            else:
                                                audio_output_callback(part.inline_data.data)
                                
                                # Handle user input transcription
                                if server_content.input_transcription:
                                    text = server_content.input_transcription.text
                                    if text:
                                        await event_queue.put({
                                            "type": "input_transcription",
                                            "text": text,
                                        })
                                
                                # Handle AI output transcription
                                if server_content.output_transcription:
                                    text = server_content.output_transcription.text
                                    if text:
                                        await event_queue.put({
                                            "type": "output_transcription",
                                            "text": text,
                                        })
                                
                                # Handle turn complete
                                if server_content.turn_complete:
                                    await event_queue.put({"type": "turn_complete"})
                                
                                # Handle interruption
                                if server_content.interrupted:
                                    print("🔇 User interrupted AI")
                                    await event_queue.put({"type": "interrupted"})
                                    if audio_interrupt_callback:
                                        if inspect.iscoroutinefunction(audio_interrupt_callback):
                                            await audio_interrupt_callback()
                                        else:
                                            audio_interrupt_callback()
                
                except Exception as e:
                    logger.error(f"Error in receive loop: {e}")
                    await event_queue.put({"type": "error", "error": str(e)})
                finally:
                    await event_queue.put(None)  # Signal end
            
            # Start concurrent tasks
            send_task = asyncio.create_task(send_audio())
            receive_task = asyncio.create_task(receive_loop())
            
            try:
                # Yield events until session ends
                while True:
                    event = await event_queue.get()
                    if event is None:
                        break
                    yield event
            finally:
                send_task.cancel()
                receive_task.cancel()
                try:
                    await send_task
                except asyncio.CancelledError:
                    pass
                try:
                    await receive_task
                except asyncio.CancelledError:
                    pass
