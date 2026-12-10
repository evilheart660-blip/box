set -u
mkdir -p out && cd out
echo "###### A: Pollinations 402 body + headers"
curl -sS -m 60 -D ph.txt -o pb.json -w "http=%{http_code}\n" \
 "https://image.pollinations.ai/prompt/test%20apple?width=1080&height=1350&nologo=true&seed=99"
cat pb.json; echo; grep -iE 'x-ratelimit|retry-after|quota|x-pollinations' ph.txt | head -20
echo "###### B: Stable Horde full cycle (anon key)"
curl -sS -m 30 -X POST "https://stablehorde.net/api/v2/generate/async" \
 -H 'apikey: 0000000000' -H 'Client-Agent: imgen:1.0:harsh' -H 'content-type: application/json' \
 -d '{"prompt":"flat vector carousel slide, cream background, bold sans-serif text, minimal","params":{"width":576,"height":720,"steps":25,"n":1,"sampler_name":"k_euler"},"nsfw":false,"models":["stable_diffusion"]}' \
 -o h.json -w "submit http=%{http_code}\n"
cat h.json; echo
HID=$(python3 -c "import json;print(json.load(open('h.json')).get('id',''))")
echo "id=$HID"
for k in $(seq 1 40); do
  C=$(curl -sS -m 20 "https://stablehorde.net/api/v2/generate/check/$HID")
  echo "  $k $C"
  case "$C" in *'"done":true'*) break;; esac
  sleep 8
done
curl -sS -m 30 "https://stablehorde.net/api/v2/generate/status/$HID" -o hs.json -w "status http=%{http_code}\n"
head -c 700 hs.json; echo
URL=$(python3 -c "import json;d=json.load(open('hs.json'));print(d['generations'][0]['img']) if d.get('generations') else print('')" 2>/dev/null)
echo "imgurl=$URL"
[ -n "$URL" ] && curl -sSL -m 60 "$URL" -o horde1.webp -w "dl http=%{http_code} bytes=%{size_download}\n"
echo "###### C: GitHub Models catalog - any image models?"
curl -sS -m 30 -H "Authorization: Bearer $GITHUB_TOKEN" "https://models.github.ai/catalog/models" -o gh_models.json -w "http=%{http_code}\n"
python3 -c "
import json
try:
  d=json.load(open('gh_models.json'))
  imgs=[m for m in d if 'image' in json.dumps(m).lower() and 'generation' in json.dumps(m).lower()]
  print('total models',len(d),'image-gen',len(imgs))
  for m in imgs[:10]: print(' ', m.get('id'), m.get('publisher'))
except Exception as e: print('ERR',e)
"
echo "###### D: identify"
for f in *.jpg *.webp *.png; do [ -f "$f" ] && { identify "$f" 2>/dev/null || python3 -c "
from PIL import Image;import sys
im=Image.open('$f');print('$f',im.size,im.format,im.mode)" 2>/dev/null; }; done
ls -l
# task-id: 1796917656975830643
