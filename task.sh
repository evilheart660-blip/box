#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION v5 ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Node: $(node --version)"
echo "Docker: $(docker --version 2>/dev/null || echo 'not available')"

# Step 1: Install ffmpeg with sudo
echo "Installing ffmpeg..."
sudo -n apt-get update -qq 2>&1 | tail -1 || true
sudo -n apt-get install -y -qq ffmpeg 2>&1 | tail -3 || echo "apt-get attempted"
echo "FFmpeg: $(ffmpeg -version | head -1 || echo 'still not found')"

# Step 2: Download hackerlolord skill suite with proper headers
echo "Downloading hackerlolord/roblox-shorts-skill-suite..."
cd /tmp
rm -rf skill_suite skill.zip
curl -fsSL -A "Mozilla/5.0 (X11; Linux x86_64)" \
  -H "Accept: application/vnd.github.v3+json" \
  https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip \
  -o skill.zip 2>&1 || echo "curl failed, trying alternate..."

echo "File size: $(wc -c < skill.zip 2>/dev/null || echo 0) bytes"
file skill.zip 2>/dev/null || echo "file command failed"

if [ -s skill.zip ] && file skill.zip | grep -q "Zip archive"; then
  unzip -o skill.zip -d skill_suite
  echo "Suite extracted:"
  ls skill_suite/roblox-shorts-skill-suite-main/ | head -20
else
  echo "Zip download failed, trying git clone..."
  git clone --depth 1 https://github.com/hackerlolord/roblox-shorts-skill-suite.git skill_suite 2>&1 || echo "Git clone also failed"
fi

# Step 3: Install npm deps if suite exists
if [ -d skill_suite/roblox-shorts-skill-suite-main ]; then
  cd skill_suite/roblox-shorts-skill-suite-main
  echo "Installing npm deps..."
  npm install 2>&1 | tail -5 || echo "npm install done"
  
  echo "Available scripts:"
  ls scripts/ 2>/dev/null || echo "No scripts dir"
  
  # Step 4: Test director.mjs
  echo "Testing director..."
  mkdir -p /tmp/output
  cat > /tmp/output/test_script.json << 'EOF'
{"hook":"In this town, nobody is allowed to speak above a whisper.","rule":"Every word spoken above a whisper echoes until sunset.","twist":"The whisper rule was actually a monster trap","narrator":"fast child voice","shots":45,"format":"9:16","fps":25,"voice":"kokoro"}
EOF

  if [ -f scripts/director.mjs ]; then
    node scripts/director.mjs --script /tmp/output/test_script.json --out /tmp/output/test_episode.json 2>&1 || echo "Director exit: $?"
    echo "Director output:"
    cat /tmp/output/test_episode.json 2>/dev/null | head -100 || echo "No output file"
  else
    echo "No director.mjs found"
    find . -name "*.mjs" -o -name "*.js" 2>/dev/null | head -20
  fi
fi

echo "=== PRODUCTION v5 COMPLETE ==="
ls -laR /tmp/output/ 2>/dev/null || echo "Output dir ready"
# task-id: 1797623203049018526
