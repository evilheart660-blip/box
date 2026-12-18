#!/bin/bash
set -euo pipefail

echo "=== READING ENGINE SCHEMA ==="

ENGINE_DIR="/tmp/roblox_engine/nocodehack-roblox-engine-main"

# Read short.schema.md
echo "--- short.schema.md ---"
cat "$ENGINE_DIR/skills/roblox-engine/engine/short.schema.md" 2>/dev/null || echo "No schema file"

# Read example story
echo ""
echo "--- Example story: fmt_in_this_world ---"
cat "$ENGINE_DIR/skills/roblox-engine/engine/stories/fmt_in_this_world/story.json" 2>/dev/null || echo "No example story"

# Read story.py to understand how stories are processed
echo ""
echo "--- story.py (first 80 lines) ---"
head -80 "$ENGINE_DIR/skills/roblox-engine/engine/story.py" 2>/dev/null || echo "No story.py"

# Check voices.py for voice generation
echo ""
echo "--- voices.py (first 60 lines) ---"
head -60 "$ENGINE_DIR/skills/roblox-engine/engine/tools/voices.py" 2>/dev/null || echo "No voices.py"

echo ""
echo "=== DONE READING ==="
# task-id: 1797623811389047485
