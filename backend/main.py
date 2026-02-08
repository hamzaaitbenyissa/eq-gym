import os
import json
import asyncio
import time
import base64

# Configuration
SESSION_TIME_LIMIT = 120  # 2 minutes per session (limited by Gemini API rate limits)
TIME_WARNING = 90  # Show warning at 30 seconds remaining

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from google import genai

load_dotenv()

app = FastAPI()

# Allow CORS for local development
# Allow CORS for all origins (for public demo)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the Gemini client for Vertex AI
# Ensure you have authenticated via `gcloud auth application-default login`
# Initialize Gemini clients for different regions/models
# Live API (Audio) often requires us-central1
client_live = genai.Client(
    vertexai=True,
    project=os.getenv("GOOGLE_CLOUD_PROJECT"),
    location=os.getenv("GOOGLE_CLOUD_LOCATION_LIVE", "us-central1")
)

# Feedback API (Gemini 3 Flash) works best in global
client_feedback = genai.Client(
    vertexai=True,
    project=os.getenv("GOOGLE_CLOUD_PROJECT"),
    location=os.getenv("GOOGLE_CLOUD_LOCATION_FEEDBACK", "global")
)

# Gemini Live API Configuration
LIVE_MODEL = os.getenv("LIVE_MODEL", "gemini-live-2.5-flash-native-audio")
FEEDBACK_MODEL = os.getenv("FEEDBACK_MODEL", "gemini-3-pro-preview") # User requested 3-pro, checking availability

SEND_SAMPLE_RATE = 16000  # 16kHz input audio
RECEIVE_SAMPLE_RATE = 24000  # 24kHz output audio

# Available Gemini Live API voices
AVAILABLE_VOICES = [
    {"id": "Puck", "name": "Puck", "description": "Youthful, energetic"},
    {"id": "Charon", "name": "Charon", "description": "Deep, authoritative"},
    {"id": "Kore", "name": "Kore", "description": "Warm, professional"},
    {"id": "Fenrir", "name": "Fenrir", "description": "Bold, confident"},
    {"id": "Aoede", "name": "Aoede", "description": "Calm, melodic"},
]

# Load Scenarios
with open("scenarios.json", "r") as f:
    SCENARIOS = json.load(f)

def get_scenario(scenario_id: str):
    return next((s for s in SCENARIOS if s["id"] == scenario_id), SCENARIOS[0])

def get_voice(voice_id: str):
    return next((v for v in AVAILABLE_VOICES if v["id"] == voice_id), AVAILABLE_VOICES[2])  # Default to Kore

@app.get("/scenarios")
async def get_scenarios():
    return SCENARIOS

@app.get("/voices")
async def get_voices():
    return AVAILABLE_VOICES

@app.get("/preview-voice/{voice_id}")
async def preview_voice(voice_id: str):
    """Generate a short audio preview for a voice using Gemini Live API."""
    voice = get_voice(voice_id)
    preview_text = f"Hi, I'm {voice['name']}. Ready to challenge you?"
    
    try:
        config = {
            "response_modalities": ["AUDIO"],
            "system_instruction": "You are a voice preview bot. Say the exact phrase given, nothing more.",
            "speech_config": {
                "voice_config": { "prebuilt_voice_config": { "voice_name": voice["id"] } }
            },
        }
        
        audio_chunks = []
        
        async with client_live.aio.live.connect(model=LIVE_MODEL, config=config) as session:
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
                            audio_chunks.append(base64.b64encode(part.inline_data.data).decode('utf-8'))
                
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


async def generate_feedback(transcript, scenario_title):
    """Generates structured feedback using Gemini based on the session transcript."""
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
    
    Do not wrap in markdown code blocks. Just raw JSON.
    """
    
    try:
        response = await client_feedback.aio.models.generate_content(
            model=FEEDBACK_MODEL,
            contents=prompt,
            config={"response_mime_type": "application/json"}
        )
        return json.loads(response.text)
    except Exception as e:
        print(f"Feedback generation error: {e}")
        return None

@app.websocket("/ws/chat")
async def websocket_endpoint(websocket: WebSocket, scenario_id: str = "salary_negotiation", voice_id: str = "Kore"):
    await websocket.accept()
    print(f"Client connected with scenario: {scenario_id}, voice: {voice_id}")

    current_scenario = get_scenario(scenario_id)
    selected_voice = get_voice(voice_id)
    
    # ... (SYSTEM_PROMPT definition) ...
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
    - Keep responses concise (under 3 sentences) to allow back-and-forth.
    - You are NOT helpful. You are the adversary/challenge.
    """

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
                    # User requested to end the session gracefully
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
                "voice_config": { "prebuilt_voice_config": { "voice_name": selected_voice["id"] } }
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
        MIN_RECONNECT_INTERVAL = 5  # Minimum seconds between reconnect attempts (increased to reduce API load)
        rate_limit_count = 0  # Track rate limit errors
        warning_sent = False  # Track if 30-second warning was sent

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
                async with client_live.aio.live.connect(model=LIVE_MODEL, config=config) as live_session:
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
                    if connection_count >= 15:
                        print("Connection limit reached (15), ending session")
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
                    if rate_limit_count >= 3:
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

