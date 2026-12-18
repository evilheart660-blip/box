#!/bin/bash
set -euo pipefail

echo "=== ROBLOX SHORTS PRODUCTION STARTED ==="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Workdir: $(pwd)"

# Step 1: Install ffmpeg
echo "Installing ffmpeg..."
apt-get update -qq >/dev/null 2>&1
apt-get install -y -qq ffmpeg >/dev/null 2>&1
echo "FFmpeg: $(ffmpeg -version | head -1)"

# Step 2: Install Node deps
echo "Installing Node dependencies..."
npm install three@0.160.0 >/dev/null 2>&1 || echo "three install attempted"

# Step 3: Download skill suite
echo "Downloading laSenu/roblox-in-this-town..."
cd /tmp
curl -sL https://github.com/lasenu/roblox-in-this-town/archive/refs/heads/main.zip -o roblox_skill.zip
unzip -o roblox_skill.zip -d roblox_skill_extract
echo "Extracted: $(ls roblox_skill_extract/roblox-in-this-town-main/ | head -20)"

# Step 4: Download alternative skill (hackerlolord)
echo "Downloading hackerlolord/roblox-shorts-skill-suite..."
curl -sL https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o skill_suite.zip
unzip -o skill_suite.zip -d skill_suite_extract
echo "Extracted: $(ls skill_suite_extract/roblox-shorts-skill-suite-main/ | head -20)"

# Step 5: Copy our voice files to sandbox
echo "Copying voice files..."
mkdir -p /tmp/output/voices
cp /data/data/com.termux/files/home/.hermes/cache/scratch/gofile/vo_today/script_*.mp3 /tmp/output/voices/
echo "Voice files: $(ls /tmp/output/voices/ | wc -l) MP3s copied"

# Step 6: Create production manifest
echo "Creating production manifest..."
cat > /tmp/output/manifest.json << 'MANIFEST'
{
  "videos": [
    {"id": 1, "title": "whisper", "hook": "In this town, nobody is allowed to speak above a whisper.", "voice": "script_1.mp3"},
    {"id": 2, "title": "shadows", "hook": "In this town, nobody is allowed to cast a shadow.", "voice": "script_2.mp3"},
    {"id": 3, "title": "doors", "hook": "In this town, every door had to be opened backwards.", "voice": "script_3.mp3"},
    {"id": 4, "title": "colors", "hook": "In this town, your color was decided by birth month.", "voice": "script_4.mp3"},
    {"id": 5, "title": "stairs", "hook": "In this town, every staircase changed its destination every time you climbed.", "voice": "script_5.mp3"},
    {"id": 6, "title": "clocks", "hook": "In this town, all clocks ran backwards.", "voice": "script_6.mp3"},
    {"id": 7, "title": "laughter", "hook": "In this town, laughter was the only currency.", "voice": "script_7.mp3"},
    {"id": 8, "title": "mirrors", "hook": "In this town, every mirror showed your future self.", "voice": "script_8.mp3"}
  ],
  "format": "9:16",
  "fps": 25,
  "duration_per_video": 35,
  "shots_per_video": 45,
  "voice_style": "fast kid narrator",
  "formula": "In this town + impossible rule + fast narrator + 1 shot/sec + twist"
}
MANIFEST
echo "Manifest created with 8 videos"

# Step 7: Try using the skill suite renderer if available
if [ -d /tmp/skill_suite_extract/roblox-shorts-skill-suite-main ]; then
  echo "Setting up hackerlolord skill suite..."
  cd /tmp/skill_suite_extract/roblox-shorts-skill-suite-main
  npm install 2>&1 | tail -5 || echo "npm install attempted"
fi

echo "=== SANDBOX SETUP COMPLETE ==="
echo "Output dir: /tmp/output/"
ls -la /tmp/output/
# task-id: 1797622186180218773
