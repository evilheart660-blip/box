set -u
mkdir -p s && cd s
pf() { # prompt, w, h, name
  S=$(date +%s)
  curl -sS -m 150 -o "$4" -w "$4 http=%{http_code} bytes=%{size_download} ct=%{content_type}\n" \
   "https://image.pollinations.ai/prompt/$1?width=$2&height=$3&nologo=true&seed=$RANDOM&model=flux"
  E=$(date +%s); echo "  secs=$((E-S))"
}
echo "--- 1 carousel slide 4:5 ---"
pf "flat%20vector%20instagram%20carousel%20slide%2C%20cream%20background%2C%20huge%20bold%20serif%20headline%20reading%20FOCUS%2C%20minimal%20editorial%20layout%2C%20generous%20whitespace%2C%20one%20accent%20circle" 864 1080 slide45.jpg
sleep 46
echo "--- 2 photoreal 1:1 ---"
pf "photorealistic%20portrait%20of%20a%20young%20indian%20man%20in%20a%20beige%20shirt%20sitting%20at%20a%20cafe%20window%2C%20soft%20golden%20hour%20light%2C%2050mm%2C%20shallow%20depth%20of%20field" 768 768 photo_sq.jpg
sleep 46
echo "--- 3 illustration 9:16 ---"
pf "bold%20flat%20illustration%20of%20a%20person%20climbing%20a%20staircase%20made%20of%20books%2C%20limited%20palette%20of%20terracotta%20cream%20and%20navy%2C%20grain%20texture%2C%20editorial%20poster%20style" 576 1024 illus916.jpg
echo "--- sizes ---"
python3 -c "
from PIL import Image;import os
for f in sorted(os.listdir('.')):
    if f.endswith('.jpg'):
        try:
            im=Image.open(f);w,h=im.size
            print(f, im.format, f'{w}x{h}', os.path.getsize(f),'B', round(w*h/1e6,3),'MP')
        except Exception as e: print(f,'BAD',open(f,'rb').read()[:120])"
# task-id: 1796918725168581412
