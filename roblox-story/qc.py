"""QC for the VO-paced episode spec: speech/runtime balance, dead air, missing audio."""
import json, os, sys
import soundfile as sf

spec_path = sys.argv[1] if len(sys.argv) > 1 else "episode.json"
base = os.path.dirname(os.path.abspath(spec_path))
spec = json.load(open(spec_path))

total = 0.0
speech = 0.0
gaps = []
missing = []
for i, shot in enumerate(spec.get("shots", [])):
    dur = float(shot.get("durationSec", 0))
    total += dur
    ds = shot.get("dialogue") or []
    if not ds:
        continue
    end = 0.0
    for d in ds:
        p = os.path.join(base, d.get("audio", ""))
        if not d.get("audio") or not os.path.exists(p):
            missing.append((i, d.get("en", "")[:40]))
            continue
        info = sf.info(p)
        a = info.frames / float(info.samplerate)
        speech += a
        end = max(end, float(d.get("start", 0)) + a)
    gaps.append((i, round(dur - end, 2)))

worst = sorted(gaps, key=lambda g: -g[1])[:5]
print(f"shots={len(spec.get('shots', []))} runtime={total:.1f}s speech={speech:.1f}s ({100 * speech / total:.0f}%)")
print("worst tail gaps after last line:", ", ".join(f"shot{i + 1}+{g}s" for i, g in worst))
if missing:
    print("MISSING AUDIO:", missing)
print("QC", "PASS" if (not missing and speech / total >= 0.45 and worst[0][1] <= 0.6) else "FAIL")
