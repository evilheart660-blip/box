import asyncio, subprocess, json, os
import edge_tts

PY = "/data/data/com.termux/files/usr/lib/hermes-agent/venv/bin/python3"
LINES = [
 "हर ऐप एक ख़याल से शुरू होता है।",
 "काग़ज़ पर नहीं। स्क्रीन पर।",
 "शुरू में सिर्फ़ एक ख़ाली फ़ाइल।",
 "फिर पहला बटन। जो सच में काम करता है।",
 "डिज़ाइन बाद में। पहले चीज़ काम करे।",
 "हर बग एक सवाल है। जवाब कोड में।",
 "टेस्ट पास। तभी भरोसा।",
 "फिर वो पल। जब कोई और उसे खोलता है।",
 "कोई ऐप पूरा नहीं होता। बस शिप होता है।",
]
VOICE = "hi-IN-MadhurNeural"
RATE  = "+24%"
PITCH = "-3Hz"

def dur(f):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries",
        "format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout.strip() or 0)

def tight(src, dst):
    """kill internal dead air and the TTS head/tail padding"""
    subprocess.run(["ffmpeg","-v","error","-y","-i",src,
        "-af","silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,"
              "silenceremove=stop_periods=-1:stop_silence=0.14:stop_threshold=-38dB:stop_duration=0.34,"
              "areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,areverse,"
              "loudnorm=I=-16:TP=-1.5:LRA=9",
        "-ar","24000","-ac","1","-b:a","64k",dst],check=True)

async def main():
    out=[]
    for i,t in enumerate(LINES):
        raw=f"n{i+1}_raw.mp3"; fin=f"n{i+1}.mp3"
        await edge_tts.Communicate(t, VOICE, rate=RATE, pitch=PITCH).save(raw)
        tight(raw, fin)
        d=dur(fin)
        out.append({"n":i+1,"text":t,"dur":round(d,3),"file":fin})
        print(f"L{i+1} {d:6.3f}s  {t}", flush=True)
        os.remove(raw)
    total=sum(x["dur"] for x in out)
    print(f"\nTOTAL {total:.3f}s  voice={VOICE} rate={RATE} pitch={PITCH}")
    json.dump({"voice":VOICE,"rate":RATE,"pitch":PITCH,"lines":out,"total":round(total,3)},
              open("vo2_meta.json","w"), ensure_ascii=False, indent=1)

asyncio.run(main())
