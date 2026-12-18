#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION v2 ==="
echo "Date: $(date)"
echo "Node: $(node --version)"

# Step 1: Try installing ffmpeg
echo "Installing ffmpeg..."
apt-get update -qq 2>&1 | tail -2 || true
apt-get install -y ffmpeg 2>&1 | tail -5 || {
  echo "apt-get failed, trying snap..."
  which snap 2>/dev/null && snap install ffmpeg 2>&1 | tail -3 || echo "snap not available"
}
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'still not found')"

# Step 2: Download skill suite
echo "Downloading hackerlolord/roblox-shorts-skill-suite..."
cd /tmp
rm -rf skill_suite skill.zip
curl -sL https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o skill.zip
ls -la skill.zip
unzip -o skill.zip -d skill_suite
echo "Suite files: $(ls skill_suite/roblox-shorts-skill-suite-main/ | head -15)"

# Step 3: Install npm deps
echo "Installing npm dependencies..."
cd skill_suite/roblox-shorts-skill-suite-main
npm install 2>&1 | tail -5 || echo "npm install done"

# Step 4: Check scripts
echo "Available scripts:"
ls scripts/ 2>/dev/null || echo "No scripts dir"

# Step 5: Test director
echo "Testing director..."
mkdir -p /tmp/output
cat > /tmp/output/test_script.json << 'EOF'
{"hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster trap","narrator":"fast child voice","shots":45,"format":"9:16","fps":25}
EOF

node scripts/director.mjs --script /tmp/output/test_script.json --out /tmp/output/test_episode.json 2>&1 || echo "Director exit: $?"

echo "Director output:"
cat /tmp/output/test_episode.json 2>/dev/null | head -80 || echo "No output"

echo "=== PRODUCTION v2 COMPLETE ==="
ls -laR /tmp/output/
# task-id: 1797622772753339962
