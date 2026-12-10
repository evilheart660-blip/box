set -u
mkdir -p horde2 && cd horde2
curl -sS -m 60 -X POST "https://stablehorde.net/api/v2/generate/async" \
 -H 'apikey: 0000000000' -H 'Client-Agent: imgen-cli:1.0:harsh' -H 'content-type: application/json' \
 -d '{"prompt":"flat vector instagram carousel slide, cream background, bold serif headline, minimal editorial","params":{"width":512,"height":640,"steps":20,"n":1,"sampler_name":"k_euler"},"nsfw":false,"models":["stable_diffusion"]}' \
 -o h.json -w "submit=%{http_code}\n"
cat h.json; echo
ID=$(python3 -c "import json;print(json.load(open('h.json')).get('id',''))" || echo "")
echo "ID=$ID"
if [ -n "$ID" ]; then
for k in $(seq 1 45); do
  C=$(curl -sS -m 20 "https://stablehorde.net/api/v2/generate/check/$ID")
  echo "p$k $C"
  echo "$C" | grep -q '"done":true' && break
  sleep 10
done
curl -sS -m 30 "https://stablehorde.net/api/v2/generate/status/$ID" -o hs.json -w "status=%{http_code}\n"
head -c 300 hs.json; echo
python3 - <<'PY'
import json,urllib.request
d=json.load(open('hs.json'))
g=d.get('generations') or []
print('gens',len(g))
if g:
    urllib.request.urlretrieve(g[0]['img'],'horde_gen.webp'); print('saved')
from PIL import Image;import os
for f in os.listdir('.'):
    if f.endswith(('.webp','.png','.jpg')):
        try: im=Image.open(f);print(f,im.size,im.format,os.path.getsize(f))
        except Exception as e: print(f,'ERR',e)
PY
fi
# task-id: 1796918359464827872
