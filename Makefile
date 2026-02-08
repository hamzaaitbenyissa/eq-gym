# EQ Gym Makefile

.PHONY: all install run stop clean

# Default target
all: run

# Install dependencies for both frontend and backend
install:
	@echo "📦 Installing Backend dependencies..."
	cd backend && pip install -r requirements.txt
	@echo "📦 Installing Frontend dependencies..."
	cd frontend && npm install
	@echo "✅ Installation complete."

# Run the application (Frontend + Backend)
run:
	@echo "🚀 Starting EQ Gym..."
	@echo "   - Frontend: http://localhost:3000"
	@echo "   - Backend:  http://localhost:8000"
	@# Kill any existing processes first to avoid port conflicts
	@$(MAKE) stop > /dev/null 2>&1 || true
	@# Run backend in background and frontend in foreground
	@(cd backend && python3 -m uvicorn main:app --reload --port 8000) & \
	(cd frontend && npm run dev)

# Stop the application
stop:
	@echo "🛑 Stopping EQ Gym..."
	@-pkill -f "uvicorn main:app" || true
	@-pkill -f "next-server" || true
	@-pkill -f "next dev" || true
	@echo "✅ EQ Gym stopped."

# Clean up temporary files
clean:
	@echo "🧹 Cleaning up..."
	rm -rf backend/__pycache__
	rm -rf frontend/.next
	rm -rf frontend/node_modules
	@echo "✅ Clean complete."

# Deploy to Google Cloud Run
# Deploy to Google Cloud Run
# Project & Region Config
PROJECT_ID := $(shell grep GOOGLE_CLOUD_PROJECT backend/.env | cut -d '=' -f2)
REGION := $(shell grep GOOGLE_CLOUD_LOCATION_LIVE backend/.env | cut -d '=' -f2)
REPO_NAME := eq-gym-repo
BACKEND_NAME := eq-gym-backend
FRONTEND_NAME := eq-gym-frontend

# Artifact Registry URL
IMAGE_ROOT := $(REGION)-docker.pkg.dev/$(PROJECT_ID)/$(REPO_NAME)

# Create Artifact Registry Repository
create-repo:
	@echo "📦 Creating Artifact Registry Repo..."
	-gcloud artifacts repositories create $(REPO_NAME) \
		--repository-format=docker \
		--location=$(REGION) \
		--description="Docker repository for EQ Gym" || echo "Repo likely already exists"

# Backend Deployment
deploy-backend: create-repo
	@echo "🚀 Deploying Backend to Cloud Run..."
	gcloud builds submit --tag $(IMAGE_ROOT)/$(BACKEND_NAME) backend
	gcloud run deploy $(BACKEND_NAME) \
		--image $(IMAGE_ROOT)/$(BACKEND_NAME) \
		--platform managed \
		--region $(REGION) \
		--allow-unauthenticated \
		--set-env-vars GOOGLE_CLOUD_PROJECT=$(PROJECT_ID),GOOGLE_CLOUD_LOCATION=$(REGION)

# Frontend Deployment
deploy-frontend: create-repo deploy-backend
	@echo "🔍 Fetching Backend URL..."
	@BACKEND_URL=$$(gcloud run services describe $(BACKEND_NAME) --platform managed --region $(REGION) --format 'value(status.url)') && \
	echo "✅ Backend URL: $$BACKEND_URL" && \
	echo "🚀 Building Frontend..." && \
	cd frontend && gcloud builds submit --config cloudbuild.yaml \
		--substitutions=_NEXT_PUBLIC_API_URL=$$BACKEND_URL,_IMAGE_NAME=$(IMAGE_ROOT)/$(FRONTEND_NAME) && \
	echo "🚀 Deploying Frontend..." && \
	gcloud run deploy $(FRONTEND_NAME) \
		--image $(IMAGE_ROOT)/$(FRONTEND_NAME) \
		--platform managed \
		--region $(REGION) \
		--allow-unauthenticated \
		--port 3000

deploy-all: deploy-frontend
	@echo "✅ Deployment Complete!"
