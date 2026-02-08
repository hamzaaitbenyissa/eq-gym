# EQ Gym 🥋

**EQ Gym** is a real-time, AI-powered "flight simulator" for high-stakes social interactions. Built for the Gemini 3 Hackathon, it leverages the **Gemini Multimodal Live API** to help users practice communication skills, emotional intelligence, and composure in a realistic, low-latency environment.

## 🚀 Quick Start

### 1. Prerequisites
- Python 3.9+
- Node.js 18+
- A Google Gemini API Key (with access to Gemini 2.0 Flash)

### 2. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Create a .env file and add your GEMINI_API_KEY
echo "GEMINI_API_KEY=your_api_key_here" > .env
uvicorn main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to start your first session.

## 🏗️ Project Structure
- `backend/`: FastAPI server handling WebSocket connections and Gemini Live API integration.
- `frontend/`: Next.js application with a real-time voice interface and performance dashboard.
- `GEMINI.md`: Context file for AI agents (Antigravity/Cursor) to understand the project deeply.

## 🛠️ Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS.
- **Backend:** FastAPI, Python, WebSockets.
- **AI:** Google Gemini 3 Flash (Multimodal Live).

## 🎯 Key Features
- **Real-time Interaction:** Low-latency voice calls with an AI adversary.
- **Multimodal Feedback:** Analysis of both *what* you say and *how* you say it (tone/composure).
- **Dynamic Scenarios:** Practice everything from salary negotiations to conflict resolution.
- **Performance Scorecard:** Post-session feedback and EQ scoring.

---
*Built for the Gemini 3 Hackathon 2026.*
