#!/usr/bin/env bash
# task_reel2_final.sh - render R2.html with the retimed SCENES, then mux vo9.
set -uo pipefail
ROOT="$PWD"; mkdir -p "$ROOT/vid2"
bash task_render2b.sh 2>&1 | grep -E "FRAMES=|FRAMES_DONE|RENDER_OK|RENDER_FAILED|FATAL|duration|1080"
cp "$ROOT/out/vid2/reel2_video_only.mp4" "$ROOT/vid2/reel2_video_only.mp4" || exit 1
bash task_mux2.sh 2>&1 | grep -E "VID_DUR|L[0-9]+ -> s|MUX_DONE|duration|1080|MUX2_TASK_DONE|FATAL|MISSING"
