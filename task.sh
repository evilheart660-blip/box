set -e
pip install -q numpy soundfile >/dev/null 2>&1 || pip install -q numpy >/dev/null 2>&1
python3 - <<'PY'
import numpy as np, subprocess, sys, os
def load(p):
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-ac","1","-ar","48000","-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.float32)
def f0_track(x, sr=48000, hop=480, win=2048):
    # autocorrelation pitch track, 100 Hz range focus for voice
    out=[]
    for i in range(0,len(x)-win,hop):
        f=x[i:i+win]
        if np.sqrt(np.mean(f**2))<0.005: out.append(np.nan); continue
        f=f-f.mean()
        c=np.correlate(f,f,'full')[win-1:]
        lo,hi=int(sr/400),int(sr/60)
        seg=c[lo:hi]
        if len(seg)==0: out.append(np.nan); continue
        pk=int(np.argmax(seg))+lo
        out.append(sr/pk if pk>0 else np.nan)
    return np.array(out)
for name,p in [("USER_SAMPLE",sys.argv[1]),("OURS_A",sys.argv[2])]:
    x=load(p); f=f0_track(x)
    v=f[~np.isnan(f)]
    v=v[(v>60)&(v<400)]
    semitones=12*np.log2(v/np.median(v))
    print(f"{name}: dur={len(x)/48000:.2f}s voiced={len(v)}")
    print(f"   f0_median={np.median(v):.1f}Hz  f0_range={v.min():.0f}-{v.max():.0f}Hz")
    print(f"   pitch_sd={np.std(semitones):.2f}semitones  p10-p90={np.percentile(semitones,10):.2f}..{np.percentile(semitones,90):.2f}")
    # frame energy variation = dynamic emphasis
    e=np.array([np.sqrt(np.mean(x[i:i+2400]**2)) for i in range(0,len(x)-2400,2400)])
    e=e[e>0.001]
    print(f"   energy_sd={np.std(20*np.log10(e)):.2f}dB")
PY
# task-id: 1797313982748860632
