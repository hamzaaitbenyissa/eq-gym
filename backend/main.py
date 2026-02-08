import os
import json
import asyncio
import base64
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
client = genai.Client(
    vertexai=True,
    project=os.getenv("GOOGLE_CLOUD_PROJECT"),
    location=os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")
)

# Gemini Live API Configuration
# Use a Vertex AI compatible model (e.g., gemini-2.0-flash-exp)
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash-exp")
SEND_SAMPLE_RATE = 16000  # 16kHz input audio
RECEIVE_SAMPLE_RATE = 24000  # 24kHz output audio

# Load Scenarios
with open("scenarios.json", "r") as f:
    SCENARIOS = json.load(f)

def get_scenario(scenario_id: str):
    return next((s for s in SCENARIOS if s["id"] == scenario_id), SCENARIOS[0])

@app.get("/scenarios")
async def get_scenarios():
    return SCENARIOS

@app.websocket("/ws/chat")
async def websocket_endpoint(websocket: WebSocket, scenario_id: str = "salary_negotiation"):
    await websocket.accept()
    print(f"Client connected with scenario: {scenario_id}")

    current_scenario = get_scenario(scenario_id)
    
    # Dynamic System Prompt based on selected scenario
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

    # Queue for storing incoming audio from the frontend
    audio_input_queue = asyncio.Queue()
    
    # Flag to track if we should keep running
    running = True

    async def receive_from_client():
        """Receive audio data from the frontend WebSocket."""
        nonlocal running
        try:
            while running:
                data = await websocket.receive_text()
                message = json.loads(data)

                if message.get("type") == "audio":
                    # Decode base64 audio data
                    audio_data = base64.b64decode(message.get("data", ""))
                    await audio_input_queue.put({
                        "data": audio_data,
                        "mime_type": "audio/pcm"
                    })
                elif message.get("type") == "text":
                    # Handle text input (for testing)
                    await audio_input_queue.put({
                        "text": message.get("content", ""),
                        "mime_type": "text/plain"
                    })
        except WebSocketDisconnect:
            running = False
            print("Client disconnected during receive")
        except Exception as e:
            running = False
            print(f"Error receiving from client: {e}")

    async def send_audio_to_gemini(session):
        """Forward audio from the input queue to the Gemini Live session."""
        nonlocal running
        try:
            while running:
                try:
                    msg = await asyncio.wait_for(audio_input_queue.get(), timeout=0.1)
                    if "data" in msg:
                        await session.send_realtime_input(audio=msg)
                    elif "text" in msg:
                        # Send text as a message
                        await session.send_client_content(
                            turns=[{"role": "user", "parts": [{"text": msg["text"]}]}]
                        )
                except asyncio.TimeoutError:
                    continue
        except Exception as e:
            print(f"Error sending to Gemini: {e}")

    async def receive_from_gemini(session):
        """Receive responses from Gemini and forward them to the frontend."""
        nonlocal running
        try:
            while running:
                turn = session.receive()
                async for response in turn:
                    if not running:
                        break
                    
                    # Handle audio responses
                    if response.server_content and response.server_content.model_turn:
                        for part in response.server_content.model_turn.parts:
                            if part.inline_data and isinstance(part.inline_data.data, bytes):
                                # Send audio back to frontend as base64
                                audio_base64 = base64.b64encode(part.inline_data.data).decode('utf-8')
                                await websocket.send_text(json.dumps({
                                    "type": "audio",
                                    "format": "pcm16",
                                    "sampleRate": RECEIVE_SAMPLE_RATE,
                                    "data": audio_base64
                                }))
                            elif part.text:
                                # Send transcript text
                                await websocket.send_text(json.dumps({
                                    "type": "transcript",
                                    "role": "opponent",
                                    "content": part.text
                                }))
                    
                    # Handle transcription of user's speech (if available)
                    if response.server_content and response.server_content.input_transcription:
                        await websocket.send_text(json.dumps({
                            "type": "transcript",
                            "role": "user",
                            "content": response.server_content.input_transcription.text
                        }))
                    
                    # Handle model transcription (what the AI said)
                    if response.server_content and response.server_content.output_transcription:
                        await websocket.send_text(json.dumps({
                            "type": "transcript",
                            "role": "opponent",
                            "content": response.server_content.output_transcription.text
                        }))
        except Exception as e:
            print(f"Error receiving from Gemini: {e}")

    try:
        # Configure Gemini Live session
        config = {
            "response_modalities": ["AUDIO"],
            "system_instruction": SYSTEM_PROMPT,
            "speech_config": {
                "voice_config": {
                    "prebuilt_voice_config": {
                        "voice_name": "Kore"  # Professional, authoritative voice
                    }
                }
            },
            "input_audio_transcription": {},  # Enable transcription of user input
            "output_audio_transcription": {},  # Enable transcription of model output
        }

        # Connect to Gemini Live API
        async with client.aio.live.connect(model=MODEL, config=config) as live_session:
            print("Connected to Gemini Live API")
            
            # Notify the frontend that connection is established
            await websocket.send_text(json.dumps({
                "type": "system",
                "content": f"Connected: {current_scenario['title']}\n{current_scenario['opening_line']}"
            }))
            
            # Send the opening line as text immediately
            # Note: For audio opening line, we would need to generate it separately
            
            # Run all tasks concurrently
            tasks = [
                asyncio.create_task(receive_from_client()),
                asyncio.create_task(send_audio_to_gemini(live_session)),
                asyncio.create_task(receive_from_gemini(live_session)),
            ]

            # Wait for any task to complete (usually means disconnection)
            done, pending = await asyncio.wait(
                tasks, 
                return_when=asyncio.FIRST_COMPLETED
            )
            
            # Cancel remaining tasks
            running = False
            for task in pending:
                task.cancel()
                try:
                    await task
                except asyncio.CancelledError:
                    pass

    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
        try:
            await websocket.send_text(json.dumps({
                "type": "error",
                "content": f"Connection error: {str(e)}"
            }))
        except:
            pass
    finally:
        running = False
        print("Session ended")
