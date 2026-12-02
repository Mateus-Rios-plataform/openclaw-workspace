#!/bin/bash
# Capture screenshots for OpenClaw Control Center
# Run this while the dev server is running on 127.0.0.1:5173

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TMP_DIR="$PROJECT_DIR/.tmp"

mkdir -p "$TMP_DIR"

echo "Installing Playwright Chromium if needed..."
npx playwright install chromium 2>/dev/null || true

echo "Capturing desktop screenshot (1280x800)..."
npx playwright screenshot \
  --device="Desktop Chrome" \
  --viewport-size=1280,800 \
  --full-page \
  http://127.0.0.1:5173 \
  "$TMP_DIR/desktop.png"

echo "Capturing mobile screenshot (390x844)..."
npx playwright screenshot \
  --device="iPhone 14" \
  --viewport-size=390,844 \
  --full-page \
  http://127.0.0.1:5173 \
  "$TMP_DIR/mobile.png"

echo "Screenshots saved to:"
echo "  - $TMP_DIR/desktop.png"
echo "  - $TMP_DIR/mobile.png"

# Verify files exist and show info
ls -la "$TMP_DIR/"