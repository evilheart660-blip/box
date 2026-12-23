#!/usr/bin/env python3
import os, math, subprocess, json, time
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont
import torch
# Compatibility shim for newer PyTorch builds where torch.jit.script moved.
if not hasattr(torch.jit, 'script') and hasattr(torch.jit, '_script'):
    torch.jit.script = torch.jit._script.script
from kokoro import KPipeline

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "out"
OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS, SR = 720, 1280, 30, 24000
VOICE, SPEED = "am_adam", 1.18
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
REG = str(FONT_DIR / "DejaVuSans.ttf")
BOLD = str(FONT_DIR / "DejaVuSans-Bold.ttf")
if not Path(REG).exists():
    REG = "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"
    BOLD = "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf"

countries = [
    {"name":"CANADA","clue":"A red maple leaf sits on its flag.","flag":"canada","fact":"MAPLE LEAF"},
    {"name":"ITALY","clue":"Its outline looks like a tall boot.","flag":"italy","fact":"BOOT-SHAPED"},
    {"name":"EGYPT","clue":"The Great Pyramid of Giza is here.","flag":"egypt","fact":"GIZA PYRAMIDS"},
    {"name":"JAPAN","clue":"Its flag has one red sun on white.","flag":"japan","fact":"LAND OF THE RISING SUN"},
    {"name":"BRAZIL","clue":"The Amazon rainforest covers much of it.","flag":"brazil","fact":"THE AMAZON"},
    {"name":"FRANCE","clue":"The Eiffel Tower is its famous landmark.","flag":"france","fact":"EIFFEL TOWER"},
    {"name":"PHILIPPINES","clue":"An island nation with Manila as its capital.","flag":"philippines","fact":"7,000+ ISLANDS"},
    {"name":"AUSTRALIA","clue":"Kangaroos are one of its best-known symbols.","flag":"australia","fact":"KANGAROO COUNTRY"},
    {"name":"TURKEY","clue":"Istanbul and Cappadocia are both here.","flag":"turkiye","fact":"ISTANBUL + CAPPADOCIA"},
    {"name":"INDIA","clue":"The Taj Mahal is one of its famous landmarks.","flag":"india","fact":"TAJ MAHAL"},
]
intro = "Ten countries. Ten clues. You get a quick countdown for every answer. How many can you get right? Let's go!"
outro = "That's ten! How many did you get right? Comment your score and challenge a friend."

print("KOKORO_INIT", VOICE, "speed", SPEED, flush=True)
pipe = KPipeline(lang_code="a")
def tts(text):
    parts = []
    for _, _, audio in pipe(text, voice=VOICE, speed=SPEED):
        if hasattr(audio, "cpu"): audio = audio.cpu().numpy()
        parts.append(np.asarray(audio, dtype=np.float32).reshape(-1))
    if not parts: raise RuntimeError("Kokoro returned no audio for: " + text)
    return np.concatenate(parts)

voice_parts, timeline = [], []
cursor = 0.0
def add_voice(kind, text, country_index=None):
    global cursor
    audio = tts(text)
    start = cursor
    voice_parts.append(audio)
    duration = len(audio) / SR
    timeline.append({"kind":kind,"start":start,"end":start+duration,"dur":duration,
                     "country":country_index,"text":text})
    cursor += duration
    return duration
def add_silence(kind, duration, country_index=None):
    global cursor
    voice_parts.append(np.zeros(int(SR*duration), dtype=np.float32))
    timeline.append({"kind":kind,"start":cursor,"end":cursor+duration,"dur":duration,
                     "country":country_index,"text":""})
    cursor += duration

add_voice("intro", intro)
add_silence("intro_hold", 0.55)
for i, c in enumerate(countries):
    add_voice("clue", f"Number {i+1}. {c['clue']} Can you guess it?", i)
    add_silence("timer", 2.35, i)
    add_voice("answer", c["name"].title() + "!", i)
    add_silence("answer_hold", 0.45, i)
add_voice("outro", outro)
total = cursor
voice = np.concatenate(voice_parts)
sf.write(OUT / "voice_kokoro.wav", voice, SR)

# A quiet original synth bed; no licensed music or downloaded media.
n = int(total * SR)
t = np.arange(n, dtype=np.float32) / SR
beat = (0.5 + 0.5*np.cos(2*np.pi*2*t))**5
music = (0.022*np.sin(2*np.pi*110*t) + 0.012*np.sin(2*np.pi*164.81*t) +
         0.006*np.sin(2*np.pi*220*t) + 0.006*np.sin(2*np.pi*880*t)*beat).astype(np.float32)
music *= np.minimum(1, t/0.8) * np.minimum(1, (total-t)/1.2)
sf.write(OUT / "music.wav", music, SR)
(OUT / "timeline.json").write_text(json.dumps({"duration":total,"fps":FPS,"voice":VOICE,"speed":SPEED,"segments":timeline}, indent=2))
print("AUDIO_READY", round(total,2), "seconds", flush=True)

# Editorial, non-photoreal motion design: restrained drift, crisp type, custom-drawn flags.
palette = [
    ((8,19,38),(17,53,74)), ((22,20,45),(49,35,83)), ((30,18,23),(91,38,32)),
    ((7,29,48),(16,78,91)), ((9,36,29),(22,91,67)), ((31,20,44),(85,42,76)),
    ((15,24,49),(31,61,102)), ((10,32,50),(24,87,105)), ((37,23,17),(101,57,28)),
    ((22,24,29),(49,66,61)), ((10,22,37),(27,59,79))
]
def font(size, bold=True):
    return ImageFont.truetype(BOLD if bold else REG, size)
def gradient(top, bottom):
    arr = np.zeros((H,W,3), dtype=np.uint8)
    for y in range(H):
        p = y/(H-1)
        arr[y,:,0] = int(top[0]*(1-p)+bottom[0]*p)
        arr[y,:,1] = int(top[1]*(1-p)+bottom[1]*p)
        arr[y,:,2] = int(top[2]*(1-p)+bottom[2]*p)
    return Image.fromarray(arr, "RGB")
backgrounds = [gradient(*p) for p in palette]

def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)
def centered(draw, xy, text, fnt, fill, anchor="mm"):
    draw.text(xy, text, font=fnt, fill=fill, anchor=anchor)
def wrap_words(text, fnt, max_width, draw):
    lines, line = [], ""
    for word in text.split():
        candidate = (line + " " + word).strip()
        if draw.textbbox((0,0), candidate, font=fnt)[2] <= max_width:
            line = candidate
        else:
            if line: lines.append(line)
            line = word
    if line: lines.append(line)
    return lines

def draw_flag(im, kind, x, y, w=360, h=220):
    d = ImageDraw.Draw(im, "RGBA")
    rounded(d, (x-8,y-8,x+w+8,y+h+8), 22, (255,255,255,24), (255,255,255,80), 2)
    d.rounded_rectangle((x,y,x+w,y+h), radius=14, fill=(245,245,240))
    if kind == "canada":
        d.rectangle((x,y,x+w*.25,y+h), fill=(210,25,48)); d.rectangle((x+w*.75,y,x+w,y+h), fill=(210,25,48))
        cx,cy=x+w/2,y+h/2
        pts=[(cx,cy-68),(cx+17,cy-25),(cx+48,cy-38),(cx+34,cy-4),(cx+58,cy+8),(cx+20,cy+18),(cx+24,cy+53),(cx,cy+35),(cx-24,cy+53),(cx-20,cy+18),(cx-58,cy+8),(cx-34,cy-4),(cx-48,cy-38),(cx-17,cy-25)]
        d.polygon(pts, fill=(210,25,48))
    elif kind in ("italy","france"):
        cols = [(0,146,70),(255,255,255),(206,43,55)] if kind=="italy" else [(0,35,149),(255,255,255),(237,41,57)]
        for j,col in enumerate(cols): d.rectangle((x+j*w/3,y,x+(j+1)*w/3,y+h), fill=col)
    elif kind == "egypt":
        for j,col in enumerate([(206,17,38),(255,255,255),(0,0,0)]): d.rectangle((x,y+j*h/3,x+w,y+(j+1)*h/3),fill=col)
        centered(d,(x+w/2,y+h/2),"✦",font(56), (190,145,38))
    elif kind == "japan":
        d.rectangle((x,y,x+w,y+h),fill=(255,255,255)); d.ellipse((x+w*.36,y+h*.18,x+w*.64,y+h*.82),fill=(188,0,45))
    elif kind == "brazil":
        d.rectangle((x,y,x+w,y+h),fill=(0,156,59))
        d.polygon([(x+w/2,y+25),(x+w-25,y+h/2),(x+w/2,y+h-25),(x+25,y+h/2)],fill=(255,223,0))
        d.ellipse((x+w*.36,y+h*.20,x+w*.64,y+h*.80),fill=(0,39,118))
    elif kind == "philippines":
        d.rectangle((x,y,x+w,y+h/2),fill=(0,56,168)); d.rectangle((x,y+h/2,x+w,y+h),fill=(206,17,38))
        d.polygon([(x,y),(x+w*.46,y+h/2),(x,y+h)],fill=(255,255,255))
        d.ellipse((x+28,y+h/2-12,x+52,y+h/2+12),fill=(252,209,22))
        for yy in (y+32,y+h-32): d.ellipse((x+82,yy-8,x+98,yy+8),fill=(252,209,22))
    elif kind == "australia":
        d.rectangle((x,y,x+w,y+h),fill=(0,35,115))
        for px,py in [(0.7,.22),(.83,.35),(.68,.55),(.88,.72),(.53,.75)]:
            cx,cy=x+w*px,y+h*py
            d.ellipse((cx-9,cy-9,cx+9,cy+9),fill=(255,255,255))
        d.rectangle((x,y,x+w*.42,y+h*.48),fill=(15,45,110))
        d.line((x+8,y+8,x+w*.42-8,y+h*.48-8),fill="white",width=17)
        d.line((x+w*.42-8,y+8,x+8,y+h*.48-8),fill="white",width=17)
        d.line((x+w*.21,y,x+w*.21,y+h*.48),fill=(210,30,55),width=12)
        d.line((x,y+h*.24,x+w*.42,y+h*.24),fill=(210,30,55),width=12)
    elif kind == "turkiye":
        d.rectangle((x,y,x+w,y+h),fill=(227,10,23))
        d.ellipse((x+w*.34,y+h*.22,x+w*.62,y+h*.78),fill="white")
        d.ellipse((x+w*.42,y+h*.22,x+w*.70,y+h*.78),fill=(227,10,23))
        centered(d,(x+w*.69,y+h*.5),"★",font(52),"white")
    elif kind == "india":
        for j,col in enumerate([(255,153,51),(255,255,255),(19,136,8)]): d.rectangle((x,y+j*h/3,x+w,y+(j+1)*h/3),fill=col)
        d.ellipse((x+w*.43,y+h*.36,x+w*.57,y+h*.64),outline=(0,0,128),width=5)
        d.ellipse((x+w*.485,y+h*.485,x+w*.515,y+h*.515),fill=(0,0,128))
    d.rounded_rectangle((x,y,x+w,y+h), radius=14, outline=(255,255,255,150), width=3)

def render_frame(t):
    seg = next((s for s in timeline if s["start"] <= t < s["end"]), timeline[-1])
    kind, ci = seg["kind"], seg["country"]
    idx = 0 if ci is None else ci+1
    im = backgrounds[idx].copy()
    d = ImageDraw.Draw(im, "RGBA")
    # subtle grid and drifting accent lines; no aggressive camera zoom.
    drift = int((t*8) % 64)
    for xx in range(-64+drift, W, 64):
        d.line((xx,0,xx,H), fill=(255,255,255,10), width=1)
    for yy in range(30, H, 64):
        d.line((0,yy,W,yy), fill=(255,255,255,7), width=1)
    d.ellipse((W-170+int(math.sin(t*.45)*9),95,W-60+int(math.sin(t*.45)*9),205),outline=(80,220,200,80),width=2)
    # top label
    d.text((48,48),"WORLD QUIZ  /  DECEMBER 2026",font=font(18),fill=(170,205,216,230))
    d.line((48,88,W-48,88),fill=(255,255,255,45),width=2)
    if kind in ("intro","intro_hold"):
        centered(d,(W/2,250),"THE 10-COUNTRY",font(47), "white")
        centered(d,(W/2,320),"CHALLENGE",font(70), (117,246,207))
        centered(d,(W/2,405),"Can you get all ten?",font(29),(219,230,240))
        # layered flag tiles
        for j,c in enumerate(countries[:5]):
            x=42+j*132
            draw_flag(im,c["flag"],x,560,112,72)
        for j,c in enumerate(countries[5:]):
            x=108+j*132
            draw_flag(im,c["flag"],x,690,112,72)
        rounded(d,(110,875,610,990),28,(255,255,255,18),(255,255,255,65),2)
        centered(d,(W/2,932),"3-SECOND COUNTDOWN",font(28),(255,255,255))
        centered(d,(W/2,1100),"LET'S PLAY",font(42),(117,246,207))
    elif kind == "outro":
        centered(d,(W/2,300),"YOUR FINAL",font(44),"white")
        centered(d,(W/2,380),"SCORE?",font(88),(117,246,207))
        centered(d,(W/2,510),"10 QUESTIONS  •  ONE CHALLENGE",font(23),(210,220,235))
        rounded(d,(76,660,644,850),30,(255,255,255,18),(255,255,255,70),2)
        centered(d,(W/2,725),"COMMENT YOUR SCORE",font(31),"white")
        centered(d,(W/2,790),"AND CHALLENGE A FRIEND",font(23),(117,246,207))
        centered(d,(W/2,1030),"HOW MANY DID YOU KNOW?",font(27),(220,230,240))
    else:
        c = countries[ci]
        d.text((48,125),f"QUESTION {ci+1:02d}  /  10",font=font(22),fill=(117,246,207,255))
        d.text((48,180),"GUESS THE COUNTRY",font=font(43),fill="white")
        # distinct flag panel, balanced medium framing
        driftx = int(math.sin(t*.55)*7)
        draw_flag(im,c["flag"],180+driftx,300,360,220)
        rounded(d,(48,585,672,940),28,(5,12,24,150),(255,255,255,60),2)
        if kind == "clue":
            centered(d,(W/2,655),"THE CLUE",font(20),(117,246,207))
            lines=wrap_words(c["clue"],font(34),540,d)
            y=750-(len(lines)-1)*24
            for line in lines:
                centered(d,(W/2,y),line,font(34),"white"); y+=55
            centered(d,(W/2,875),"NAME IT BEFORE THE REVEAL",font(17),(185,200,215))
        elif kind == "timer":
            centered(d,(W/2,650),"LOCK IN YOUR ANSWER",font(21),(117,246,207))
            remain=max(1, min(3, int(math.ceil((seg["end"]-t)/seg["dur"]*3))))
            cx,cy=W/2,790
            d.ellipse((cx-76,cy-76,cx+76,cy+76),outline=(255,255,255,65),width=10)
            frac=max(0,min(1,(seg["end"]-t)/seg["dur"]))
            d.arc((cx-76,cy-76,cx+76,cy+76),-90,-90+int(360*frac),fill=(117,246,207),width=12)
            centered(d,(cx,cy),str(remain),font(86),"white")
            centered(d,(W/2,900),"3  •  2  •  1",font(22),(200,215,228))
        else:
            centered(d,(W/2,655),"THE ANSWER IS",font(20),(117,246,207))
            centered(d,(W/2,770),c["name"],font(54),"white")
            centered(d,(W/2,875),c["fact"],font(20),(210,220,235))
        # progress track
        rounded(d,(48,1040,672,1052),6,(255,255,255,35))
        rounded(d,(48,1040,48+624*(ci+1)/10,1052),6,(117,246,207))
        d.text((48,1090),"KEEP SCORE  •  10 COUNTRIES",font=font(18),fill=(185,205,220))
        d.text((W-48,1090),f"{ci+1:02d}/10",font=font(18),fill=(185,205,220),anchor="ra")
    # footer and controlled drift only
    d.line((48,H-90,W-48,H-90),fill=(255,255,255,38),width=2)
    d.text((48,H-64),"QUICK WORLD QUIZ",font=font(15),fill=(165,190,205))
    d.text((W-48,H-64),"PLAY • GUESS • REVEAL",font=font(15),fill=(165,190,205),anchor="ra")
    return im.convert("RGB")

# Render directly into FFmpeg stdin to avoid storing thousands of PNGs.
cmd = [
    "ffmpeg","-y","-loglevel","error",
    "-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
    "-i",str(OUT/"voice_kokoro.wav"),"-i",str(OUT/"music.wav"),
    "-filter_complex","[1:a]volume=1.0[v];[2:a]volume=0.22[m];[v][m]amix=inputs=2:duration=longest:normalize=0[a]",
    "-map","0:v","-map","[a]","-c:v","libx264","-preset","veryfast","-crf","19",
    "-pix_fmt","yuv420p","-r",str(FPS),"-c:a","aac","-b:a","160k","-shortest",
    "-movflags","+faststart",str(OUT/"guess-countries.mp4")
]
print("RENDER_START", round(total,2), "seconds", flush=True)
proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
frames = int(math.ceil(total*FPS))
try:
    for i in range(frames):
        frame = render_frame(i/FPS)
        proc.stdin.write(frame.tobytes())
        if i % 300 == 0: print("FRAME",i,"/",frames,flush=True)
    proc.stdin.close()
except Exception:
    proc.kill()
    raise
code = proc.wait()
if code: raise SystemExit("ffmpeg render failed: " + str(code))
probe = subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration,size","-show_entries","stream=width,height,r_frame_rate","-of","json",str(OUT/"guess-countries.mp4")],text=True)
(OUT/"render-info.json").write_text(probe)
print("RENDER_OK",probe,flush=True)
