#!/bin/bash
# Start both Backend and Frontend servers for VibeValid8

# Add Node.js to PATH if not already there
export PATH="$HOME/nodejs/bin:$PATH"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting VibeValid8...${NC}"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠️  Node.js not found in PATH${NC}"
    echo "Adding Node.js to PATH for this session..."
    export PATH="$HOME/nodejs/bin:$PATH"
fi

# Check if backend is already running
if curl -s http://localhost:8000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Backend is already running on http://localhost:8000${NC}"
else
    echo -e "${BLUE}Starting Backend...${NC}"
    cd "$(dirname "$0")/backend"
    python3 -m uvicorn app:app --reload --host 0.0.0.0 --port 8000 > /tmp/vibevalid8_backend.log 2>&1 &
    BACKEND_PID=$!
    echo "Backend started (PID: $BACKEND_PID)"
    sleep 3
    
    if curl -s http://localhost:8000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is running on http://localhost:8000${NC}"
    else
        echo -e "${YELLOW}⚠️  Backend may still be starting...${NC}"
    fi
fi

# Start Frontend
echo ""
echo -e "${BLUE}Starting Frontend...${NC}"
cd "$(dirname "$0")/frontend"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

echo -e "${GREEN}✅ Frontend starting on http://localhost:3000${NC}"
echo ""
echo -e "${GREEN}🎉 VibeValid8 is ready!${NC}"
echo ""
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all servers"

npm run dev

