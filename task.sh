set -u
mkdir -p imgen && cd imgen
cat > imgen.py <<'PYEOF'
#!/usr/bin/env python3
"""
imgen - free-tier text-to-image CLI with provider fallback.

Takes a prompt + aspect ratio, walks a configurable chain of free providers,
and writes a real image file. No secrets in code: keys come from env vars.

Providers (all have a real free tier; none touch OpenAI/ChatGPT):
  cloudflare  Cloudflare Workers AI  - env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
  together    Together AI           - env: TOGETHER_API_KEY
  hf          Hugging Face Router   - env: HF_TOKEN
  pollinations Pollinations Classic - no key (1 img / 45s per IP, watermark)
  horde       Stable Horde          - no key (anonymous, queued, slow)

Usage:
  python3 imgen.py "a cream carousel slide, bold serif headline" --ratio 4:5 -o out.jpg
  python3 imgen.py "..." --ratio 9:16 --provider pollinations,horde
  python3 imgen.py --check            # probe every provider, report status
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import random
import re
import struct
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "imgen/1.1 (+free-tier image cli)"
TIMEOUT = 180

# name -> (env vars needed, human note)
PROVIDER_ENV = {
    "cloudflare": (["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"], "10k neurons/day free"),
    "together": (["TOGETHER_API_KEY"], "FLUX.1-schnell-Free model"),
    "hf": (["HF_TOKEN"], "small monthly free credits"),
    "pollinations": ([], "no key, 1 img/45s per IP, watermarked"),
    "horde": ([], "no key, anonymous queue, 1-5 min wait"),
}

DEFAULT_CHAIN = "cloudflare,together,hf,pollinations,horde"

_last_pollinations = 0.0  # module-level rate-limit clock

# ratio -> (w, h) at Instagram-friendly pixel sizes
RATIOS = {
    "1:1": (1080, 1080),
    "4:5": (1080, 1350),
    "9:16": (1080, 1920),
    "16:9": (1920, 1080),
    "3:2": (1500, 1000),
    "2:3": (1000, 1500),
}


# ---------------------------------------------------------------- helpers
def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def http_json(url, payload=None, headers=None, method=None, timeout=TIMEOUT):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method or ("POST" if data else "GET"))
    req.add_header("User-Agent", UA)
    req.add_header("Accept", "application/json")
    if data:
        req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, dict(r.headers), r.read()


def http_bytes(url, headers=None, timeout=TIMEOUT):
    req = urllib.request.Request(url)
    req.add_header("User-Agent", UA)
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, dict(r.headers), r.read()


def sniff_image(blob: bytes):
    """Return (ext, mime) if blob looks like an image, else None. No deps."""
    if len(blob) < 12:
        return None
    if blob[:2] == b"\xff\xd8":
        return ("jpg", "image/jpeg")
    if blob[:8] == b"\x89PNG\r\n\x1a\n":
        return ("png", "image/png")
    if blob[:4] == b"RIFF" and blob[8:12] == b"WEBP":
        return ("webp", "image/webp")
    if blob[:4] == b"GIF8":
        return ("gif", "image/gif")
    return None


def image_size(path):
    """Read width/height by parsing headers. Works for JPEG/PNG/WEBP, no deps."""
    with open(path, "rb") as f:
        head = f.read(32)
        if head[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", head[16:24])
            return w, h
        if head[:2] == b"\xff\xd8":
            f.seek(2)
            while True:
                b = f.read(1)
                while b and b != b"\xff":
                    b = f.read(1)
                marker = f.read(1)
                if not marker:
                    return 0, 0
                if marker[0] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    f.read(3)
                    h, w = struct.unpack(">HH", f.read(4))
                    return w, h
                seg = f.read(2)
                if len(seg) < 2:
                    return 0, 0
                f.seek(struct.unpack(">H", seg)[0] - 2, 1)
        if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
            fmt = head[12:16]
            if fmt == b"VP8X":
                w = 1 + int.from_bytes(head[24:27], "little")
                h = 1 + int.from_bytes(head[27:30], "little")
                return w, h
            if fmt == b"VP8 ":
                w = struct.unpack("<H", head[26:28])[0] & 0x3FFF
                h = struct.unpack("<H", head[28:30])[0] & 0x3FFF
                return w, h
            if fmt == b"VP8L":
                b = int.from_bytes(head[21:25], "little")
                return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    return 0, 0


def fit(path, target_w, target_h):
    """Resize/centre-crop to exact target size when Pillow is present.
    Returns (w, h, note). Silently keeps native size when Pillow is missing."""
    w, h = image_size(path)
    if not w or not h:
        return w, h, "unreadable header"
    try:
        from PIL import Image  # optional
    except ImportError:
        return w, h, "native (install Pillow for exact resize)"
    if (w, h) == (target_w, target_h):
        return w, h, "exact"
    im = Image.open(path).convert("RGB")
    scale = max(target_w / im.width, target_h / im.height)
    nw, nh = max(target_w, round(im.width * scale)), max(target_h, round(im.height * scale))
    im = im.resize((nw, nh), Image.LANCZOS)
    left, top = (nw - target_w) // 2, (nh - target_h) // 2
    im = im.crop((left, top, left + target_w, top + target_h))
    ext = os.path.splitext(path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        im.save(path, "JPEG", quality=92, optimize=True, progressive=True)
    else:
        im.save(path)
    return target_w, target_h, f"upscaled+cropped from {w}x{h}"


class ProviderError(Exception):
    def __init__(self, provider, message, retryable=False, wait=None):
        super().__init__(f"{provider}: {message}")
        self.provider = provider
        self.message = message
        self.retryable = retryable
        self.wait = wait


# ---------------------------------------------------------------- providers
def gen_cloudflare(prompt, w, h, seed):
    tok = os.environ.get("CLOUDFLARE_API_TOKEN")
    acct = os.environ.get("CLOUDFLARE_ACCOUNT_ID")
    if not (tok and acct):
        raise ProviderError("cloudflare", "CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID not set")
    # flux-1-schnell: 4 steps is the documented sweet spot; tokens scale with dims.
    url = f"https://api.cloudflare.com/client/v4/accounts/{acct}/ai/run/@cf/black-forest-labs/flux-1-schnell"
    body = {"prompt": prompt, "steps": 4, "seed": seed, "width": min(w, 2048), "height": min(h, 2048)}
    try:
        code, _, raw = http_json(url, body, {"Authorization": f"Bearer {tok}"})
    except urllib.error.HTTPError as e:
        txt = e.read()[:300].decode("utf-8", "replace")
        raise ProviderError("cloudflare", f"HTTP {e.code} {txt}", retryable=e.code in (429, 500, 502, 503))
    d = json.loads(raw)
    if not d.get("success"):
        raise ProviderError("cloudflare", json.dumps(d.get("errors"))[:300])
    b64 = (d.get("result") or {}).get("image")
    if not b64:
        raise ProviderError("cloudflare", "no image in response")
    return base64.b64decode(b64), "jpg"


def gen_together(prompt, w, h, seed):
    key = os.environ.get("TOGETHER_API_KEY")
    if not key:
        raise ProviderError("together", "TOGETHER_API_KEY not set")
    url = "https://api.together.xyz/v1/images/generations"
    body = {
        "model": os.environ.get("TOGETHER_IMAGE_MODEL", "black-forest-labs/FLUX.1-schnell-Free"),
        "prompt": prompt,
        "width": min(w, 1440),
        "height": min(h, 1440),
        "steps": 4,
        "n": 1,
        "response_format": "b64_json",
    }
    try:
        _, _, raw = http_json(url, body, {"Authorization": f"Bearer {key}"})
    except urllib.error.HTTPError as e:
        txt = e.read()[:300].decode("utf-8", "replace")
        raise ProviderError("together", f"HTTP {e.code} {txt}", retryable=e.code in (429, 503))
    d = json.loads(raw)
    if "data" not in d:
        raise ProviderError("together", str(d)[:300])
    item = d["data"][0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"]), "jpg"
    _, _, blob = http_bytes(item["url"])
    return blob, "jpg"


def gen_hf(prompt, w, h, seed):
    tok = os.environ.get("HF_TOKEN")
    if not tok:
        raise ProviderError("hf", "HF_TOKEN not set")
    model = os.environ.get("HF_IMAGE_MODEL", "black-forest-labs/FLUX.1-schnell")
    url = f"https://router.huggingface.co/hf-inference/models/{model}"
    body = {"inputs": prompt, "parameters": {"width": min(w, 1024), "height": min(h, 1024)}}
    try:
        _, headers, raw = http_json(url, body, {"Authorization": f"Bearer {tok}", "Accept": "image/png"})
    except urllib.error.HTTPError as e:
        txt = e.read()[:300].decode("utf-8", "replace")
        raise ProviderError("hf", f"HTTP {e.code} {txt}", retryable=e.code in (429, 503))
    return raw, "png"


def gen_pollinations(prompt, w, h, seed):
    """Classic API: no key, but hard 1 image / 45 s per IP and 768x768 area cap.
    Enforces a local 46s spacing so a batch run doesn't just eat 402s."""
    global _last_pollinations
    gap = 46 - (time.time() - _last_pollinations)
    if _last_pollinations and gap > 0:
        log(f"    (pollinations free tier: waiting {gap:.0f}s for next slot)")
        time.sleep(gap)
    _last_pollinations = time.time()
    area_cap = 768 * 768
    scale = min(1.0, (area_cap / (w * h)) ** 0.5)
    rw, rh = max(256, int(w * scale)), max(256, int(h * scale))
    q = urllib.parse.urlencode({
        "width": rw, "height": rh, "seed": seed, "nologo": "true", "model": "flux",
    })
    url = f"https://image.pollinations.ai/prompt/{urllib.parse.quote(prompt, safe='')}?{q}"
    try:
        _, headers, raw = http_bytes(url)
    except urllib.error.HTTPError as e:
        body = e.read()
        txt = body[:200].decode("utf-8", "replace")
        wait = None
        try:
            wait = float((json.loads(body) or {}).get("retry_after") or 0) or None
        except Exception:
            pass
        if not wait:
            try:
                wait = float(e.headers.get("Retry-After") or 0) or None
            except Exception:
                pass
        if not wait:
            m = re.search(r"[Rr]etry after (\d+)", txt)
            if m:
                wait = float(m.group(1))
        if e.code == 402:
            raise ProviderError("pollinations", "free limit reached (1 img/45s per IP)",
                                retryable=True, wait=wait or 46)
        raise ProviderError("pollinations", f"HTTP {e.code} {txt[:160]}",
                            retryable=e.code in (429, 502, 503), wait=wait or (12 if e.code == 503 else 46))
    if not sniff_image(raw):
        raise ProviderError("pollinations", f"non-image body: {raw[:160]!r}", retryable=True, wait=15)
    return raw, "jpg"


def gen_horde(prompt, w, h, seed):
    """Stable Horde anonymous tier. 512x640 needs no kudos; larger needs kudos."""
    api = "https://stablehorde.net/api/v2"
    key = os.environ.get("HORDE_API_KEY", "0000000000")
    hw, hh = 512, 640
    if w > h:
        hw, hh = 640, 512
    body = {
        "prompt": prompt,
        "params": {"width": hw, "height": hh, "steps": 24, "n": 1, "sampler_name": "k_euler"},
        "nsfw": False,
        "models": ["stable_diffusion"],
        "r2": True,
    }
    hdrs = {"apikey": key, "Client-Agent": "imgen-cli:1.1:harsh"}
    try:
        _, _, raw = http_json(f"{api}/generate/async", body, hdrs)
    except urllib.error.HTTPError as e:
        txt = e.read()[:300].decode("utf-8", "replace")
        raise ProviderError("horde", f"HTTP {e.code} {txt}", retryable=e.code == 429)
    job = json.loads(raw)
    jid = job.get("id")
    if not jid:
        raise ProviderError("horde", f"no job id: {raw[:200]!r}")
    log(f"    horde job {jid} (kudos {job.get('kudos')}), polling...")
    deadline = time.time() + int(os.environ.get("HORDE_MAX_WAIT", "600"))
    while time.time() < deadline:
        time.sleep(10)
        try:
            _, _, c = http_bytes(f"{api}/generate/check/{jid}")
            st = json.loads(c)
        except Exception:
            continue
        if st.get("done"):
            break
        if st.get("faulted"):
            raise ProviderError("horde", "job faulted", retryable=True)
    else:
        raise ProviderError("horde", "queue wait exceeded HORDE_MAX_WAIT", retryable=True)
    _, _, s = http_bytes(f"{api}/generate/status/{jid}")
    gens = (json.loads(s) or {}).get("generations") or []
    if not gens:
        raise ProviderError("horde", "no generations returned")
    _, _, blob = http_bytes(gens[0]["img"])
    return blob, "webp"


PROVIDERS = {
    "cloudflare": gen_cloudflare,
    "together": gen_together,
    "hf": gen_hf,
    "pollinations": gen_pollinations,
    "horde": gen_horde,
}


# ---------------------------------------------------------------- driver
def generate(prompt, ratio, out, chain, seed=None, retries=2):
    if ratio not in RATIOS:
        raise SystemExit(f"unknown ratio {ratio}; pick one of {', '.join(RATIOS)}")
    tw, th = RATIOS[ratio]
    seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    errors = []
    for name in chain:
        fn = PROVIDERS.get(name)
        if not fn:
            log(f"  ! skipping unknown provider {name!r}")
            continue
        need = PROVIDER_ENV[name][0]
        missing = [v for v in need if not os.environ.get(v)]
        if missing:
            log(f"  - {name}: skipped (missing {', '.join(missing)})")
            errors.append(f"{name}: not configured")
            continue
        for attempt in range(1, retries + 1):
            t0 = time.time()
            log(f"  -> {name} attempt {attempt}/{retries} {tw}x{th} seed={seed}")
            try:
                blob, ext = fn(prompt, tw, th, seed)
            except ProviderError as e:
                elapsed = time.time() - t0
                log(f"     {name} failed in {elapsed:.1f}s: {e.message}")
                errors.append(f"{name}: {e.message}")
                if e.retryable and attempt < retries:
                    time.sleep(e.wait or min(2 ** attempt * 3, 30))
                    continue
                break
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                log(f"     {name} network error: {e}")
                errors.append(f"{name}: {e}")
                if attempt < retries:
                    time.sleep(3 * attempt)
                    continue
                break
            sniff = sniff_image(blob)
            if not sniff:
                log(f"     {name} returned non-image payload ({len(blob)}B)")
                errors.append(f"{name}: non-image response")
                break
            real_ext = sniff[0]
            path = out if out.lower().endswith((".jpg", ".jpeg", ".png", ".webp")) else f"{out}.{real_ext}"
            with open(path, "wb") as f:
                f.write(blob)
            w, h, note = fit(path, tw, th)
            elapsed = time.time() - t0
            size = os.path.getsize(path)
            print(json.dumps({
                "provider": name,
                "path": os.path.abspath(path),
                "width": w,
                "height": h,
                "megapixels": round(w * h / 1e6, 3),
                "bytes": size,
                "seconds": round(elapsed, 1),
                "seed": seed,
                "ratio": ratio,
                "note": note,
                "prompt": prompt,
            }, indent=2))
            return 0
    log("\nall providers failed:")
    for e in errors:
        log(f"  * {e}")
    return 1


def check():
    """Probe every provider with a tiny prompt; report what actually answers."""
    results = []
    for name in PROVIDERS:
        need = PROVIDER_ENV[name][0]
        missing = [v for v in need if not os.environ.get(v)]
        if missing:
            results.append({"provider": name, "ok": None, "detail": f"no creds ({', '.join(missing)})"})
            continue
        t0 = time.time()
        try:
            blob, ext = PROVIDERS[name]("a plain grey circle on white", 512, 512, 1)
            ok = bool(sniff_image(blob))
            results.append({"provider": name, "ok": ok, "bytes": len(blob),
                            "seconds": round(time.time() - t0, 1)})
        except Exception as e:
            results.append({"provider": name, "ok": False, "detail": str(e)[:220],
                            "seconds": round(time.time() - t0, 1)})
    print(json.dumps(results, indent=2))
    return 0 if any(r.get("ok") for r in results) else 1


def main():
    ap = argparse.ArgumentParser(description="free-tier image generation with fallback")
    ap.add_argument("prompt", nargs="?", help="text prompt")
    ap.add_argument("-o", "--out", default="imgen-out")
    ap.add_argument("--ratio", default="4:5", choices=sorted(RATIOS))
    ap.add_argument("--provider", default=None, help=f"comma chain (default {DEFAULT_CHAIN})")
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--check", action="store_true", help="probe all providers and exit")
    ap.add_argument("--list", action="store_true", help="list providers")
    a = ap.parse_args()

    if a.list:
        for n, fn in PROVIDERS.items():
            need, note = PROVIDER_ENV[n]
            print(f"{n:14s} env={','.join(need) or '(none)':40s} {note}")
        return 0
    if a.check:
        return check()
    if not a.prompt:
        ap.error("a prompt is required (or use --check / --list)")
    chain = [p.strip() for p in (a.provider or os.environ.get("IMGEN_PROVIDERS") or DEFAULT_CHAIN).split(",") if p.strip()]
    return generate(a.prompt, a.ratio, a.out, chain, a.seed, a.retries)


if __name__ == "__main__":
    sys.exit(main())
PYEOF
python3 -m pip install --quiet pillow 2>&1|tail -1
python3 -c "import PIL;print('pillow',PIL.__version__)"
echo "===== LIST ====="
python3 imgen.py --list
echo "===== 1 carousel 4:5 ====="
python3 imgen.py "flat vector instagram carousel slide, cream paper background, huge bold serif headline reading FOCUS, one terracotta accent circle, minimal editorial layout, generous whitespace" --ratio 4:5 -o s1_slide.jpg --provider pollinations --retries 4
echo "===== 2 photoreal 1:1 ====="
python3 imgen.py "photorealistic candid portrait of a young indian man in a beige linen shirt at a cafe window, soft golden hour backlight, 50mm lens, shallow depth of field, natural skin texture" --ratio 1:1 -o s2_photo.jpg --provider pollinations --retries 4
echo "===== 3 illustration 9:16 ====="
python3 imgen.py "bold flat illustration of a person climbing a staircase made of books, limited palette of terracotta cream and deep navy, subtle grain, editorial poster style" --ratio 9:16 -o s3_illus.jpg --provider pollinations --retries 4
echo "===== MEASURE ====="
python3 - <<'PY'
import os,glob
from PIL import Image
for f in sorted(glob.glob('s*.*')):
    if not f.lower().endswith(('.jpg','.jpeg','.png','.webp')): continue
    try:
        im=Image.open(f); w,h=im.size
        print(f"{f}\t{im.format}\t{w}x{h}\t{os.path.getsize(f)}B\t{round(w*h/1e6,3)}MP")
    except Exception:
        print(f,'BAD',repr(open(f,'rb').read()[:120]))
PY
# task-id: 1796921266721752450
