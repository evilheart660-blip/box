set -u
cd "$(dirname "$0")"
python3 -m pip install --quiet --disable-pip-version-check pillow 2>/dev/null || pip install --quiet pillow 2>/dev/null || true
python3 -c "import PIL;print('pillow',PIL.__version__)" 2>/dev/null || echo "no pillow"
echo "===== LIST ====="
python3 imgen.py --list
echo "===== 1 carousel 4:5 (pollinations) ====="
python3 imgen.py "flat vector instagram carousel slide, cream paper background, huge bold serif headline reading FOCUS, one terracotta accent circle, minimal editorial layout, generous whitespace" --ratio 4:5 -o s1_slide.jpg --provider pollinations,horde --retries 3
echo "===== 2 photoreal 1:1 (pollinations) ====="
python3 imgen.py "photorealistic candid portrait of a young indian man in a beige linen shirt at a cafe window, soft golden hour backlight, 50mm, shallow depth of field, natural skin texture" --ratio 1:1 -o s2_photo.jpg --provider pollinations --retries 3
echo "===== 3 illustration 9:16 (pollinations) ====="
python3 imgen.py "bold flat illustration of a person climbing a staircase made of books, limited palette of terracotta cream and deep navy, subtle grain, editorial poster style" --ratio 9:16 -o s3_illus.jpg --provider pollinations --retries 3
echo "===== 4 horde fallback only 4:5 ====="
python3 imgen.py "minimal cream carousel slide with a single navy line drawing of a mountain and bold sans headline" --ratio 4:5 -o s4_horde.jpg --provider horde --retries 1
echo "===== MEASURE ====="
python3 - <<'PY'
import os,glob
from PIL import Image
for f in sorted(glob.glob('s*.jpg'))+sorted(glob.glob('s*.webp')):
    try:
        im=Image.open(f); w,h=im.size
        print(f"{f}\t{im.format}\t{w}x{h}\t{os.path.getsize(f)}B\t{round(w*h/1e6,3)}MP")
    except Exception as e:
        print(f, 'BAD', repr(open(f,'rb').read()[:120]))
PY
# task-id: 1796919836768062918
