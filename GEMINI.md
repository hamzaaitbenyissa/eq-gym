# EQ Gym - The Social Flight Simulator

## 1. Project Overview
**EQ Gym** (Emotional Intelligence Gym) is a real-time "flight simulator" for difficult social conversations. It helps users practice high-stakes scenarios (e.g., salary negotiations, angry managers, awkward dates) by talking to a hyper-realistic AI that reacts to *tone*, *pace*, and *content*.

**Core Value Prop:** Unlike standard chatbots, EQ Gym uses **Gemini 3 Multimodal Live API** to analyze *how* you say things (audio), not just *what* you say (text). It provides a real-time, stress-inducing environment to build actual composure.

**Built With:** Gemini 3 + AntiGravity (AI-powered coding assistant)

---

## 2. Architecture Stack

### Frontend (`/frontend`)
*   **Framework:** Next.js 16 (App Router)
*   **Styling:** Tailwind CSS (Dark/Gold theme)
*   **Audio Handling:** Web Audio API + getUserMedia (native sample rate capture, 24kHz playback)
*   **Comms:** WebSockets for bidirectional audio streaming
*   **PDF Export:** jsPDF for feedback report downloads

### Backend (`/backend`)
*   **Framework:** FastAPI (Python)
*   **Runtime:** Uvicorn
*   **AI Engine:** Gemini 3 via Vertex AI
    *   Live API (`gemini-2.5-flash-preview-native-audio-dialog`) for real-time voice
    *   Feedback API (`gemini-2.5-pro-preview-05-06`) for EQ analysis
*   **Role:** WebSocket proxy bridging client audio to Gemini Live API

---

## 3. Current Implementation Status (v2.0.0)

### ✅ Core Features
*   **50+ Practice Scenarios** across 8 categories (workplace, relationships, customer service, etc.)
*   **Real-time Voice AI** via Gemini Live API with bidirectional audio streaming
*   **Custom Scenario Generator** - Describe any situation, AI generates a practice scenario
*   **AI Voice Selection** - 6 unique voices with preview functionality
*   **Gender-Aware Voice Selection** - Relationship scenarios auto-select context-appropriate voices
*   **EQ Feedback System** - Post-session analysis with scores and actionable advice
*   **PDF Export** - Download feedback reports
*   **Light/Dark Theme** - Persistent user preference

### ✅ Technical Implementation
*   **Audio Pipeline:**
    *   Native sample rate capture (resampled to 16kHz for Gemini)
    *   Real-time audio level visualization
    *   Queue-based playback at 24kHz
*   **Scenario System:**
    *   JSON-based scenario definitions
    *   Category filtering and search
    *   Custom scenario generation via Gemini 3
*   **Session Management:**
    *   5-minute auto-end timer
    *   Graceful session termination
    *   Transcript logging for feedback

### 🚧 Future Enhancements
1.  **Session History:** Save and review past practice sessions
2.  **Performance Tracking:** Track improvement over time
3.  **Voice Cloning:** Custom AI voices

---

## 4. Key Files

### Backend
| File | Purpose |
|------|---------|
| `main.py` | FastAPI app initialization |
| `api/websocket.py` | WebSocket handler for Gemini Live sessions |
| `api/routes.py` | REST endpoints (scenarios, voices, generate) |
| `services/gemini_live.py` | Gemini Live API integration |
| `services/feedback_service.py` | EQ feedback generation |
| `services/scenario_generator.py` | Custom scenario creation |
| `services/voice_selector.py` | Gender-aware voice selection |
| `scenarios.json` | 50+ scenario definitions |

### Frontend
| File | Purpose |
|------|---------|
| `app/page.tsx` | Main application page |
| `app/about/page.tsx` | About page with tech showcase |
| `components/ScenarioGrid.tsx` | Scenario selection UI |
| `components/SessionView.tsx` | Active session display |
| `components/FeedbackReport.tsx` | EQ feedback visualization |
| `components/ScenarioGenerator.tsx` | Custom scenario input |
| `components/GenderSelector.tsx` | User gender selection |
| `hooks/useAudioRecorder.ts` | Microphone capture hook |
| `hooks/useAudioPlayer.ts` | Audio playback hook |

---

## 5. Setup & Development

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Google Cloud Project with Vertex AI enabled

### Quick Start
```bash
# Run both frontend and backend
make run
```

### Manual Setup

#### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Set environment variables
export GOOGLE_CLOUD_PROJECT=your-project-id
export GOOGLE_CLOUD_LOCATION=us-central1

# Run the server
uvicorn main:app --reload
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Access
- Frontend: http://localhost:3000
- Backend: http://localhost:8000

---

## 6. Environment Variables

### Backend (`/backend`)
```bash
GOOGLE_CLOUD_PROJECT=your-gcp-project-id
GOOGLE_CLOUD_LOCATION=us-central1        # For Live API
GOOGLE_CLOUD_LOCATION_FEEDBACK=global    # For Feedback API
```

---

## 7. API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scenarios` | List all scenarios |
| GET | `/voices` | List available voices |
| POST | `/generate-scenario` | Generate custom scenario |
| GET | `/preview-voice/{id}` | Preview voice audio |
| WS | `/ws/chat` | Voice session WebSocket |
| POST | `/generate-feedback` | Generate EQ feedback |