set -u
mkdir -p out && cd out
echo "###### HF router no key"
curl -sS -m 60 -X POST "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell" \
 -H 'content-type: application/json' -d '{"inputs":"a red apple"}' -o hf2.bin -w "http=%{http_code} bytes=%{size_download} ct=%{content_type}\n"
head -c 250 hf2.bin; echo
echo "###### Pollinations legacy /models (image)"
curl -sS -m 20 "https://image.pollinations.ai/models" -o pm.json -w "http=%{http_code}\n"; head -c 300 pm.json; echo
echo "###### Pollinations burst: 5 sequential 1080x1350"
for i in 1 2 3 4 5; do
  /usr/bin/time -f "t=%es" curl -sS -m 120 -o "burst$i.jpg" -w "i=$i http=%{http_code} bytes=%{size_download}\n" \
   "https://image.pollinations.ai/prompt/carousel%20slide%20$i%20cream%20vector?width=1080&height=1350&nologo=true&seed=$i" 2>&1
  sleep 2
done
echo "###### Horde poll"
H=$(cat horde.json 2>/dev/null | python3 -c "import sys,json;print(json.load(sys.stdin).get('id',''))")
echo "horde id=$H"
for k in $(seq 1 30); do
  R=$(curl -sS -m 20 "https://stablehorde.net/api/v2/generate/check/$H")
  echo "check: $R"
  echo "$R" | grep -q '"done": *true' && break
  sleep 6
done
curl -sS -m 20 "https://stablehorde.net/api/v2/generate/status/$H" -o horde_status.json -w "status http=%{http_code}\n"
head -c 200 horde_status.json; echo
# task-id: 1796916900096257918
