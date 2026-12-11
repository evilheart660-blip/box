#!/usr/bin/env bash
set -uo pipefail
export HF_HUB_DISABLE_TELEMETRY=1 PIP_DISABLE_PIP_VERSION_CHECK=1
echo "=== PY ==="; python3 -V; nproc; free -g | head -2

echo "=== INSTALL torch cpu ==="
python3 -m pip install --quiet torch torchaudio --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -3
python3 -c "import torch; print('TORCH_OK', torch.__version__)" || echo "TORCH_FAIL"

echo "=== INSTALL chatterbox ==="
python3 -m pip install --quiet chatterbox-tts 2>&1 | tail -6
python3 -c "import chatterbox,os; print('CB_OK', os.path.dirname(chatterbox.__file__))" || echo "CB_FAIL"

echo "=== REF ==="
ffmpeg -hide_banner -loglevel error -y -i voice/ref_bunty.mp3 -ar 24000 -ac 1 -c:a pcm_s16le /tmp/ref_bunty.wav
ls -la /tmp/ref_bunty.wav

echo "=== GEN ==="
mkdir -p out_trend
python3 - <<'PY'
import os, json
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY","1")
import soundfile as sf, numpy as np
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

T1=[("T1_L01","मेरा एजेंट... एक कोड लिखता है।"),
    ("T1_L02","वो कोड... खुद वीडियो बना लेता है।"),
    ("T1_L03","कोई एडिटर नहीं... कोई टाइमलाइन नहीं..."),
    ("T1_L04","सिर्फ़ छह स्किल्स... एक ही रिपॉज़िटरी..."),
    ("T1_L05","मैनिम... मोशन कैनवास... थ्री जे एस..."),
    ("T1_L06","हर स्किल... अपना काम करता है।"),
    ("T1_L07","और आख़िरी कदम... एफ़ एफ़ एम पेग..."),
    ("T1_L08","एक ही कमांड... पूरा रेंडर..."),
    ("T1_L09","ये है एजेंट वर्कफ़्लो... सच में..."),
    ("T1_L10","कमेंट करो वर्कफ़्लो... रिपो भेज दूँगा...")]
T2=[("T2_L01","ये तस्वीर... तीन डी है।"),
    ("T2_L02","पर ये फ़ोटोशॉप नहीं है..."),
    ("T2_L03","ये कोड से बनी है... सिर्फ़ कोड से..."),
    ("T2_L04","मुलायम... गोल... फूली हुई..."),
    ("T2_L05","जैसे किसी ने मिट्टी से बनाई हो..."),
    ("T2_L06","हर कोना... हर बाउंस... गिना हुआ है..."),
    ("T2_L07","रोशनी... छाया... सब असली..."),
    ("T2_L08","और ये... एक ही फ़ाइल में है..."),
    ("T2_L09","कमेंट करो क्ले... कोड भेज दूँगा...")]
T3=[("T3_L01","शब्द... सिर्फ़ शब्द नहीं होते।"),
    ("T3_L02","उनका वज़न होता है..."),
    ("T3_L03","वो गिरते हैं... टकराते हैं..."),
    ("T3_L04","और एक दूसरे को धकेलते हैं..."),
    ("T3_L05","सही जगह पर रुकना... ही डिज़ाइन है..."),
    ("T3_L06","एक अक्षर... पूरा मतलब बदल देता है..."),
    ("T3_L07","यही है... काइनेटिक टाइपोग्राफ़ी..."),
    ("T3_L08","हर हरकत... गिनी हुई है..."),
    ("T3_L09","कमेंट करो टाइप... कोड भेज दूँगा...")]

m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
print("MODEL_LOADED", flush=True)
REF="/tmp/ref_bunty.wav"
meta=[]
for tag,text in T1+T2+T3:
    try:
        wav = m.generate(text, language_id="hi", audio_prompt_path=REF,
                         exaggeration=0.4, cfg_weight=0.4, temperature=0.6)
        arr = wav.squeeze(0).detach().cpu().numpy() if hasattr(wav,"detach") else np.asarray(wav).squeeze()
        d = len(arr)/m.sr
        sf.write(f"out_trend/{tag}.wav", arr, m.sr)
        meta.append({"tag":tag,"text":text,"dur":round(d,2)})
        print(f"SAVED {tag} {d:.2f}s", flush=True)
    except Exception as e:
        print(f"ERR {tag} {type(e).__name__}: {e}", flush=True)
json.dump(meta, open("out_trend/meta.json","w"), ensure_ascii=False, indent=1)
print("TOTAL", round(sum(x['dur'] for x in meta),2), "COUNT", len(meta), flush=True)
PY
echo "GEN_DONE"
ls out_trend/ | head -40
cd out_trend && zip -q ../trend_vo.zip *.wav *.json 2>/dev/null; cd ..
ls -la trend_vo.zip 2>/dev/null
echo "=== ALL_DONE ==="
# task-id: 1796980440742206785
