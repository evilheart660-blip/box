#!/bin/bash
echo "SANDBOX TEST START"
whoami
pwd
node --version 2>/dev/null || echo "NO NODE"
ffmpeg -version 2>/dev/null | head -1 || echo "NO FFMPEG"
curl -sL https://github.com/hackerlolord/roblox-shorts-skill-suite/archive/refs/heads/main.zip -o /tmp/skill.zip && echo "DOWNLOAD OK" || echo "DOWNLOAD FAIL"
ls -la /tmp/skill.zip 2>/dev/null && echo "FILE EXISTS" || echo "NO FILE"
echo "SANDBOX TEST END"
# task-id: 1797621917819099603
