#!/usr/bin/env bash
set -uo pipefail
export HF_HUB_DISABLE_TELEMETRY=1 PIP_DISABLE_PIP_VERSION_CHECK=1
python3 -m pip install --quiet torch torchaudio --index-url https://download.pytorch.org/whl/cpu 2>&1 | tail -2
python3 -m pip install --quiet chatterbox-tts 2>&1 | tail -3
python3 -c "import torch,chatterbox;print('READY',torch.__version__)" || echo FAIL
mkdir -p out_t2
python3 - <<'PY'
import os, json, soundfile as sf, numpy as np
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
REF=os.path.join(os.getcwd(),"voice","ref_bunty.wav")
L=[("T2_L01","ये तस्वीर... तीन डी है।"),
("T2_L02","पर ये फ़ोटोशॉप नहीं है..."),
("T2_L03","ये कोड से बनी है... सिर्फ़ कोड से..."),
("T2_L04","कोई प्लगइन नहीं... कोई एडिटर नहीं..."),
("T2_L05","मुलायम... गोल... फूली हुई..."),
("T2_L06","जैसे किसी ने मिट्टी से बनाई हो..."),
("T2_L07","हर कोना... हर बाउंस... गिना हुआ है..."),
("T2_L08","रोशनी... छाया... सब असली..."),
("T2_L09","ये सब... एक ही फ़ाइल में है..."),
("T2_L10","बस ब्राउज़र... और थोड़ा सा कोड..."),
("T2_L11","कमेंट करो क्ले... कोड भेज दूँगा...")]
m=ChatterboxMultilingualTTS.from_pretrained(device="cpu");print("MODEL_LOADED",flush=True)
meta=[]
for tag,text in L:
    try:
        wav=m.generate(text,language_id="hi",audio_prompt_path=REF,exaggeration=0.4,cfg_weight=0.4,temperature=0.6)
        arr=wav.squeeze(0).detach().cpu().numpy() if hasattr(wav,"detach") else np.asarray(wav).squeeze()
        arr=np.asarray(arr,dtype=np.float32).reshape(-1); sf.write(f"out_t2/{tag}.wav",arr,m.sr)
        d=len(arr)/m.sr; meta.append({"tag":tag,"text":text,"dur":round(d,2)}); print(f"SAVED {tag} {d:.2f}s",flush=True)
    except Exception as e: print(f"ERR {tag} {e}",flush=True)
json.dump(meta,open("out_t2/meta.json","w"),ensure_ascii=False,indent=1)
print("TOTAL",round(sum(x['dur'] for x in meta),2),"COUNT",len(meta),flush=True)
PY
cd out_t2 && zip -q ../t2_vo.zip *.wav *.json; cd ..; ls -la t2_vo.zip; echo T2DONE
# task-id: 1796982406345884056
