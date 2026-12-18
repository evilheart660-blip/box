#!/bin/bash
set -uo pipefail

ENGINE_DIR="/tmp/roblox_engine/nocodehack-roblox-engine-main/skills/roblox-engine/engine"
OUTPUT_DIR="/tmp/output"

echo "=== ENGINE PRODUCTION v2 ==="
echo "Date: $(date)"
echo "Processing 8 stories..."

for i in 1 2 3 4 5 6 7 8; do
  echo ""
  echo "=== Processing story $i/8 ==="
  
  # Run story.py to validate and process
  echo "  Running story.py..."
  python3 "$ENGINE_DIR/story.py" --story "/tmp/output/story_$i.json" --out "/tmp/output/story_$i.checked.json" 2>&1 | head -20 || echo "story.py exit: $?"
  
  # Check if checked story exists and is valid
  if [ -f "/tmp/output/story_$i.checked.json" ]; then
    echo "  Story $i checked successfully"
    # Count scenes
    scenes=$(python3 -c "import json; d=json.load(open('/tmp/output/story_$i.checked.json')); print(len(d.get('scenes',[])))" 2>/dev/null || echo "0")
    echo "  Scenes: $scenes"
  else
    echo "  story.py failed, trying direct build..."
  fi
  
  # Run build.py to generate short.json for Blender rendering
  echo "  Running build.py..."
  python3 "$ENGINE_DIR/build.py" "/tmp/output/story_$i.checked.json" --out "/tmp/output/short_$i.json" 2>&1 | head -20 || echo "build.py exit: $?"
  
  # Check if short.json was created
  if [ -f "/tmp/output/short_$i.json" ]; then
    echo "  short.json created for story $i"
    # Count shots
    shots=$(python3 -c "import json; d=json.load(open('/tmp/output/short_$i.json')); print(len(d.get('shots',[])))" 2>/dev/null || echo "0")
    echo "  Shots: $shots"
  else
    echo "  build.py failed"
  fi
done

echo ""
echo "=== STORY PROCESSING COMPLETE ==="
ls -la /tmp/output/
# task-id: 1797624759383887234
