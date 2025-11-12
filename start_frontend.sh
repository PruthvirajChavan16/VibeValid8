#!/bin/bash
# Start VibeValid8 Frontend Server

cd "$(dirname "$0")/frontend"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed!"
    echo ""
    echo "Please install Node.js first:"
    echo "  1. Visit https://nodejs.org/"
    echo "  2. Download and install the LTS version"
    echo "  3. Restart your terminal"
    echo ""
    echo "Or install via Homebrew:"
    echo "  brew install node"
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

echo "Starting VibeValid8 Frontend on http://localhost:3000"
npm run dev

