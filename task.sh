#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION v6 ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Node: $(node --version)"
echo "FFmpeg: $(ffmpeg -version | head -1)"
echo "Docker: $(docker --version 2>/dev/null || echo 'not available')"

# Step 1: Try nocodehack/roblox-engine (Blender-based, works headless)
echo ""
echo "=== Downloading nocodehack/roblox-engine ==="
cd /tmp
rm -rf roblox_engine roblox_engine.zip
curl -fsSL -A "Mozilla/5.0" https://github.com/nocodehack/nocodehack-roblox-engine/archive/refs/heads/main.zip -o roblox_engine.zip 2>&1 || echo "curl failed"
echo "File size: $(wc -c < roblox_engine.zip 2>/dev/null || echo 0) bytes"
if [ -s roblox_engine.zip ] && file roblox_engine.zip | grep -q "Zip archive"; then
  unzip -o roblox_engine.zip -d roblox_engine
  echo "Engine extracted:"
  ls roblox_engine/nocodehack-roblox-engine-main/ | head -20
else
  echo "Zip failed, trying git..."
  git clone https://github.com/nocodehack/nocodehack-roblox-engine.git roblox_engine 2>&1 || echo "Git clone failed"
fi

# Step 2: Check what's in the engine
if [ -d roblox_engine/nocodehack-roblox-engine-main ]; then
  cd roblox_engine/nocodehack-roblox-engine-main
  echo ""
  echo "=== ENGINE CONTENTS ==="
  ls -la
  echo ""
  echo "=== README ==="
  cat README.md 2>/dev/null | head -80 || echo "No README"
  
  # Check for Blender requirement
  echo ""
  echo "=== CHECKING BLENDER ==="
  which blender 2>/dev/null && blender --version || echo "Blender not installed"
  
  # Check for Python
  echo ""
  echo "=== CHECKING PYTHON ==="
  python3 --version 2>/dev/null || echo "Python3 not found"
fi

echo ""
echo "=== PRODUCTION v6 COMPLETE ==="
# task-id: 1797623387246399075
