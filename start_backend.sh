#!/bin/bash
# Start VibeValid8 Backend Server

cd "$(dirname "$0")/backend"
echo "Starting VibeValid8 Backend on http://localhost:8000"
python3 -m uvicorn app:app --reload --host 0.0.0.0 --port 8000

