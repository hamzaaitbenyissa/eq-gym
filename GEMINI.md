# EQ Gym - The Social Flight Simulator

## 1. Project Overview
**EQ Gym** (Emotional Intelligence Gym) is a real-time "flight simulator" for difficult social conversations. It helps users practice high-stakes scenarios (e.g., salary negotiations, angry managers, awkward dates) by talking to a hyper-realistic AI that reacts to *tone*, *pace*, and *content*.

**Core Value Prop:** Unlike standard chatbots, EQ Gym uses **Gemini Multimodal Live API** to analyze *how* you say things (audio), not just *what* you say (text). It provides a real-time, stress-inducing environment to build actual composure.

---

## 2. Architecture Stack

### Frontend (`/frontend`)
*   **Framework:** Next.js (App Router)
*   **Styling:** Tailwind CSS (Dark/Red theme for intensity)
*   **Audio Handling:** Web Audio API + getUserMedia (16kHz/16-bit PCM capture, 24kHz playback)
*   **Comms:** WebSockets (`ws://`) for bidirectional audio streaming

### Backend (`/backend`)
*   **Framework:** FastAPI (Python)
*   **Runtime:** Uvicorn
*   **AI Engine:** Google Gemini Live API (`gemini-2.5-flash-native-audio-preview-12-2025`) via `google-genai` SDK
*   **Role:** WebSocket proxy bridging client audio to Gemini Live API with real-time transcription

---

## 3. Current Implementation Status (v1.0.0 - LIVE)

### ✅ Completed
*   **Project Structure:** Full-stack Next.js + FastAPI architecture
*   **Audio Bridge:** 
    *   `useAudioRecorder` hook: Captures microphone, converts to 16kHz/16-bit PCM
    *   Real-time audio level visualization
    *   Base64 encoding for WebSocket transport
*   **Gemini Live Connection:**
    *   Backend connects to `client.aio.live.connect()` with audio modality
    *   Bidirectional audio streaming (user → Gemini → user)
    *   Concurrent async tasks for send/receive
*   **System Prompting - "The Adversary":**
    *   Demanding boss persona for salary negotiation scenario
    *   Reacts to user's tone and confidence level
    *   Safety rails to prevent abusive behavior
*   **Audio Playback:**
    *   `useAudioPlayer` hook: Plays 24kHz PCM audio from Gemini
    *   Seamless streaming with queue-based playback
    *   Auto-resume for browser autoplay policy
*   **Transcription:**
    *   Real-time transcription of both user and AI speech
    *   Displayed in conversation log
*   **UI Enhancements:**
    *   Session duration timer
    *   Dual status indicators (Listening + AI Speaking)
    *   Scenario description

### 🚧 To-Do (Future Enhancements)
1.  **Feedback Loop:** Post-session analysis with scorecard generation
2.  **Multiple Scenarios:** Select from different practice scenarios
3.  **Performance Metrics:** Track confidence, composure, and negotiation effectiveness
4.  **Session History:** Save and review past practice sessions

---

## 4. Technical Constraints & Protocols

*   **Input Audio:** 16kHz, 1 channel, 16-bit PCM (Required by Gemini)
*   **Output Audio:** 24kHz, 1 channel, 16-bit PCM (From Gemini)
*   **Latency:** Target <500ms end-to-end
*   **Safety:** "Adversary" is challenging but never abusive

---

## 5. Setup & Development

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Google API Key with Gemini access

### Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env file with your API key
echo "GOOGLE_API_KEY=your_api_key_here" > .env

# Run the server
uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Access
- Frontend: http://localhost:3000
- Backend: http://localhost:8000

---

## 6. API Key

Get your Gemini API key from: https://aistudio.google.com/apikey

Create `/backend/.env`:
```
GOOGLE_API_KEY=your_api_key_here
```