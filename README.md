# EQ Gym 🥋

[![GitHub](https://img.shields.io/badge/GitHub-Open%20Source-black?logo=github)](https://github.com/hamzaaitbenyissa/eq-gym)

**EQ Gym** is a real-time, AI-powered "flight simulator" for high-stakes social interactions. Built for the Gemini 3 Hackathon, it leverages the **Gemini 3 Multimodal Live API** via Vertex AI to help users practice communication skills, emotional intelligence, and composure in a realistic, low-latency environment.

**Built with:** Gemini 3 + AntiGravity

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Google Cloud Project with Vertex AI enabled
- `gcloud` CLI authenticated (`gcloud auth application-default login`)

### One Command Start
```bash
make run
```
This starts both frontend (port 3000) and backend (port 8000).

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

uvicorn main:app --reload
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start your first session.

## 🏗️ Project Structure
- `backend/`: FastAPI server handling WebSocket connections and Gemini Live API integration.
- `frontend/`: Next.js application with real-time voice interface and EQ feedback system.
- `GEMINI.md`: Context file for AI agents (AntiGravity/Cursor) to understand the project deeply.

## 🛠️ Tech Stack
- **Frontend:** Next.js 16, TypeScript, Tailwind CSS
- **Backend:** FastAPI, Python, WebSockets
- **AI:** Gemini 3 via Vertex AI (Live API + Pro for feedback)
- **Development:** AntiGravity (AI-powered coding assistant)

## 🎯 Key Features
- **50+ Practice Scenarios:** Workplace, relationships, customer service, and more
- **Real-time Voice AI:** Low-latency bidirectional audio via Gemini Live API
- **Custom Scenario Generator:** Describe any situation, AI creates a practice scenario
- **Gender-Aware Voice:** Relationship scenarios auto-select appropriate AI voices
- **EQ Feedback System:** Post-session analysis with scores and actionable advice
- **PDF Export:** Download your feedback reports

## 🔧 Environment Variables

```bash
GOOGLE_CLOUD_PROJECT=your-gcp-project-id
GOOGLE_CLOUD_LOCATION=us-central1        # For Live API
GOOGLE_CLOUD_LOCATION_FEEDBACK=global    # For Feedback API
```

---
*Built for the Gemini 3 Hackathon 2026.*
