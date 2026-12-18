#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION v7 ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Node: $(node --version)"
echo "FFmpeg: $(ffmpeg -version | head -1)"
echo "Docker: $(docker --version 2>/dev/null || echo 'not available')"
echo "Python: $(python3 --version)"

# Step 1: Install Blender via Docker (headless)
echo ""
echo "=== Installing Blender via Docker ==="
docker pull blender/blender:latest 2>&1 | tail -3 || echo "Docker pull attempted"

# Alternative: install Blender via apt with sudo
echo ""
echo "=== Trying apt-get install blender ==="
sudo -n apt-get update -qq 2>&1 | tail -1 || true
sudo -n apt-get install -y -qq blender 2>&1 | tail -5 || echo "apt-get blender attempted"
echo "Blender: $(which blender 2>/dev/null && blender --version | head -1 || echo 'not installed')"

# Step 2: Engine is already downloaded from v6
echo ""
echo "=== Checking engine ==="
if [ -d /tmp/roblox_engine/nocodehack-roblox-engine-main ]; then
  cd /tmp/roblox_engine/nocodehack-roblox-engine-main
  echo "Engine found at: $(pwd)"
  ls skills/roblox-engine/engine/ | head -20
  
  # Check story formats
  echo ""
  echo "=== Story formats available ==="
  ls skills/roblox-engine/engine/stories/ | head -20
  
  # Check the "In this world" format (matches "In this town")
  echo ""
  echo "=== 'In this world' format story ==="
  cat skills/roblox-engine/engine/stories/fmt_in_this_world/story.json 2>/dev/null | head -60 || echo "No story.json"
fi

echo ""
echo "=== PRODUCTION v7 COMPLETE ==="
# task-id: 1797623542389948623
