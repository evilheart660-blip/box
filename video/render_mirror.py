#!/usr/bin/env python3
import os, math, subprocess, wave
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
from kokoro import KPipeline

W,H,FPS = 1080,1920,30
OUT=Path("out"); OUT.mkdir(exist_ok=True)
TEXT = [
"This mirror looks simple, but it does something amazing.",
"Light from your face travels toward the glass.",
"Most mirrors have two main layers: clear glass in front, and a very thin metal coating behind it.",
"When light reaches that smooth metal, it is reflected back through the glass.",
"Here is the key rule: the angle going in equals the angle coming out.",
"Your eyes catch those reflected rays and your brain forms the image you see.",
"A smooth surface keeps the rays organised, so the reflection looks clear.",
"A rough wall sends light in many directions, so it does not form a clear image.",
"A mirror is not making a second world. It is guiding light back to your eyes.",
"And that is the simple science behind your reflection."
]
FULL = " ".join(TEXT)
KEYWORDS = ["Normal map","roughness map","soft shadows","Ambient occlusion","Volumetric light","Emissive Bloom","ACES Tone mapping","PHR Materials","water simulation","Emissive light","water reflection","reflections","water splashes","colour grading","Real-time reflections","parallax occlusion mapping","cascaded shadow maps","leaf translucency","God rays","Motion blur"]

def font(sz, bold=False):
    p="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    return ImageFont.truetype(p,sz)

def bg(seed):
    y,x=np.mgrid[0:H,0:W]
    d=np.sqrt(((x-W*.5)/(W*.8))**2+((y-H*.34)/(H*.7))**2)
    glow=np.clip(1-d,0,1)
    arr=np.zeros((H,W,3),dtype=np.uint8)
    arr[:,:,0]=(5+7*glow).astype('uint8')
    arr[:,:,1]=(13+42*glow).astype('uint8')
    arr[:,:,2]=(31+95*glow).astype('uint8')
    im=Image.fromarray(arr).convert("RGB")
    return im

def glow_line(im, pts, fill=(90,205,255), width=10):
    lay=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(lay)
    d.line(pts,fill=(*fill,110),width=width*5)
    lay=lay.filter(ImageFilter.GaussianBlur(22))
    im.paste(lay,(0,0),lay)
    d=ImageDraw.Draw(im); d.line(pts,fill=(*fill,255),width=width)

def scene(i, title):
    im=bg(i); d=ImageDraw.Draw(im)
    # soft studio ground and mirror plinth
    d.ellipse((110,1350,970,1640),fill=(9,28,53),outline=(49,112,160),width=4)
    cx=540
    if i in (0,1,5,8,9):
        # upright rounded mirror, bevel, silver face
        d.rounded_rectangle((275,430,805,1370),radius=150,fill=(9,19,36),outline=(115,199,239),width=12)
        d.rounded_rectangle((300,455,780,1345),radius=128,fill=(37,76,110),outline=(206,235,250),width=5)
        d.rounded_rectangle((322,477,758,1323),radius=110,fill=(12,34,58),outline=(116,180,218),width=3)
        # reflected abstract silhouette
        d.ellipse((450,610,630,790),fill=(92,157,192))
        d.rounded_rectangle((405,790,675,1190),radius=100,fill=(52,112,150))
        glow_line(im,[(90,790),(300,790),(490,900)],(87,215,255),8)
        glow_line(im,[(590,900),(780,790),(990,790)],(87,215,255),8)
    elif i in (2,3,4):
        # exploded glass + silver coating cross section
        d.polygon([(170,640),(830,470),(830,1160),(170,1330)],fill=(47,119,158),outline=(173,232,255))
        d.polygon([(205,670),(795,520),(795,1095),(205,1245)],fill=(119,191,218),outline=(221,247,255))
        d.polygon([(805,520),(850,505),(850,1145),(805,1160)],fill=(202,222,231),outline=(255,255,255))
        d.polygon([(850,505),(880,495),(880,1135),(850,1145)],fill=(177,194,208),outline=(255,255,255))
        for k in range(5):
            glow_line(im,[(80,760+k*35),(450,690+k*35),(810,600+k*35)],(110,220,255),5)
        d=ImageDraw.Draw(im)
        d.text((160,1380),"GLASS",font=font(42,True),fill=(210,240,255))
        d.text((700,1380),"METAL",font=font(42,True),fill=(210,240,255))
    elif i==6 or i==7:
        # smooth vs rough surface and rays
        for x0 in (90,570):
            d.rounded_rectangle((x0,900,x0+420,1030),radius=18,fill=(93,147,180),outline=(205,235,255),width=5)
        if i==6:
            for k in range(4):
                glow_line(im,[(170+k*65,520),(300+k*65,900),(600+k*65,520)],(100,225,255),6)
        else:
            for k in range(5):
                glow_line(im,[(640+k*48,560),(640+k*48,900),(570+k*88,520+(k%2)*170)],(255,177,95),5)
        d.text((160,1110),"SMOOTH",font=font(46,True),fill=(190,235,255))
        d.text((670,1110),"ROUGH",font=font(46,True),fill=(255,205,155))
    # title and scene marker
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((62,110,1018,300),radius=40,fill=(5,18,35),outline=(52,132,180),width=3)
    d.text((95,155),title,font=font(43,True),fill=(244,250,255))
    d.text((70,1770),"THE SCIENCE OF REFLECTION",font=font(25,True),fill=(105,179,215))
    return im

def main():
    # Kokoro natural male voice, mid-range, no pitch lowering or bass processing.
    pipe=KPipeline(lang_code='a')
    audio_parts=[]
    for chunk in TEXT:
        chunks=pipe(chunk, voice='am_michael', speed=1.02, split_pattern=r'\\n+')
        for _,_,audio in chunks:
            audio_parts.append(np.asarray(audio,dtype=np.float32))
    audio=np.concatenate(audio_parts)
    wav_path=OUT/"voice.wav"
    import soundfile as sf
    sf.write(str(wav_path),audio,24000)
    total=len(audio)/24000
    # Word-synchronised ASS captions, paced across the actual narration.
    words=FULL.split()
    ass=["[Script Info]","ScriptType: v4.00+","PlayResX: 1080","PlayResY: 1920",
         "[V4+ Styles]","Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
         "Style: Default,DejaVu Sans,62,&H00FFFFFF,&H0000FFFF,&H00101B2C,&H99000000,-1,0,0,0,100,100,0,0,1,5,2,2,65,65,280,1","[Events]",
         "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    def ts(t):
        h=int(t//3600); m=int((t%3600)//60); s=t%60
        return f"{h}:{m:02d}:{s:05.2f}"
    # approximate word alignment using phonetic-length weighting
    weights=[max(1,len(w.strip(".,!?;:"))) for w in words]
    scale=(total-0.3)/sum(weights); t=0.15
    for w,wt in zip(words,weights):
        end=t+wt*scale
        ass.append(f"Dialogue: 0,{ts(t)},{ts(end)},Default,,0,0,0,,{{\\an2\\bord5\\shad2}}{w}")
        t=end
    (OUT/"captions.ass").write_text("\n".join(ass),encoding="utf-8")
    # Ten cinematic macro scenes, subtle push-in, soft vignette, 30fps.
    titles=["A MIRROR IS MORE THAN GLASS","LIGHT LEAVES YOUR FACE","TWO LAYERS, ONE MIRROR","THE METAL SENDS LIGHT BACK","THE REFLECTION RULE","YOUR EYES CATCH THE RAYS","SMOOTH SURFACE = CLEAR IMAGE","ROUGH SURFACE = SCATTERED LIGHT","NO SECOND WORLD","THAT'S THE SCIENCE"]
    imgs=[]
    for i,title in enumerate(titles):
        p=OUT/f"scene_{i:02d}.png"; scene(i,title).save(p); imgs.append(p)
    # Allocate scene durations according to narration section word counts.
    counts=[len(s.split()) for s in TEXT]; durations=[total*c/sum(counts) for c in counts]
    clips=[]
    for i,(p,dur) in enumerate(zip(imgs,durations)):
        clip=OUT/f"clip_{i:02d}.mp4"
        frames=max(1,int(math.ceil(dur*FPS)))
        vf=f"scale={W}:{H},zoompan=z='min(zoom+0.00035,1.045)':d={frames}:s={W}x{H}:fps={FPS},format=yuv420p"
        subprocess.run(["ffmpeg","-y","-loglevel","error","-loop","1","-i",str(p),"-t",f"{dur:.3f}","-vf",vf,"-an","-c:v","libx264","-preset","veryfast","-crf","20",str(clip)],check=True)
        clips.append(clip)
    listing=OUT/"clips.txt"
    listing.write_text("\n".join("file '"+p.name+"'" for p in clips)+"\n")
    raw=OUT/"joined.mp4"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",listing.name,"-c","copy",raw.name],cwd=OUT,check=True)
    final=Path("mirror_reflection_explained.mp4")
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(raw),"-i",str(wav_path),"-vf",f"ass={OUT/'captions.ass'}","-c:v","libx264","-preset","medium","-crf","18","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",str(final)],check=True)
    print(f"VIDEO={final.resolve()} DURATION={total:.2f}s")
if __name__=="__main__": main()
