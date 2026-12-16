#!/usr/bin/env bash
set -uo pipefail
OUT="$PWD/out/insta"; mkdir -p "$OUT"
LOG="$OUT/insta.log"; : > "$LOG"
log(){ echo "$@" | tee -a "$LOG"; }

log "== install deps =="
python3 -m venv venv-i 2>/dev/null || true
V="$PWD/venv-i/bin"
$V/pip install -q --upgrade pip 2>&1 | tail -1
$V/pip install -q instaloader yt-dlp 2>&1 | tail -2
$V/python -c "import instaloader; print('IL_OK', instaloader.__version__)"
$V/pip install -q httpx Pillow 2>&1 | tail -1

for U in harshsharma_ai aiwithdivyam aikathekedaar; do
  log "===== @$U ====="
  UD="out/insta/$U"; mkdir -p "$UD"
  $V/python - "$U" "$UD" <<'PY' 2>&1 | tee -a "$LOG"
import sys, os, json, traceback
import instaloader
U = sys.argv[1]; TD = sys.argv[2]
L = instaloader.Instaloader(
    quiet=True, download_videos=True, download_video_thumbnails=False,
    download_geotags=False, download_comments=False, save_metadata=False,
    post_metadata_txt_pattern="", dirname_pattern=TD,
    filename_pattern="{shortcode}")
try:
    P = instaloader.Profile.from_username(L.context, U)
    print(f"FOLLOWERS={P.followers} MEDIACOUNT={P.mediacount}")
    print(f"BIO={P.biography[:120]!r}")
    posts = list(P.get_posts())
    rows = []
    for p in posts[:12]:
        r = {"shortcode": p.shortcode, "date": str(p.date_utc)[:10],
             "caption": (p.caption or "")[:500], "likes": p.likes,
             "is_video": p.is_video, "media_product_type": p.media_product_type,
             "video_url": p.video_url if p.is_video else None}
        rows.append(r)
        print(f"[{r['date']}] {'VIDEO' if p.is_video else 'IMG'} | {p.likes} likes | {p.caption[:80] if p.caption else '(no caption)'}")
    json.dump(rows, open(f"{TD}/posts.json","w"), indent=1)
    print(f"DUMPED {len(rows)} posts")
except Exception as e:
    print(f"FAIL {U}: {repr(e)[:300]}")
    traceback.print_exc()
PY
done

log "===== files ====="
find out/insta -type f | head -60 | tee -a "$LOG"
echo INSTA_DONE
# task-id: 1797420856170687422
