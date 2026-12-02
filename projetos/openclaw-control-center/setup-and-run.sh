#!/bin/bash
# OpenClaw Control Center - Setup and Run Script
# Execute this script to install dependencies, build, and start the dev server

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TMP_DIR="$PROJECT_DIR/.tmp"

echo "=== OpenClaw Control Center Setup ==="
echo "Project directory: $PROJECT_DIR"
echo ""

cd "$PROJECT_DIR"

# Create .tmp directory for screenshots
mkdir -p "$TMP_DIR"

echo "1. Installing dependencies..."
npm install

echo ""
echo "2. Running TypeScript type check..."
npx tsc --noEmit

echo ""
echo "3. Running Vite build..."
npm run build

echo ""
echo "4. Starting development server on 127.0.0.1:5173..."
echo "   Press Ctrl+C to stop the server"
echo ""
echo "=== To capture screenshots (run in separate terminal) ==="
echo "# Desktop (1280x800):"
echo "npx playwright install chromium 2>/dev/null || true"
echo "npx playwright screenshot --device='Desktop Chrome' --viewport-size=1280,800 http://127.0.0.1:5173 $TMP_DIR/desktop.png"
echo ""
echo "# Mobile (390x844):"
echo "npx playwright screenshot --device='iPhone 14' --viewport-size=390,844 http://127.0.0.1:5173 $TMP_DIR/mobile.png"
echo ""
echo "=== Or use the headless-screenshot-capture skill ==="
echo ""

# Start the dev server
npm run dev