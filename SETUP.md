# VibeValid8 Setup Guide

## ✅ Backend Setup (COMPLETE)

The backend dependencies have been installed and the server is starting automatically.

**Backend is running on:** http://localhost:8000

To manually start the backend:
```bash
./start_backend.sh
# OR
cd backend && python3 -m uvicorn app:app --reload
```

## ⚠️ Frontend Setup (REQUIRES NODE.JS)

Node.js is not currently installed on your system. You need to install it first.

### Option 1: Install Node.js from Official Website (Recommended)
1. Visit https://nodejs.org/
2. Download the **LTS (Long Term Support)** version
3. Run the installer
4. Restart your terminal
5. Verify installation: `node --version`

### Option 2: Install via Homebrew (if you have it)
```bash
brew install node
```

### After Installing Node.js:

1. **Install frontend dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start the frontend:**
   ```bash
   npm run dev
   # OR use the script:
   ./start_frontend.sh
   ```

3. **Frontend will run on:** http://localhost:3000

## Quick Start (Once Node.js is Installed)

**Terminal 1 - Backend:**
```bash
./start_backend.sh
```

**Terminal 2 - Frontend:**
```bash
./start_frontend.sh
```

## Verify Everything is Working

1. Backend health check: http://localhost:8000/health
2. Frontend app: http://localhost:3000
3. API docs: http://localhost:8000/docs

## Current Status

- ✅ Backend dependencies installed
- ✅ Backend server starting
- ⏳ Frontend: Waiting for Node.js installation

