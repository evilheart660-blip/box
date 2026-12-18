#!/bin/bash
set -euo pipefail

LOGDIR="$GITHUB_WORKSPACE/logs"
mkdir -p "$LOGDIR"

exec > "$LOGDIR/production.log" 2>&1

echo "=== ROBLOX SHORTS PRODUCTION STARTED ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Workdir: $(pwd)"
echo "Node: $(node --version)"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'not found')"

# Step 1: Install ffmpeg if needed
if ! command -v ffmpeg &>/dev/null; then
  echo "Installing ffmpeg..."
  apt-get update -qq >/dev/null 2>&1
  apt-get install -y -qq ffmpeg >/dev/null 2>&1
fi
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'not found')"

# Step 2: Download skill suites
echo "Downloading skill suites..."
cd /tmp
curl -sL https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o skill_suite.zip
unzip -o skill_suite.zip -d skill_suite_extract
echo "hackerlolord suite extracted"

curl -sL https://github.com/lasenu/roblox-in-this-town/archive/refs/heads/main.zip -o roblox_in_town.zip
unzip -o roblox_in_town.zip -d roblox_in_town_extract
echo "laSenu skill extracted"

# Step 3: Install Node deps for skill suite
if [ -d /tmp/skill_suite_extract/roblox-shorts-skill-suite-main ]; then
  echo "Installing skill suite npm deps..."
  cd /tmp/skill_suite_extract/roblox-shorts-skill-suite-main
  npm install 2>&1 | tail -3 || echo "npm install done with warnings"
fi

# Step 4: Copy voice files
echo "Copying voice files..."
mkdir -p /tmp/output/voices
cp /data/data/com.termux/files/home/.hermes/cache/scratch/gofile/vo_today/script_*.mp3 /tmp/output/voices/ 2>/dev/null || echo "Voice files not found in expected path, checking..."
ls /data/data/com.termux/files/home/.hermes/cache/scratch/gofile/vo_today/ 2>/dev/null || echo "vo_today dir not accessible"

echo "Voice files copied: $(ls /tmp/output/voices/ 2>/dev/null | wc -l)"

# Step 5: Create manifest
cat > /tmp/output/manifest.json << 'MANIFEST'
{"videos":[{"id":1,"title":"whisper","hook":"In this town, nobody is allowed to speak above a whisper.","voice":"script_1.mp3"},{"id":2,"title":"shadows","hook":"In this town, nobody is allowed to cast a shadow.","voice":"script_2.mp3"},{"id":3,"title":"doors","hook":"In this town, every door had to be opened backwards.","voice":"script_3.mp3"},{"id":4,"title":"colors","hook":"In this town, your color was decided by birth month.","voice":"script_4.mp3"},{"id":5,"title":"stairs","hook":"In this town, every staircase changed its destination every time you climbed.","voice":"script_5.mp3"},{"id":6,"title":"clocks","hook":"In this town, all clocks ran backwards.","voice":"script_6.mp3"},{"id":7,"title":"laughter","hook":"In this town, laughter was the only currency.","voice":"script_7.mp3"},{"id":8,"title":"mirrors","hook":"In this town, every mirror showed your future self.","voice":"script_8.mp3"}],"format":"9:16","fps":25,"shots_per_video":45,"voice_style":"fast kid narrator"}
MANIFEST

# Step 6: Try to render videos using skill suite if available
if [ -f /tmp/skill_suite_extract/roblox-shorts-skill-suite-main/scripts/director.mjs ]; then
  echo "Using hackerlolord skill suite for rendering..."
  cd /tmp/skill_suite_extract/roblox-shorts-skill-suite-main
  
  # Try rendering one video first as test
  echo '{"hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster trap","narrator":"fast child voice","shots":45}' > /tmp/output/test_script.json
  
  node scripts/director.mjs --script /tmp/output/test_script.json --out /tmp/output/test_episode.json 2>&1 || echo "Director test failed (may need different args)"
  
  echo "Director module available"
else
  echo "Director module not found in skill suite"
fi

echo "=== SANDBOX PRODUCTION COMPLETE ==="
echo "Output directory: /tmp/output/"
ls -laR /tmp/output/ 2>/dev/null || echo "Output dir not accessible"
# task-id: 1797622470342567328
