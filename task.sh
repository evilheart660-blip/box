set -u
mkdir -p horde && cd horde
echo "== submit =="
curl -sS -m 60 -X POST "https://stablehorde.net/api/v2/generate/async" \
 -H 'apikey: 0000000000' -H 'Client-Agent: imgen-cli:1.0:harsh' -H 'content-type: application/json' \
 -d '{"prompt":"flat vector instagram carousel slide, cream background, bold serif headline, minimal editorial","params":{"width":576,"height":1024,"steps":25,"n":1,"sampler_name":"k_euler"},"nsfw":false,"models":["stable_diffusion"]}' \
 -o h.json -w "http=%{http_code}\n"
cat h.json; echo
ID=$(python3 -c "import json;print(json.load(open('h.json')).get('id',''))" || echo "")
echo "ID=$ID"
[ -z "$ID" ] && exit 1
for k in $(seq 1 50); do
  C=$(curl -sS -m 20 "https://stablehorde.net/api/v2/generate/check/$ID")
  echo "poll$k: $C"
  echo "$C" | grep -q '"done":true' && break
  sleep 10
done
curl -sS -m 30 "https://stablehorde.net/api/v2/generate/status/$ID" -o hs.json -w "status=%{http_code}\n"
head -c 400 hs.json; echo
python3 - <<'PY'
import json,urllib.request
try: d=json.load(open('hs.json'))
except Exception as e: print('nojson',e); raise SystemExit
g=d.get('generations') or []
print('generations:',len(g))
if g:
    u=g[0]['img']; print('url',u)
    urllib.request.urlretrieve(u,'horde_gen.webp'); print('saved')
PY
ls -l
python3 -c "
from PIL import Image;import os
for f in os.listdir('.'):
    if f.endswith(('.webp','.png','.jpg')):
        try:
            im=Image.open(f);print(f,im.size,im.format,os.path.getsize(f))
        except Exception as e: print(f,'ERR',e)"
# task-id: 1796918248927437955
