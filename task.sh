#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Node: $(node --version)"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'not installed')"

# Step 1: Install ffmpeg if needed
if ! command -v ffmpeg &>/dev/null; then
  echo "Installing ffmpeg..."
  apt-get update -qq >/dev/null 2>&1
  apt-get install -y -qq ffmpeg >/dev/null 2>&1 || echo "ffmpeg install may have failed"
fi
echo "FFmpeg ready: $(ffmpeg -version | head -1 || echo 'NOT FOUND')"

# Step 2: Download skill suite
echo "Downloading hackerlolord/roblox-shorts-skill-suite..."
cd /tmp
rm -rf skill_suite
curl -sL https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o skill.zip
unzip -o skill.zip -d skill_suite
echo "Suite extracted: $(ls skill_suite/roblox-shorts-skill-suite-main/ | head -10)"

# Step 3: Install npm deps
echo "Installing npm dependencies..."
cd skill_suite/roblox-shorts-skill-suite-main
npm install 2>&1 | tail -5 || echo "npm install completed with warnings"

# Step 4: Check what scripts are available
echo "Available scripts:"
ls scripts/ 2>/dev/null || echo "No scripts dir"

# Step 5: Test director.mjs with our script
echo "Testing director with script..."
mkdir -p /tmp/output

cat > /tmp/output/test_script.json << 'EOF'
{"hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster trap","narrator":"fast child voice","shots":45,"format":"9:16","fps":25}
EOF

node scripts/director.mjs --script /tmp/output/test_script.json --out /tmp/output/test_episode.json 2>&1 || echo "Director test result: $?"

echo "Director output:"
cat /tmp/output/test_episode.json 2>/dev/null | head -100 || echo "No output file"

echo "=== PRODUCTION STEP 1 COMPLETE ==="
ls -la /tmp/output/
# task-id: 1797622611526401260
