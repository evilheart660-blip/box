set -u
mkdir -p out && cd out
P="a minimal carousel slide graphic, bold text FREE, flat vector, cream background"
E="a%20minimal%20carousel%20slide%20graphic%20bold%20text%20FREE%20flat%20vector%20cream%20background"
echo "########## ENV"
env | grep -oE '^(HF_TOKEN|HUGGINGFACE_API_KEY|CLOUDFLARE_API_TOKEN|CF_ACCOUNT_ID|GEMINI_API_KEY|GOOGLE_API_KEY|TOGETHER_API_KEY|STABILITY_API_KEY|FAL_KEY|NEBIUS_API_KEY)=' || echo "NONE SET"
echo "########## 1 POLLINATIONS legacy /prompt (no key)"
/usr/bin/time -f "time=%es" curl -sS -m 120 -o poll_legacy.jpg -w "http=%{http_code} bytes=%{size_download} ct=%{content_type}\n" \
 "https://image.pollinations.ai/prompt/$E?width=1080&height=1350&nologo=true&seed=7&model=flux"
file poll_legacy.jpg | cut -c1-120
echo "########## 2 POLLINATIONS v1 images/generations (no key)"
/usr/bin/time -f "time=%es" curl -sS -m 120 -X POST "https://gen.pollinations.ai/v1/images/generations" \
 -H 'content-type: application/json' \
 -d '{"model":"flux","prompt":"a minimal flat vector carousel slide, cream background, bold text FREE","size":"1080x1350","nologo":true}' \
 -o poll_v1.json -w "http=%{http_code} bytes=%{size_download}\n"
head -c 400 poll_v1.json; echo
echo "########## 3 POLLINATIONS model list (free ones)"
curl -sS -m 30 "https://gen.pollinations.ai/image/models" -o models.json -w "http=%{http_code}\n"
python3 - <<'PY'
import json
try:
    d=json.load(open('models.json'))
    for m in d:
        if m.get('category')=='image':
            print(m['name'], '| paid_only=',m.get('paid_only'), '| rpm=',m.get('per_user_rpm'), '| price=',(m.get('pricing') or {}).get('completionImageTokens'))
except Exception as e: print('ERR',e)
PY
echo "########## 4 STABLE HORDE anonymous (key 0000000000)"
curl -sS -m 30 -X POST "https://stablehorde.net/api/v2/generate/async" \
 -H 'apikey: 0000000000' -H 'content-type: application/json' \
 -d '{"prompt":"a minimal flat vector carousel slide, cream background, bold text FREE","params":{"width":512,"height":640,"steps":20,"n":1},"models":["stable_diffusion"]}' \
 -o horde.json -w "http=%{http_code}\n"
head -c 300 horde.json; echo
echo "########## 5 HF Inference API no key (FLUX.1-schnell)"
curl -sS -m 60 -X POST "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell" \
 -H 'content-type: application/json' -d '{"inputs":"a red apple"}' \
 -o hf.bin -w "http=%{http_code} bytes=%{size_download} ct=%{content_type}\n"
head -c 300 hf.bin; echo
echo "########## 6 CF workers ai without token"
curl -sS -m 20 "https://api.cloudflare.com/client/v4/accounts/x/ai/run/@cf/black-forest-labs/flux-1-schnell" -o cf.json -w "http=%{http_code}\n"; head -c 200 cf.json; echo
echo "########## 7 Gemini imagen without key"
curl -sS -m 20 "https://generativelanguage.googleapis.com/v1beta/models?key=x" -o gem.json -w "http=%{http_code}\n"; head -c 200 gem.json; echo
echo "########## FINAL"
ls -l; for f in *.jpg *.png 2>/dev/null; do identify "$f" 2>/dev/null || python3 -c "
from PIL import Image;im=Image.open('$f');print('$f',im.size,im.format)" 2>/dev/null; done
# task-id: 1796916285340134512
