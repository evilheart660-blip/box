#!/usr/bin/env bash
# task_rea.sh - clone JuneYaooo/rea-video and probe its CLI (free, offline mode)
set -uo pipefail
cd "$PWD"
git clone --depth 1 https://github.com/JuneYaooo/rea-video.git rea 2>&1 | tail -1
cd rea
echo "== top =="; ls
echo "== pyproject =="; sed -n '1,50p' pyproject.toml 2>/dev/null
echo "== cli entry =="; grep -rn "project.scripts\|console_scripts" pyproject.toml setup.py setup.cfg 2>/dev/null | head -5
python3 -m pip install -q -e . 2>&1 | tail -3
echo "== help =="
for c in rea-video rea-video-cli reavideo; do command -v $c >/dev/null 2>&1 && { $c --help 2>&1 | head -40; break; }; done
echo REA_PACK_DONE
