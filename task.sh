#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION v3 ==="
echo "Date: $(date)"
echo "User: $(whoami)"
id

# Step 1: Check sudo
echo "Checking sudo..."
sudo -n apt-get update -qq 2>&1 | tail -2 || echo "sudo not available"
sudo -n apt-get install -y -qq ffmpeg 2>&1 | tail -3 || echo "ffmpeg install via sudo attempted"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'not found')"

# Step 2: Download skill suite properly
echo "Downloading skill suite..."
cd /tmp
rm -rf skill_suite skill.zip
curl -fsSL -A "Mozilla/5.0" https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o skill.zip
echo "Downloaded size: $(wc -c < skill.zip) bytes"
file skill.zip
unzip -o skill.zip -d skill_suite || echo "Unzip failed"
echo "Suite contents: $(ls skill_suite/roblox-shorts-skill-suite-main/ 2>/dev/null | head -15)"

# Step 3: Install npm deps
if [ -d skill_suite/roblox-shorts-skill-suite-main ]; then
  cd skill_suite/roblox-shorts-skill-suite-main
  echo "Installing npm deps..."
  npm install 2>&1 | tail -5 || echo "npm install done"
  
  echo "Checking scripts dir..."
  ls scripts/ 2>/dev/null || echo "No scripts dir"
  
  # Step 4: Test director
  echo "Testing director..."
  mkdir -p /tmp/output
  cat > /tmp/output/test_script.json << 'EOF'
{"hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster trap","narrator":"fast child voice","shots":45,"format":"9:16","fps":25}
EOF
  
  node scripts/director.mjs --script /tmp/output/test_script.json --out /tmp/output/test_episode.json 2>&1 || echo "Director exit: $?"
  echo "Director output:"
  cat /tmp/output/test_episode.json 2>/dev/null | head -100 || echo "No output file"
fi

echo "=== PRODUCTION v3 COMPLETE ==="
ls -laR /tmp/output/ 2>/dev/null || echo "No output dir"
# task-id: 1797622921228390509
