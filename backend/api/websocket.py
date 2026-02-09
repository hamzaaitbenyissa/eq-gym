"""
WebSocket handler for real-time audio chat.
Uses GeminiLive service with proper async task coordination.
"""
import json
import asyncio
import time
import base64
from fastapi import WebSocket, WebSocketDisconnect

from services import get_scenario, get_voice, generate_feedback
from services.gemini_live import GeminiLive
from services.voice_selector import select_voice_for_scenario
from config import (
    RECEIVE_SAMPLE_RATE,
    SESSION_TIME_LIMIT,
)


async def websocket_endpoint(websocket: WebSocket):
    """
    Main WebSocket endpoint for real-time chat sessions.
    """
    await websocket.accept()
    
    # Extract query parameters
    query_params = dict(websocket.query_params)
    scenario_id = query_params.get("scenario_id", "salary_negotiation")
    voice_id = query_params.get("voice_id", "Kore")
    user_gender = query_params.get("user_gender", None)
    
    print(f"🔌 Client connected: scenario={scenario_id}, voice={voice_id}, gender={user_gender}")

    # Wait for config message to check for custom scenario
    current_sample_rate = 16000
    custom_scenario = None
    
    try:
        # Wait for first message (should be config)
        config_data = await asyncio.wait_for(websocket.receive_text(), timeout=5.0)
        config_message = json.loads(config_data)
        
        if config_message.get("type") == "config":
            if "audio" in config_message and "sampleRate" in config_message["audio"]:
                current_sample_rate = config_message["audio"]["sampleRate"]
                print(f"🎤 Audio config: {current_sample_rate}Hz")
            
            # Check for custom scenario
            if "custom_scenario" in config_message:
                custom_scenario = config_message["custom_scenario"]
                print(f"✨ Custom scenario received: {custom_scenario.get('title', 'Unknown')}")
    except asyncio.TimeoutError:
        print("⚠️ No config message received, using defaults")
    except Exception as e:
        print(f"⚠️ Error receiving config: {e}")
    
    # Use custom scenario if provided, otherwise look up by ID
    if custom_scenario:
        current_scenario = custom_scenario
    else:
        current_scenario = get_scenario(scenario_id)
    
    # Select voice based on scenario context and user gender
    # For relationship scenarios, override user's voice choice with context-appropriate voice
    context_voice_id = select_voice_for_scenario(current_scenario, user_gender, voice_id)
    selected_voice = get_voice(context_voice_id)
    
    if context_voice_id != voice_id:
        print(f"🎭 Voice overridden for scenario context: {voice_id} → {context_voice_id}")
    
    # Build system prompt
    system_prompt = f"""You are '{current_scenario['ai_role']}' in a LIVE VOICE conversation.

SCENARIO: {current_scenario['title']}
CONTEXT: {current_scenario['description']}

THIS IS A REAL-TIME VOICE CALL. The user is speaking to you through audio.

CRITICAL RULES:
1. Keep responses SHORT - one or two sentences maximum
2. Listen actively - when you hear the user speak, STOP and let them finish
3. After you speak, PAUSE and wait for their response
4. Be challenging but realistic for this scenario
5. Stay in character as the {current_scenario['ai_role']}
6. Respond directly to what they JUST said

TURN-TAKING:
- Speak in short bursts, then pause
- If interrupted, acknowledge it naturally
- Do NOT monologue - this is a conversation

Do NOT narrate actions or describe scenes. Have a natural voice conversation.

START the conversation with: "{current_scenario['opening_line']}"
"""

    print(f"📝 System prompt ({len(system_prompt)} chars):")
    print(system_prompt[:200] + "...")

    # Session state
    transcript_log = []
    session_start_time = time.time()
    session_active = True
    
    # Shared queues
    audio_input_queue = asyncio.Queue()
    event_queue = asyncio.Queue()
    
    
    async def audio_output_callback(data: bytes):
        """Send audio to frontend."""
        audio_base64 = base64.b64encode(data).decode('utf-8')
        try:
            await websocket.send_text(json.dumps({
                "type": "audio",
                "format": "pcm16",
                "sampleRate": RECEIVE_SAMPLE_RATE,
                "data": audio_base64,
            }))
        except Exception as e:
            print(f"Error sending audio: {e}")
    
    async def audio_interrupt_callback():
        """Notify frontend of interruption."""
        try:
            await websocket.send_text(json.dumps({"type": "interrupted"}))
        except Exception as e:
            print(f"Error sending interrupt: {e}")
    
    async def receive_from_client():
        """Receive messages from frontend WebSocket."""
        nonlocal session_active, current_sample_rate
        
        try:
            while session_active:
                try:
                    data = await asyncio.wait_for(
                        websocket.receive_text(), 
                        timeout=1.0
                    )
                    message = json.loads(data)
                    
                    if message.get("type") == "config":
                        if "audio" in message and "sampleRate" in message["audio"]:
                            current_sample_rate = message["audio"]["sampleRate"]
                            print(f"🎤 Audio config: {current_sample_rate}Hz")
                            
                    elif message.get("type") == "audio":
                        audio_data = base64.b64decode(message.get("data", ""))
                        await audio_input_queue.put(audio_data)
                        
                    elif message.get("type") == "end_session":
                        print("📴 User requested end session")
                        session_active = False
                        break
                        
                except asyncio.TimeoutError:
                    # Continue waiting, check session_active
                    continue
                    
        except WebSocketDisconnect:
            print("🔌 Client disconnected")
        except Exception as e:
            print(f"❌ Client receive error: {e}")
        finally:
            session_active = False
            await event_queue.put({"type": "session_end"})

    async def check_time_limit():
        """Check session time limit."""
        nonlocal session_active
        
        while session_active:
            elapsed = time.time() - session_start_time
            
            if elapsed >= SESSION_TIME_LIMIT:
                print(f"⏱️ Time limit reached")
                try:
                    await websocket.send_text(json.dumps({
                        "type": "system",
                        "content": "Time limit reached. Generating feedback...",
                    }))
                except:
                    pass
                session_active = False
                break
            
            await asyncio.sleep(1)

    async def process_gemini_events():
        """Process events from Gemini session."""
        nonlocal session_active
        
        gemini = GeminiLive(input_sample_rate=current_sample_rate)
        
        try:
            async for event in gemini.start_session(
                audio_input_queue=audio_input_queue,
                audio_output_callback=audio_output_callback,
                audio_interrupt_callback=audio_interrupt_callback,
                system_instruction=system_prompt,
                voice_name=selected_voice["id"],
            ):
                if not session_active:
                    break
                    
                # Forward events to main event queue
                await event_queue.put(event)
                
        except Exception as e:
            print(f"❌ Gemini error: {e}")
            await event_queue.put({"type": "error", "error": str(e)})
        finally:
            session_active = False
            await event_queue.put({"type": "gemini_end"})

    try:
        # Send initial connection message
        await websocket.send_text(json.dumps({
            "type": "system",
            "content": f"Connected: {current_scenario['title']}",
        }))
        
        # Start all background tasks
        client_task = asyncio.create_task(receive_from_client())
        time_task = asyncio.create_task(check_time_limit())
        gemini_task = asyncio.create_task(process_gemini_events())
        
        # Process events from all sources
        while session_active:
            try:
                event = await asyncio.wait_for(event_queue.get(), timeout=1.0)
                
                if event.get("type") == "session_end":
                    print("📴 Session end event received")
                    break
                    
                if event.get("type") == "gemini_end":
                    print("📴 Gemini session ended")
                    break
                
                # Handle transcription events
                if event.get("type") == "input_transcription":
                    text = event.get("text", "")
                    if text:
                        transcript_log.append({"role": "user", "content": text})
                        await websocket.send_text(json.dumps({
                            "type": "transcript",
                            "role": "user",
                            "content": text,
                        }))
                        
                elif event.get("type") == "output_transcription":
                    text = event.get("text", "")
                    if text:
                        transcript_log.append({"role": "model", "content": text})
                        await websocket.send_text(json.dumps({
                            "type": "transcript",
                            "role": "opponent",
                            "content": text,
                        }))
                        
                elif event.get("type") == "error":
                    print(f"❌ Error: {event.get('error')}")
                    await websocket.send_text(json.dumps({
                        "type": "error",
                        "content": event.get("error"),
                    }))
                    
            except asyncio.TimeoutError:
                continue
        
        # Cancel tasks
        session_active = False
        client_task.cancel()
        time_task.cancel()
        gemini_task.cancel()
        
        try:
            await client_task
        except (asyncio.CancelledError, Exception):
            pass
        try:
            await time_task
        except (asyncio.CancelledError, Exception):
            pass
        try:
            await gemini_task
        except (asyncio.CancelledError, Exception):
            pass
        
    except WebSocketDisconnect:
        print("🔌 Client disconnected")
    except Exception as e:
        print(f"❌ Session error: {e}")
    finally:
        session_active = False
        print("🏁 Session ended. Generating feedback...")
        
        # Generate feedback
        if len(transcript_log) > 2:
            try:
                feedback = await generate_feedback(
                    transcript_log, 
                    current_scenario['title'],
                    current_scenario  # Pass full scenario for category/tags
                )
                if feedback:
                    await websocket.send_text(json.dumps({
                        "type": "feedback_report",
                        "data": feedback,
                        "transcript": transcript_log,
                    }))
                else:
                    await websocket.send_text(json.dumps({
                        "type": "feedback_error",
                        "error": "Failed to generate feedback - empty response",
                    }))
            except Exception as e:
                print(f"❌ Feedback error: {e}")
                try:
                    await websocket.send_text(json.dumps({
                        "type": "feedback_error",
                        "error": str(e),
                    }))
                except:
                    pass
        else:
            await websocket.send_text(json.dumps({
                "type": "feedback_error",
                "error": "Not enough conversation to generate feedback. Please try a longer session.",
            }))
        
        try:
            await websocket.close()
        except:
            pass
        
        print("✅ Socket closed")
