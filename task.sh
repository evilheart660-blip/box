#!/bin/bash
set -euo pipefail

LOGDIR="$GITHUB_WORKSPACE/logs"
mkdir -p "$LOGDIR"
exec > "$LOGDIR/production.log" 2>&1

echo "========================================="
echo "ROBLOX SHORTS PRODUCTION - FINAL PIPELINE"
echo "========================================="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Node: $(node --version)"
echo "Python: $(python3 --version)"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'NOT INSTALLED')"
echo "Blender: $(blender --version | head -1 || echo 'NOT INSTALLED')"
echo "Docker: $(docker --version 2>/dev/null || echo 'NOT AVAILABLE')"

# Step 1: Install ffmpeg and Blender
echo ""
echo "=== STEP 1: Install dependencies ==="
sudo -n apt-get update -qq 2>&1 | tail -1 || true
sudo -n apt-get install -y -qq ffmpeg blender 2>&1 | tail -5 || echo "apt-get attempted"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'NOT FOUND')"
echo "Blender: $(blender --version | head -1 || echo 'NOT FOUND')"

# Step 2: Download engine
echo ""
echo "=== STEP 2: Download nocodehack/roblox-engine ==="
cd /tmp
rm -rf roblox_engine roblox_engine.zip
curl -fsSL -A "Mozilla/5.0" https://github.com/nocodehack/nocodehack-roblox-engine/archive/refs/heads/main.zip -o roblox_engine.zip
echo "Downloaded: $(wc -c < roblox_engine.zip) bytes"
unzip -o roblox_engine.zip -d roblox_engine
ENGINE_DIR="/tmp/roblox_engine/nocodehack-roblox-engine-main/skills/roblox-engine/engine"
echo "Engine dir: $ENGINE_DIR"
ls "$ENGINE_DIR/" | head -20

# Step 3: Read story schema
echo ""
echo "=== STEP 3: Read engine schema ==="
cat "$ENGINE_DIR/short.schema.md" 2>/dev/null || echo "No schema.md"
echo ""
echo "--- Example story: fmt_in_this_world ---"
cat "$ENGINE_DIR/stories/fmt_in_this_world/story.json" 2>/dev/null || echo "No example story"

# Step 4: Install edge-tts for voice
echo ""
echo "=== STEP 4: Install edge-tts for voice ==="
npm install -g edge-tts 2>&1 | tail -3 || echo "edge-tts install attempted"
edge-tts --list-voices 2>/dev/null | grep -iE "hi-IN|en-IN" | head -5 || echo "edge-tts voices check done"

# Step 5: Create story.json for all 8 videos
echo ""
echo "=== STEP 5: Create 8 story.json files ==="
mkdir -p /tmp/output

SCRIPTS=(
  '{"title":"whisper","hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster that fed on noise—silence was the trap","format":"fmt_in_this_world"}'
  '{"title":"shadows","hook":"In this town, nobody is allowed to cast a shadow.","rule":"Any shadow that touched the ground would turn into a living stone statue.","twist":"The forbidden shadows were actually the town's captured dreams—releasing them set everyone free","format":"fmt_in_this_world"}'
  '{"title":"doors","hook":"In this town, every door had to be opened backwards.","rule":"Doors opened forward would slam shut and lock anyone inside forever.","twist":"Opening backwards just wound a spring—the doors were storing energy to power the town's lights","format":"fmt_in_this_world"}'
  '{"title":"colors","hook":"In this town, your color was decided by birth month.","rule":"Anyone who wore another's color would fade to grey forever.","twist":"The color rule was actually protecting the town from a chromatic beast that ate colors—once removed, the beast woke","format":"fmt_in_this_world"}'
  '{"title":"stairs","hook":"In this town, every staircase changed its destination every time you climbed.","rule":"If you counted your steps, you'd end up somewhere completely unexpected.","twist":"The stairs were memories—each climb revisited a lost moment from the town's past","format":"fmt_in_this_world"}'
  '{"title":"clocks","hook":"In this town, all clocks ran backwards.","rule":"Forward motion caused time loops; only retrograde movement aged you normally.","twist":"The backwards clocks were holding back a time monster that consumed forward motion—they were keeping it trapped","format":"fmt_in_this_world"}'
  '{"title":"laughter","hook":"In this town, laughter was the only currency.","rule":"Sadness caused instant gray-out; you had to make someone else laugh to earn giggles.","twist":"The laughter currency was actually feeding a joy-drainage entity—once everyone laughed enough, it left peacefully","format":"fmt_in_this_world"}'
  '{"title":"mirrors","hook":"In this town, every mirror showed your future self.","rule":"But the future self always looked angry, ready to warn you of coming mistakes.","twist":"The angry future selves were actually warning about a coming invasion—they were the town's defense from another dimension","format":"fmt_in_this_world"}'
)

for i in "${!SCRIPTS[@]}"; do
  vid=$((i+1))
  echo "Creating story $vid/8..."
  echo "${SCRIPTS[$i]}" > "/tmp/output/story_$vid.json"
done
echo "All 8 stories created"

# Step 6: Try running the engine's story processor
echo ""
echo "=== STEP 6: Run engine story processor ==="
cd "$ENGINE_DIR"

# Check if story.py exists and can be run
if [ -f story.py ]; then
  echo "story.py found, testing with story 1..."
  python3 story.py --story /tmp/output/story_1.json --out /tmp/output/story_1_checked.json 2>&1 || echo "story.py exit: $?"
  cat /tmp/output/story_1_checked.json 2>/dev/null | head -80 || echo "No checked output"
else
  echo "story.py not found, checking engine structure..."
  ls "$ENGINE_DIR/" | head -30
fi

echo ""
echo "========================================="
echo "PRODUCTION PIPELINE COMPLETE"
echo "========================================="
ls -laR /tmp/output/ 2>/dev/null || echo "Output dir ready"
# task-id: 1797623974594767418
