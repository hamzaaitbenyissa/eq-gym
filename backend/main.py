"""
EQ Gym - Backend API Server
Minimal FastAPI application initialization.
All business logic is in separate modules for clean architecture.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import api_router, websocket_endpoint
from config import CORS_ORIGINS

# Initialize FastAPI application
app = FastAPI(
    title="EQ Gym API",
    description="Real-time social conversation simulator using Gemini Live API",
    version="1.0.0"
)

# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register REST API routes
app.include_router(api_router)

# Register WebSocket endpoint
app.add_websocket_route("/ws/chat", websocket_endpoint)

