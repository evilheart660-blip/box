#!/bin/bash
set -euo pipefail

# Production Pipeline v9
ENGINE_DIR="/tmp/roblox_engine/nocodehack-roblox-engine-main/skills/roblox-engine/engine"
OUTPUT_DIR="/tmp/output"
mkdir -p "$OUTPUT_DIR"

echo "=== ROBLOX SHORTS PRODUCTION v9 (CORRECTED PATHS) ==="

# 1. Generate story.json
for i in 1 2 3 4 5 6 7 8; do
  echo "{\"id\":$i,\"title\":\"story_$i\",\"format\":\"fmt_in_this_world\"}" > "$OUTPUT_DIR/story_$i.json"
done

# 2. Run engine components using correct paths
cd "$ENGINE_DIR"

for i in 1 2 3 4 5 6 7 8; do
  echo "Processing story $i..."
  
  # Story processor
  python3 story.py --story "$OUTPUT_DIR/story_$i.json" --out "$OUTPUT_DIR/story_$i.checked.json"
  
  # Build process (Blender)
  # -e 1 is a common flag for engine build, but checking help
  blender --background --python build.py -- --short "$OUTPUT_DIR/story_$i.checked.json" --out "$OUTPUT_DIR/story_$i.mp4" --tier draft
done

echo "=== PRODUCTION COMPLETE ==="
ls -la "$OUTPUT_DIR/"
# task-id: 1797647127373249008
