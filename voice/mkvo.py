import asyncio, edge_tts, subprocess, json, sys
LINES=["हर ऐप एक ख़याल से शुरू होता है।","काग़ज़ पर नहीं। स्क्रीन पर।","शुरू में सिर्फ़ एक ख़ाली फ़ाइल।",
"फिर पहला बटन। जो सच में काम करता है।","डिज़ाइन बाद में। पहले चीज़ काम करे।",
"हर बग एक सवाल है। जवाब कोड में।","टेस्ट पास। तभी भरोसा।",
"फिर वो पल। जब कोई और उसे खोलता है।","कोई ऐप पूरा नहीं होता। बस शिप होता है।"]
RATE="+10%"
def dur(f): return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout.strip() or 0)
async def main():
    ds=[]
    for i,t in enumerate(LINES):
        f=f"L{i+1}.mp3"
        await edge_tts.Communicate(t,"hi-IN-MadhurNeural",rate=RATE).save(f)
        ds.append(round(dur(f),3))
        print(f"L{i+1} {ds[-1]}s  {t}", flush=True)
    print("TOTAL", round(sum(ds),3))
    json.dump({"lines":LINES,"durs":ds,"rate":RATE,"voice":"hi-IN-MadhurNeural"}, open("vo_meta.json","w"), ensure_ascii=False, indent=1)
asyncio.run(main())
