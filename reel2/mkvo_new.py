#!/usr/bin/env python3
"""mkvo_new.py - build the 9 VO lines with edge-tts, tighten, mix, write timeline."""
import asyncio, subprocess, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "..", "voice")
META = json.load(open(os.path.join(VOICE_DIR, "lines_new.json"), encoding="utf-8"))
LINES = META["lines"]
VOICE = META["voice"]
RATE = META["rate"]
PITCH = META["pitch"]

GAP = {0: 0.12, 1: 0.30, 2: 0.12, 3: 0.12, 4: 0.30, 5: 0.12, 6: 0.30, 7: 0.12}


def dur(f):
    return float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())


def tight(src, dst):
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", src, "-af",
        "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,"
        "silenceremove=stop_periods=-1:stop_silence=0.14:stop_threshold=-38dB:stop_duration=0.34,"
        "areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,areverse,"
        "loudnorm=I=-16:TP=-1.5:LRA=9",
        "-ar", "24000", "-ac", "1", "-b:a", "64k", dst], check=True)


async def main():
    import edge_tts
    durs = []
    for i, text in enumerate(LINES, 1):
        raw = os.path.join(VOICE_DIR, "n%d_raw.mp3" % i)
        fin = os.path.join(VOICE_DIR, "n%d.mp3" % i)
        await edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH).save(raw)
        tight(raw, fin)
        d = dur(fin)
        durs.append(d)
        print("L%d %6.3fs  %s" % (i, d, text), flush=True)
        os.remove(raw)

    t = 0.14
    cues = []
    for i, d in enumerate(durs):
        s = t
        e = s + d
        cues.append({"i": i + 1, "text": LINES[i], "start": round(s, 3),
                     "end": round(e, 3), "dur": round(d, 3)})
        t = e + GAP.get(i, 0.12)
    total = round(t - 0.12 + 0.22, 3)

    cmd_in, filt = [], []
    for idx, c in enumerate(cues):
        cmd_in += ["-i", os.path.join(VOICE_DIR, "n%d.mp3" % c["i"])]
        ms = int(round(c["start"] * 1000))
        filt.append("[%d:a]adelay=%d|%d[a%d]" % (idx, ms, ms, idx))
    mix = "".join("[a%d]" % i for i in range(len(cues)))
    filt.append("%samix=inputs=%d:duration=longest:normalize=0[m]" % (mix, len(cues)))
    filt.append("[m]apad=whole_dur=%s,atrim=0:%s," % (total, total) +
                "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=24000[out]")
    master = os.path.join(VOICE_DIR, "vo_master.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + cmd_in +
                   ["-filter_complex", ";".join(filt), "-map", "[out]",
                    "-ar", "24000", "-ac", "1", "-b:a", "96k", master], check=True)

    d = dur(master)
    print("MASTER %.3fs" % d)
    json.dump({"cues": cues, "total": d},
              open(os.path.join(VOICE_DIR, "timeline_new.json"), "w"),
              ensure_ascii=False, indent=1)
    print("wrote voice/timeline_new.json")


asyncio.run(main())
