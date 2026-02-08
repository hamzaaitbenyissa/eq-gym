"""
WebSocket handler for real-time audio chat.
Manages bidirectional audio streaming between client and Gemini Live API.
"""
import json
import asyncio
import time
import base64
from fastapi import WebSocket, WebSocketDisconnect
from services import get_scenario, get_voice, generate_feedback
from services.gemini_client import get_live_client
from config import (
    LIVE_MODEL,
    RECEIVE_SAMPLE_RATE,
    SESSION_TIME_LIMIT,
    TIME_WARNING,
    MIN_RECONNECT_INTERVAL,
    MAX_CONNECTIONS,
    MAX_RATE_LIMIT_RETRIES,
)


async def websocket_endpoint(websocket: WebSocket):
    """
    Main WebSocket endpoint for real-time chat sessions.
    
    Args:
        websocket: WebSocket connection
    
    Query Parameters:
        scenario_id: Selected scenario identifier (default: "salary_negotiation")
        voice_id: Selected voice identifier (default: "Kore")
    """
    await websocket.accept()
    
    # Extract query parameters from WebSocket connection
    query_params = dict(websocket.query_params)
    scenario_id = query_params.get("scenario_id", "salary_negotiation")
    voice_id = query_params.get("voice_id", "Kore")
    
    print(f"Client connected with scenario: {scenario_id}, voice: {voice_id}")

    current_scenario = get_scenario(scenario_id)
    selected_voice = get_voice(voice_id)
    
    # Build system prompt for the AI role
    SYSTEM_PROMPT = f"""
    You are playing the role of '{current_scenario['ai_role']}' in a high-stakes social simulation.
    
    SCENARIO: {current_scenario['title']}
    DESCRIPTION: {current_scenario['description']}
    YOUR ROLE DETAILED: {current_scenario['ai_role']}
    USER ROLE: {current_scenario['user_role']}
    VOICE STYLE: {current_scenario['voice_style']}

    Your goal is to be a difficult but realistic person in this specific scenario.
    React naturally to the user's tone, pace, and word choice.
    - If they sound nervous, press them harder.
    - If they are calm, try to escalate slightly.
    - Stay in character at all times. NEVER break character.
    - Keep responses SHORT (1-2 sentences max) to allow natural back-and-forth.
    - WAIT for the user to respond. Do NOT monologue or narrate.
    - You are NOT helpful. You are the adversary/challenge.
    - This is a CONVERSATION, not a speech. Speak briefly, then STOP and listen.
    """

    # Session state
    audio_input_queue = asyncio.Queue()
    running = True
    transcript_log = []
    session_start_time = time.time()
    user_requested_end = False

    async def receive_from_client():
        """Receive audio data from the frontend WebSocket."""
        nonlocal running, user_requested_end
        try:
            while running:
                data = await websocket.receive_text()
                message = json.loads(data)

                if message.get("type") == "audio":
                    audio_data = base64.b64decode(message.get("data", ""))
                    await audio_input_queue.put({
                        "data": audio_data,
                        "mime_type": "audio/pcm"
                    })
                elif message.get("type") == "text":
                    await audio_input_queue.put({
                        "text": message.get("content", ""),
                        "mime_type": "text/plain"
                    })
                elif message.get("type") == "end_session":
                    print("User requested end session. Generating feedback...")
                    user_requested_end = True
                    running = False
                    break
        except WebSocketDisconnect:
            running = False
        except Exception as e:
            running = False
            print(f"Error receiving from client: {e}")

    async def send_audio_to_gemini(session):
        """Forward audio from the input queue to the Gemini Live session."""
        nonlocal running
        audio_chunks_sent = 0
        try:
            while running:
                try:
                    msg = await asyncio.wait_for(audio_input_queue.get(), timeout=0.1)
                    if "data" in msg:
                        await session.send_realtime_input(audio=msg)
                        audio_chunks_sent += 1
                        if audio_chunks_sent % 50 == 0:  # Log every 50 chunks
                            print(f"Audio chunks sent: {audio_chunks_sent}")
                    elif "text" in msg:
                        await session.send_client_content(
                            turns=[{"role": "user", "parts": [{"text": msg["text"]}]}]
                        )
                except asyncio.TimeoutError:
                    continue
        except Exception as e:
            print(f"Error sending to Gemini: {e}")
        finally:
            print(f"send_audio_to_gemini finished. Total chunks sent: {audio_chunks_sent}")

    async def receive_from_gemini(session):
        """Receive responses from Gemini and forward them to the frontend."""
        nonlocal running
        try:
            async for response in session.receive():
                if not running:
                    return
                
                # Handle audio responses
                if response.server_content and response.server_content.model_turn:
                    for part in response.server_content.model_turn.parts:
                        if part.inline_data and isinstance(part.inline_data.data, bytes):
                            audio_base64 = base64.b64encode(part.inline_data.data).decode('utf-8')
                            await websocket.send_text(json.dumps({
                                "type": "audio",
                                "format": "pcm16",
                                "sampleRate": RECEIVE_SAMPLE_RATE,
                                "data": audio_base64
                            }))
                        elif part.text:
                            await websocket.send_text(json.dumps({
                                "type": "transcript",
                                "role": "opponent",
                                "content": part.text
                            }))

                # Handle transcriptions
                if response.server_content:
                    if response.server_content.input_transcription:
                        text = response.server_content.input_transcription.text
                        if text:
                            transcript_log.append({"role": "user", "content": text})
                            await websocket.send_text(json.dumps({
                                "type": "transcript", 
                                "role": "user", 
                                "content": text
                            }))
                    
                    if response.server_content.output_transcription:
                        text = response.server_content.output_transcription.text
                        if text:
                            transcript_log.append({"role": "model", "content": text})
                            await websocket.send_text(json.dumps({
                                "type": "transcript", 
                                "role": "opponent", 
                                "content": text
                            }))
            
            # Stream ended - normal, reconnection loop will handle it
            print(f"Gemini stream ended at {time.time() - session_start_time:.1f}s")

        except Exception as e:
            print(f"Error receiving from Gemini: {e}")

    # Main connection logic with reconnection support
    try:
        config = {
            "response_modalities": ["AUDIO"],
            "system_instruction": SYSTEM_PROMPT,
            "speech_config": {
                "voice_config": {"prebuilt_voice_config": {"voice_name": selected_voice["id"]}}
            },
            # Enable automatic turn detection for natural conversation flow
            "generation_config": {
                "response_modalities": ["AUDIO"],
                "speech_config": {
                    "voice_config": {"prebuilt_voice_config": {"voice_name": selected_voice["id"]}}
                }
            },
            "input_audio_transcription": {},
            "output_audio_transcription": {},
        }

        # Send initial connection message
        await websocket.send_text(json.dumps({
            "type": "system",
            "content": f"Connected: {current_scenario['title']}\n{current_scenario['opening_line']}"
        }))

        # Reconnection loop - continues until timeout or user ends
        last_connection_time = 0
        connection_count = 0
        rate_limit_count = 0
        warning_sent = False

        client = get_live_client()

        while running and not user_requested_end:
            # Check if session time limit reached
            elapsed = time.time() - session_start_time
            
            # Send 30-second warning
            if elapsed >= TIME_WARNING and not warning_sent:
                warning_sent = True
                remaining = int(SESSION_TIME_LIMIT - elapsed)
                print(f"Sending {remaining}s warning")
                await websocket.send_text(json.dumps({
                    "type": "time_warning",
                    "content": f"⏱️ {remaining} seconds remaining!",
                    "remaining": remaining
                }))
            
            if elapsed >= SESSION_TIME_LIMIT:
                print(f"Session time limit ({SESSION_TIME_LIMIT}s) reached")
                await websocket.send_text(json.dumps({
                    "type": "system",
                    "content": "Time limit reached. Generating feedback..."
                }))
                break
            
            # Rate limit reconnections
            time_since_last = time.time() - last_connection_time
            if time_since_last < MIN_RECONNECT_INTERVAL:
                await asyncio.sleep(MIN_RECONNECT_INTERVAL - time_since_last)
            
            last_connection_time = time.time()
            connection_count += 1
            
            try:
                print(f"Connecting to Gemini #{connection_count} (elapsed: {elapsed:.1f}s / {SESSION_TIME_LIMIT}s)")
                async with client.aio.live.connect(model=LIVE_MODEL, config=config) as live_session:
                    print(f"Connected to Gemini Live API (connection #{connection_count})")
                    
                    # On reconnection, send conversation context so AI remembers
                    if connection_count > 1 and len(transcript_log) > 0:
                        # Build context from recent transcript
                        recent = transcript_log[-6:]  # Last 6 exchanges
                        context_lines = [f"{msg['role'].upper()}: {msg['content']}" for msg in recent]
                        context = "\n".join(context_lines)
                        
                        context_msg = f"[CONTINUATION - You are in an ongoing roleplay. Here's the recent conversation:\n{context}\n\nContinue the roleplay naturally based on what the user says next.]"
                        
                        await live_session.send_client_content(
                            turns=[{"role": "user", "parts": [{"text": context_msg}]}],
                            turn_complete=True
                        )
                        print(f"Sent context with {len(recent)} recent messages")
                    
                    # Run send and receive tasks concurrently
                    receive_task = asyncio.create_task(receive_from_gemini(live_session))
                    send_task = asyncio.create_task(send_audio_to_gemini(live_session))
                    client_task = asyncio.create_task(receive_from_client())
                    
                    # Wait for any task to complete
                    done, pending = await asyncio.wait(
                        [receive_task, send_task, client_task],
                        return_when=asyncio.FIRST_COMPLETED
                    )
                    
                    # Cancel pending tasks for this connection
                    for task in pending:
                        task.cancel()
                        try:
                            await task
                        except asyncio.CancelledError:
                            pass
                    
                    # Check why we exited
                    if user_requested_end:
                        print("User requested end, stopping reconnection loop")
                        break
                    
                    # Limit total connections to avoid rate limiting
                    if connection_count >= MAX_CONNECTIONS:
                        print(f"Connection limit reached ({MAX_CONNECTIONS}), ending session")
                        await websocket.send_text(json.dumps({
                            "type": "system",
                            "content": "Session limit reached. Generating feedback..."
                        }))
                        break
                        
            except Exception as e:
                error_msg = str(e)
                print(f"Gemini connection error: {error_msg}")
                
                if "Resource exhausted" in error_msg:
                    # Exponential backoff for rate limiting
                    rate_limit_count += 1
                    wait_time = min(10 * rate_limit_count, 30)  # 10s, 20s, 30s max
                    print(f"Rate limited (attempt {rate_limit_count}) - waiting {wait_time}s before retry...")
                    await asyncio.sleep(wait_time)
                    
                    # If rate limited too many times, end session
                    if rate_limit_count >= MAX_RATE_LIMIT_RETRIES:
                        print("Too many rate limit errors, ending session")
                        await websocket.send_text(json.dumps({
                            "type": "system", 
                            "content": "API limit reached. Generating feedback..."
                        }))
                        break

                elif not running or user_requested_end:
                    break
                else:
                    await asyncio.sleep(2)

    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        running = False
        print("Session ended. Generating feedback...")
        
        # Generate Feedback Report if there was meaningful conversation
        if len(transcript_log) > 2:
            feedback = await generate_feedback(transcript_log, current_scenario['title'])
            if feedback:
                try:
                    await websocket.send_text(json.dumps({
                        "type": "feedback_report",
                        "data": feedback
                    }))
                except Exception as e:
                    print(f"Failed to send feedback: {e}")
        
        # Close the WebSocket from server side
        try:
            await websocket.close()
        except Exception:
            pass
        
        print("Socket closed.")
