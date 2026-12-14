// scenes_t4.js — Trend 4 "Premium Motion Stack": the reel that shows how it is made.
// Every scene is a PURE function of local time t. Beats come from slots(dur).
//
// MOTION LAW (learned the hard way): a 5-7px/s drift is sub-pixel at 30fps and the
// beat gate reads it as a still. Every scene here carries at least one
// high-contrast element travelling >=45px/s plus a beat-locked entry, so the
// per-frame YDIF never falls to zero.
import {W,H,C,E,clamp,seg,lerp,spring,typed,scramble,wordRoll,odometer} from './engine.js';
import {slots,phase} from './beats.js';
import {T,INK,LINE,LIGHT} from './type.js';

// ---- real data, loaded from the same files the renderer uses --------------
let PEAKS = null, TL4 = null, SRC = [];
try { PEAKS = await (await fetch('peaks.json')).json(); } catch (e) { PEAKS = null; }
try { TL4 = (await (await fetch('timeline.json')).json()).t4; } catch (e) { TL4 = null; }
// the REAL source of this file, fetched from disk - not an excerpt written by hand
try {
  const txt = await (await fetch('scenes_t4.js')).text();
  SRC = txt.split('\n');
} catch (e) { SRC = []; }

const deva = {fontFamily:"'NotoDeva',sans-serif"};
const mono = {fontFamily:'ui-monospace,Menlo,monospace'};
const el = (parent, o, tag='div') => { const e=document.createElement(tag); Object.assign(e.style,o); (parent||document.body).appendChild(e); return e; };
const fmt = (x,d=2)=>x.toFixed(d);
const FRAMES = TL4 ? Math.round(TL4.total*30) : 0;

// ==========================================================================
// 1. strike_editor — the hook: giant word struck out, a stamp lands on it.
// ==========================================================================
export function strike_editor(node,dur){
  node.style.background=C.paper;
  const eye=el(node,{position:'absolute',left:'90px',top:'150px',opacity:'0',
    fontSize:'19px',fontWeight:'500',letterSpacing:'0.40em',textTransform:'uppercase',color:INK.muted});
  eye.textContent='NOWHERE EDITOR';

  const wrap=el(node,{position:'absolute',left:'90px',right:'90px',top:'580px'});
  const word=el(wrap,{fontSize:'158px',fontWeight:'900',letterSpacing:'-0.05em',
    lineHeight:'0.9',color:INK.full,whiteSpace:'nowrap'});
  const gl=[...'EDITOR'].map(ch=>{
    const d=el(word,{display:'inline-block',transformOrigin:'50% 100%'});
    d.textContent=ch; return d;
  });
  const strike=el(node,{position:'absolute',left:'78px',top:'716px',height:'18px',width:'0px',
    background:C.ink,transformOrigin:'0 50%'});
  const sub=el(node,{position:'absolute',left:'90px',top:'790px',opacity:'0',
    fontSize:'40px',fontWeight:'300',color:INK.body});
  sub.textContent='NO EDITOR. NO TIMELINE. JUST CODE.';

  const stamp=el(node,{position:'absolute',left:'520px',top:'1030px',padding:'22px 34px',
    border:'6px solid '+C.green,color:C.green,fontSize:'56px',fontWeight:'900',
    letterSpacing:'0.10em',textTransform:'uppercase',opacity:'0',transformOrigin:'50% 50%'});
  stamp.textContent='code only';

  const tick=el(node,{position:'absolute',right:'90px',bottom:'230px',opacity:'0',
    fontSize:'27px',letterSpacing:'0.20em',color:INK.faint,...mono});
  tick.textContent='00:00';

  const bar=el(node,{position:'absolute',left:'0',top:'0',width:'100%',height:'10px',background:C.green,transformOrigin:'0 50%'});

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)], nb=S.length;
    // the whole display block travels up continuously: never a static word
    wrap.style.transform=`translateY(${(-t*64).toFixed(1)}px)`;
    gl.forEach((d,i)=>{
      const tHit=at(i), f=seg(t,tHit-0.30,tHit);
      const sq=spring(t,tHit,0.30,0.55);
      d.style.transform=`translateY(${-470*(1-E.inCubic(f))}px) scaleX(${1+sq*0.8}) scaleY(${1-sq})`;
      d.style.opacity=String(clamp(f*3));
    });
    if(t>at(1)-0.02) scramble(eye,'NOWHERE EDITOR',t,at(1)-0.02,0.55);
    strike.style.width=(E.outExpo(phase(t,at(Math.min(3,nb-1)),0.32))*660)+'px';
    strike.style.transform=`rotate(${-1.4+Math.sin(t*7)*0.24}deg) translateX(${(-t*48).toFixed(1)}px)`;
    const sp4=phase(t,at(Math.min(4,nb-1)),0.26);
    sub.style.opacity=String(sp4);
    sub.style.transform=`translateX(${lerp(340,0,E.outCubic(sp4)).toFixed(1)}px)`;
    const sp=phase(t,at(Math.min(5,nb-1)),0.22);
    const wob=spring(t,at(Math.min(5,nb-1))+0.22,0.10,0.7);
    stamp.style.opacity=String(clamp(sp*2));
    stamp.style.transform=`rotate(${(-7+t*3.6).toFixed(2)}deg) scale(${(lerp(1.6,1,E.outBack(sp))+wob*0.06).toFixed(3)})`;
    tick.style.opacity=String(phase(t,at(1),0.3)*0.95);
    tick.textContent='00:'+String(Math.min(99,Math.floor(t*11))).padStart(2,'0');
    bar.style.transform=`scaleX(${clamp(t/dur)})`;
  };
}

// ==========================================================================
// 2. no_timeline — two tools get crossed out, then the real API line types in.
// ==========================================================================
export function no_timeline(node,dur){
  node.style.background=C.paper;
  const rows=['TIMELINE','DRAG-DROP'].map((w,i)=>{
    const r=el(node,{position:'absolute',left:'90px',top:(400+i*240)+'px',
      fontSize:'114px',fontWeight:'900',letterSpacing:'-0.04em',color:INK.full,
      opacity:'0',lineHeight:'1'});
    r.textContent=w;
    const strike=el(r,{position:'absolute',left:'-8px',top:'52%',height:'11px',width:'0px',
      background:C.ink});
    return {r,strike};
  });
  const api=el(node,{position:'absolute',left:'80px',right:'100px',top:'1010px',
    padding:'40px 44px',background:'#111',borderRadius:'12px',opacity:'0',overflow:'hidden'});
  const apiTxt=el(api,{...mono,fontSize:'31px',lineHeight:'1.7',color:'#E9E4DA',whiteSpace:'pre'});
  const API='window.seek = (t) => liveAt(t);\n// pure function of t\n// deterministic, every frame';
  const cursor=el(api,{position:'absolute',right:'28px',bottom:'34px',width:'16px',height:'34px',
    background:C.green,opacity:'0'});
  const roll=el(node,{position:'absolute',right:'90px',top:'190px',fontSize:'44px',fontWeight:'700',
    letterSpacing:'0.02em',color:C.green,...mono});
  const POOL=['CODE','SCENE','FRAME','BEAT','CODE'];
  const bar=el(node,{position:'absolute',left:'0',top:'0',width:'100%',height:'10px',background:C.green,transformOrigin:'0 50%'});

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    rows.forEach(({r,strike},i)=>{
      const t0=at(i*2)+0.04;
      const enter=E.outCubic(phase(t,t0,0.24));
      const exit=E.outCubic(phase(t,t0+0.78,0.24));
      r.style.opacity=String(clamp(0.99*enter*(1-exit)));
      r.style.transform=`translateX(${(lerp(820,0,enter)+lerp(0,-1040,exit)).toFixed(1)}px)`;
      strike.style.width=(E.outExpo(phase(t,t0+0.30,0.26))*118)+'%';
      strike.style.transform='rotate(-1.2deg)';
    });
    const a=phase(t,at(4),0.38);
    api.style.opacity=String(a);
    api.style.transform=`translateY(${lerp(46,0,E.outCubic(a)).toFixed(1)}px)`;
    apiTxt.textContent=typed(API,t,at(4)+0.04,46);
    cursor.style.opacity=String((a>0 && Math.floor(t*2.6)%2===0)?1:0);
    cursor.style.transform=`translateY(${(Math.sin(t*2.2)*3).toFixed(1)}px)`;
    wordRoll(roll,'CODE',POOL,t,0.0,0.11);
    bar.style.transform=`scaleX(${clamp(t/dur)})`;
  };
}

// ==========================================================================
// 3. real_code — the actual scene source scrolls; a green bar walks the lines.
// ==========================================================================
export function real_code(node,dur){
  node.style.background='#111';
  const head=el(node,{position:'absolute',left:'80px',top:'140px',...mono,
    fontSize:'22px',letterSpacing:'0.16em',color:LIGHT.muted,textTransform:'uppercase'});
  const dot=el(node,{position:'absolute',right:'96px',top:'148px',width:'14px',height:'14px',
    borderRadius:'50%',background:C.green});
  const LINES=[];
  if(SRC.length){
    // find the voice_wave function in the REAL file and show its actual body
    const i0=SRC.findIndex(l=>l.startsWith('export function voice_wave'));
    const start=i0>=0?i0:120;
    for(let i=start;i<Math.min(SRC.length,start+14);i++) LINES.push((SRC[i]||'').replace(/\t/g,'  '));
  }
  if(!LINES.length) LINES.push('export function voice_wave(node,dur){','  // source unavailable','}');
  const box=el(node,{position:'absolute',left:'80px',right:'70px',top:'270px'});
  const rows=LINES.map((s,i)=>{
    const r=el(box,{...mono,fontSize:'27px',lineHeight:'1',color:'#CFC9BE',
      padding:'16px 18px',whiteSpace:'pre',opacity:'0',position:'relative'});
    const num=el(r,{...mono,display:'inline-block',width:'64px',color:'#5A5A5A',fontSize:'22px'});
    num.textContent=String(i+1).padStart(2,'0');
    const tx=document.createElement('span'); tx.textContent=s; r.appendChild(tx);
    return r;
  });
  const hl=el(box,{position:'absolute',left:'0',right:'0',height:'59px',background:'rgba(34,197,94,0.15)',
    borderLeft:'4px solid '+C.green,opacity:'0'});
  const bar=el(node,{position:'absolute',left:'0',top:'0',width:'100%',height:'10px',background:C.green,transformOrigin:'0 50%'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // the code block itself keeps scrolling: 82px/s of real travel
    box.style.transform=`translateY(${(-t*82).toFixed(1)}px)`;
    rows.forEach((r,i)=>{
      const a=phase(t,at(Math.min(i,Math.floor(S.length*0.75))),0.20);
      r.style.opacity=String(clamp(a*2.8));
      r.style.transform=`translateX(${lerp(90,0,E.outCubic(a)).toFixed(1)}px)`;
    });
    if(t>0.05) scramble(head,'SCENES_T4.JS / REAL FILE',t,0.05,0.6);
    const walk=seg(t,at(Math.min(2,S.length-1)),S[S.length-1]);
    hl.style.opacity='1';
    hl.style.transform=`translateY(${Math.floor(walk*(rows.length-1))*59}px)`;
    dot.style.transform=`scale(${(1+0.4*Math.abs(Math.sin(t*4))).toFixed(3)})`;
    bar.style.transform=`scaleX(${clamp(t/dur)})`;
  };
}

// ==========================================================================
// 4. voice_wave — the REAL waveform of this line's voice, drawn from peaks.
// ==========================================================================
export function voice_wave(node,dur){
  node.style.background=C.ink;
  // marquee word behind the wave: constant horizontal travel, high contrast
  const big=el(node,{position:'absolute',top:'230px',fontSize:'196px',fontWeight:'900',
    letterSpacing:'-0.05em',color:'#232323',whiteSpace:'nowrap'});
  big.textContent='VOICE VOICE VOICE VOICE VOICE';
  const lab=el(node,{position:'absolute',left:'90px',top:'160px',opacity:'0',
    fontSize:'19px',fontWeight:'500',letterSpacing:'0.40em',textTransform:'uppercase',color:LIGHT.faint});
  lab.textContent='EDGE-TTS / HI-IN / +20%';

  const peaks=(PEAKS && (PEAKS.T4_L04||PEAKS.T4_L01)) || Array.from({length:56},(_,i)=>0.35+0.3*Math.abs(Math.sin(i*0.7)));
  const N=Math.min(56,peaks.length);
  const bars=peaks.slice(0,N).map(()=>el(node,{position:'absolute',top:'860px',width:'12px',
    borderRadius:'6px',background:C.green,height:'4px'}));
  const mid=980;
  bars.forEach((b,i)=>{ b.style.left=(80+i*17)+'px'; });

  const play=el(node,{position:'absolute',top:'760px',width:'4px',height:'440px',background:C.paper,opacity:'0'});
  const pct=el(node,{position:'absolute',left:'90px',top:'1290px',...mono,fontSize:'28px',
    color:LIGHT.muted,letterSpacing:'0.10em'});
  const total=el(node,{position:'absolute',right:'90px',top:'1290px',...mono,fontSize:'28px',
    color:LIGHT.faint,letterSpacing:'0.10em'});
  total.textContent=(TL4&&TL4.vo_total?fmt(TL4.vo_total,1)+'s VO':'');
  const bar=el(node,{position:'absolute',left:'0',top:'0',width:'100%',height:'10px',background:C.green,transformOrigin:'0 50%'});

  return (t)=>{
    const S=slots(dur), nb=S.length;
    const prog=clamp(t/dur);
    big.style.transform=`translateX(${(-t*168).toFixed(1)}px)`;
    bars.forEach((b,i)=>{
      const u=i/N;
      const on=prog>=u-0.02;
      const near=Math.exp(-Math.pow((u-prog)*14,2));
      const h=on?(30+peaks[i]*600*(0.55+near*0.9)):4;
      b.style.height=h+'px';
      b.style.top=(mid-h/2)+'px';
      b.style.opacity=String(on?0.95:0.18);
    });
    lab.style.opacity=String(phase(t,S[0],0.4));
    play.style.opacity='0.9';
    play.style.left=(80+prog*N*17)+'px';
    pct.textContent='t '+fmt(prog*dur,2)+'s';
    const beatI=Math.min(nb-1,Math.floor(t/(dur/nb)));
    bars.forEach((b,i)=>{ if(i%7===beatI%7) b.style.transform=`scaleY(${(1+0.24*Math.sin((t%(dur/nb))/(dur/nb)*Math.PI)).toFixed(3)})`; else b.style.transform='scaleY(1)'; });
    bar.style.transform=`scaleX(${clamp(t/dur)})`;
  };
}

// ==========================================================================
// 5. timeline_measure — real scene durations from timeline.json as a ruler.
// ==========================================================================
export function timeline_measure(node,dur){
  node.style.background=C.paper;
  const h=el(node,{position:'absolute',left:'90px',top:'135px',fontSize:'27px',fontWeight:'500',
    letterSpacing:'0.2em',textTransform:'uppercase',color:INK.muted});
  h.textContent='TIMELINE.JSON / MEASURED';
  const rule=el(node,{position:'absolute',left:'90px',right:'90px',top:'520px',height:'3px',background:LINE.soft});
  const sc=(TL4?TL4.scenes:[]).slice(0,11);
  const total=TL4?TL4.total:50;
  const blocks=sc.map((s,i)=>el(node,{position:'absolute',top:(540+i*56)+'px',height:'32px',
    left:'90px',width:'0px',background:i%2?'#111':'#3A3A3A',borderRadius:'3px'}));
  const nums=sc.map((s,i)=>el(node,{position:'absolute',top:(544+i*56)+'px',
    fontSize:'23px',fontWeight:'500',color:INK.body,opacity:'0',...mono}));
  const totalEl=el(node,{position:'absolute',left:'90px',bottom:'250px',fontSize:'50px',
    fontWeight:'300',color:INK.full,opacity:'0'});
  const scan=el(node,{position:'absolute',top:'500px',bottom:'240px',width:'3px',background:C.green});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    sc.forEach((s,i)=>{
      const a=phase(t,at(Math.min(i,6)),0.20);
      const w=(s.dur/total)*860;
      blocks[i].style.width=(w*a).toFixed(1)+'px';
      nums[i].style.opacity=String(a);
      nums[i].style.left=(96+w+16)+'px';
      nums[i].textContent=fmt(s.dur,2)+'s '+s.concept.replace(/_/g,' ');
    });
    const ta=phase(t,at(Math.min(7,S.length-1)),0.36);
    totalEl.style.opacity=String(ta);
    totalEl.textContent='VO '+fmt(TL4?TL4.vo_total:0,1)+'s -> film '+fmt(total,1)+'s';
    totalEl.style.transform=`translateY(${lerp(30,0,E.outCubic(ta)).toFixed(1)}px)`;
    scan.style.left=(90+clamp(t/dur)*900)+'px';
    scan.style.opacity='0.8';
    rule.style.background=`linear-gradient(90deg, ${C.ink} ${(clamp(t/dur)*100).toFixed(1)}%, rgba(17,17,17,0.16) ${(clamp(t/dur)*100).toFixed(1)}%)`;
  };
}

// ==========================================================================
// 6. cloud_log — the real render log types itself; progress bar fills.
// ==========================================================================
export function cloud_log(node,dur){
  node.style.background='#111';
  const win=el(node,{position:'absolute',left:'58px',right:'58px',top:'330px',bottom:'380px',
    background:'#0B0B0B',border:'1px solid #232323',borderRadius:'14px',overflow:'hidden'});
  const bar=el(win,{position:'absolute',left:'0',right:'0',top:'0',height:'58px',
    borderBottom:'1px solid #1E1E1E',display:'flex',alignItems:'center',padding:'0 24px',gap:'10px'});
  ['#333','#333',C.green].forEach(c=>el(bar,{width:'14px',height:'14px',borderRadius:'50%',background:c}));
  const title=el(bar,{...mono,marginLeft:'12px',fontSize:'21px',color:'#777'});
  title.textContent='box / run.yml / ubuntu-24.04';
  const LOG=[
    '$ node render_trend.mjs t4 full 30 frames',
    'FONT_GATE_PASS loaded=7 errored=0',
    'FR 0 / '+(FRAMES||1431),
    'FRAMES_DONE '+(FRAMES||1431),
    'SCENE_ERR_COUNT 0',
    'RENDER_OK',
    'BEAT_GATE PASS',
  ];
  const box2=el(win,{position:'absolute',left:'28px',right:'28px',top:'92px',...mono,
    fontSize:'28px',lineHeight:'1.95',color:'#B9B3A8',whiteSpace:'pre'});
  const progW=el(win,{position:'absolute',left:'28px',right:'28px',bottom:'30px',height:'9px',
    background:'#1A1A1A',borderRadius:'4px'});
  const prog=el(progW,{height:'100%',width:'0%',background:C.green,borderRadius:'4px'});
  const blink=el(win,{position:'absolute',left:'28px',bottom:'52px',width:'18px',height:'26px',background:C.green});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const upto=Math.floor(seg(t,S[0],S[S.length-1])*LOG.length+0.0001);
    box2.textContent=LOG.slice(0,Math.max(1,upto)).join('\n');
    prog.style.width=(clamp(t/dur)*100).toFixed(1)+'%';
    title.style.opacity=String(0.55+0.45*phase(t,at(0),0.4));
    blink.style.opacity=String(Math.floor(t*3)%2?0.9:0.15);
  };
}

// ==========================================================================
// 7. specs — three counters: 4 cores, 16 GB, 0 cost. Real odometer digits.
// ==========================================================================
export function specs(node,dur){
  node.style.background=C.paper;
  const rows=[
    ['vCPU','4','github runner'],
    ['RAM','16','gigabytes'],
    ['COST','0','public repo'],
  ];
  const built=rows.map(([lab,num,sub],i)=>{
    const y=340+i*420;
    const l=el(node,{position:'absolute',left:'90px',top:(y)+'px',opacity:'0',
      fontSize:'21px',fontWeight:'500',letterSpacing:'0.4em',color:INK.muted,textTransform:'uppercase'});
    l.textContent=lab;
    const n=el(node,{position:'absolute',left:'86px',top:(y+34)+'px',fontSize:'220px',
      fontWeight:'900',letterSpacing:'-0.05em',lineHeight:'1',color:INK.full,opacity:'0'});
    n.style.fontVariantNumeric='tabular-nums';
    let setOdo=null;
    try { setOdo=odometer(n,2); } catch(e) { setOdo=null; }
    const s=el(node,{position:'absolute',right:'90px',top:(y+150)+'px',opacity:'0',
      fontSize:'31px',fontWeight:'300',color:INK.body});
    s.textContent=sub;
    const hair=el(node,{position:'absolute',left:'90px',right:'90px',top:(y+320)+'px',height:'2px',
      background:LINE.soft,transformOrigin:'0 50%',transform:'scaleX(0)'});
    return {l,n,s,hair,num:parseFloat(num),setOdo};
  });
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    built.forEach((b,i)=>{
      const a=phase(t,at(i*2),0.26);
      b.l.style.opacity=String(a);
      const c=phase(t,at(i*2+1),0.18);
      b.n.style.opacity=String(c);
      // odometer: real digit columns rolling, then a hair of upward travel
      const v=E.outExpo(c)*b.num;
      if(b.setOdo) b.setOdo(v);
      b.n.style.transform=`translate(0,${lerp(40,0,E.outCubic(c)).toFixed(1)}px)`;
      b.s.style.opacity=String(phase(t,at(i*2+1),0.28));
      b.s.style.transform=`translateX(${lerp(80,0,E.outCubic(phase(t,at(i*2+1),0.34))).toFixed(1)}px)`;
      b.hair.style.transform=`scaleX(${E.outExpo(phase(t,at(i*2+1),0.46)).toFixed(4)})`;
    });
  };
}

// ==========================================================================
// 8. split — phone writes, cloud renders: packets flow between two columns.
// ==========================================================================
export function split(node,dur){
  node.style.background=C.paper;
  const midX=540;
  const sep=el(node,{position:'absolute',left:(midX-1)+'px',top:'260px',bottom:'320px',width:'2px',
    background:LINE.soft});
  const L=el(node,{position:'absolute',left:'76px',top:'370px',width:'400px'});
  const R=el(node,{position:'absolute',left:'576px',top:'370px',width:'420px'});
  const lh=el(L,{fontSize:'70px',fontWeight:'900',letterSpacing:'-0.03em',color:INK.full});
  lh.textContent='PHONE';
  const lc=el(L,{marginTop:'22px',fontSize:'30px',fontWeight:'300',color:INK.body,lineHeight:'1.5'});
  lc.textContent='writes the script,\nthe scenes, the voice lines';
  const rh=el(R,{fontSize:'70px',fontWeight:'900',letterSpacing:'-0.03em',color:C.green});
  rh.textContent='CLOUD';
  const rc=el(R,{marginTop:'22px',fontSize:'30px',fontWeight:'300',color:INK.body,lineHeight:'1.5'});
  rc.textContent='renders '+(FRAMES||1431)+' frames,\nthe mix, the mp4';
  const cableY=1260;
  el(node,{position:'absolute',left:'110px',right:'110px',top:cableY+'px',height:'2px',background:LINE.soft});
  const dots=Array.from({length:12},()=>el(node,{position:'absolute',top:(cableY-7)+'px',width:'14px',
    height:'14px',borderRadius:'50%',background:C.green,opacity:'0'}));
  const pack=el(node,{position:'absolute',top:(cableY-30)+'px',padding:'10px 18px',borderRadius:'8px',
    background:'#111',color:C.paper,...mono,fontSize:'21px',opacity:'0'});
  pack.textContent='render.mp4';
  const lock=el(node,{position:'absolute',left:'110px',top:'1610px',fontSize:'28px',fontWeight:'300',
    color:INK.muted,opacity:'0'});
  lock.textContent='one dispatch at a time / no parallel races';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    [lh,lc,rh,rc].forEach((e,i)=>{
      const a=phase(t,at(Math.min(i,3)),0.22);
      e.style.opacity=String(a);
      e.style.transform=`translateX(${lerp(i<2?-220:220,0,E.outCubic(a)).toFixed(1)}px)`;
    });
    const flow=clamp((t-S[0])/(dur-S[0]));
    dots.forEach((d,i)=>{
      const u=(flow*2.4+i/12)%1;
      d.style.left=(110+u*(W-240))+'px';
      d.style.opacity=String((0.65*Math.sin(u*Math.PI)).toFixed(3));
    });
    const p=seg(t,at(Math.min(4,S.length-1)),at(Math.min(6,S.length-1)));
    pack.style.opacity=String(p>0&&p<1?1:0);
    pack.style.left=(110+E.inOutCubic(p)*(W-380))+'px';
    lock.style.opacity=String(phase(t,at(Math.min(6,S.length-1)),0.36));
    sep.style.transform=`scaleY(${lerp(0,1,E.outCubic(clamp(t/1.1))).toFixed(4)})`;
  };
}

// ==========================================================================
// 9. beat_gate — the QA gate itself: the 0.9s rule, swept on the finished MP4.
// ==========================================================================
export function beat_gate(node,dur){
  node.style.background=C.ink;
  const eye=el(node,{position:'absolute',left:'90px',top:'160px',fontSize:'19px',fontWeight:'500',
    letterSpacing:'0.40em',textTransform:'uppercase',color:LIGHT.faint,opacity:'0'});
  eye.textContent='QA GATE / FINISHED MP4';
  const hd=el(node,{position:'absolute',left:'90px',top:'230px',fontSize:'92px',fontWeight:'900',
    letterSpacing:'-0.04em',lineHeight:'1',color:LIGHT.full,opacity:'0',whiteSpace:'pre'});
  hd.textContent='NO STILL\nOVER 0.9s';
  const big=el(node,{position:'absolute',right:'82px',top:'440px',fontSize:'188px',fontWeight:'900',
    letterSpacing:'-0.05em',color:C.green,opacity:'0',...mono});
  big.textContent='0.90';

  const track=el(node,{position:'absolute',left:'78px',right:'78px',top:'880px',height:'240px'});
  const cells=Array.from({length:34},(_,i)=>{
    const c=el(track,{position:'absolute',width:'18px',borderRadius:'3px',background:C.green,opacity:'0.22'});
    c.style.left=(i*26)+'px';
    return c;
  });
  const scan=el(node,{position:'absolute',top:'840px',width:'4px',height:'320px',background:C.paper});
  const cap=el(node,{position:'absolute',left:'90px',top:'1180px',fontSize:'31px',fontWeight:'300',
    color:LIGHT.body,opacity:'0',lineHeight:'1.55'});
  cap.textContent='every frame diffed against the last,\nthe longest run of near-identical\nframes must stay under the gate';
  const stamp=el(node,{position:'absolute',right:'90px',bottom:'320px',padding:'16px 28px',
    border:'5px solid '+C.green,color:C.green,fontSize:'46px',fontWeight:'900',letterSpacing:'0.08em',
    opacity:'0',transformOrigin:'50% 50%'});
  stamp.textContent='GATE';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    eye.style.opacity=String(phase(t,at(0),0.28));
    const hp=phase(t,at(1),0.30);
    hd.style.opacity=String(hp);
    hd.style.transform=`translateY(${lerp(70,0,E.outCubic(hp)).toFixed(1)}px)`;
    const bp=phase(t,at(2),0.26);
    big.style.opacity=String(bp);
    big.style.transform=`translateX(${lerp(240,0,E.outCubic(bp)).toFixed(1)}px)`;
    const sweep=clamp(t/dur);
    cells.forEach((c,i)=>{
      const u=i/cells.length;
      const on=sweep>=u-0.03;
      const h=44+Math.abs(Math.sin(i*1.7+t*4.5))*160;
      c.style.height=h.toFixed(1)+'px';
      c.style.top=(120-h/2).toFixed(1)+'px';
      c.style.opacity=String(on?0.96:0.14);
    });
    scan.style.left=(78+sweep*(W-156))+'px';
    const cp=phase(t,at(3),0.32);
    cap.style.opacity=String(cp);
    cap.style.transform=`translateX(${lerp(70,0,E.outCubic(cp)).toFixed(1)}px)`;
    const sp=phase(t,at(Math.min(5,S.length-1)),0.22);
    stamp.style.opacity=String(clamp(sp*2));
    stamp.style.transform=`rotate(${(-4+t*2.8).toFixed(2)}deg) scale(${lerp(1.5,1,E.outBack(sp)).toFixed(3)})`;
  };
}

// ==========================================================================
// 10. result_strip — real frames of this very reel on a film strip.
// ==========================================================================
export function result_strip(node,dur){
  node.style.background=C.ink;
  const eyebrowEl=el(node,{position:'absolute',left:'90px',top:'160px',fontSize:'19px',
    fontWeight:'500',letterSpacing:'0.40em',textTransform:'uppercase',color:LIGHT.faint,opacity:'0'});
  eyebrowEl.textContent='THIS FILM / REAL FRAMES';
  const IMGS=['assets/self_01.png','assets/self_02.png','assets/self_03.png',
              'assets/self_04.png','assets/self_05.png','assets/self_06.png'];
  const strip=el(node,{position:'absolute',left:'0',top:'540px',height:'660px',display:'flex',
    gap:'24px',alignItems:'center'});
  const frames=IMGS.map((src,i)=>{
    const f=el(strip,{width:'340px',height:'604px',background:'#1A1A1A',borderRadius:'10px',
      overflow:'hidden',flex:'0 0 auto',position:'relative'});
    const im=document.createElement('img');
    im.src=src; im.style.cssText='width:100%;height:100%;object-fit:cover;display:block';
    f.appendChild(im);
    const n=el(f,{position:'absolute',right:'12px',bottom:'10px',...mono,fontSize:'16px',color:'#fff',opacity:'0.65'});
    n.textContent='f'+String(180+i*233).padStart(4,'0');
    return f;
  });
  const play=el(node,{position:'absolute',left:'50%',top:'440px',marginLeft:'-46px',width:'92px',
    height:'92px',borderRadius:'50%',background:C.green,opacity:'0'});
  el(play,{position:'absolute',left:'38px',top:'28px',width:'0',height:'0',
    borderTop:'18px solid transparent',borderBottom:'18px solid transparent',borderLeft:'26px solid #111'});
  const fin=el(node,{position:'absolute',left:'90px',bottom:'360px',fontSize:'40px',fontWeight:'300',
    color:LIGHT.body,opacity:'0'});
  fin.textContent=(TL4?fmt(TL4.total,1)+'s / 1080x1920 / 30fps':'');

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    eyebrowEl.style.opacity=String(phase(t,at(0),0.28));
    frames.forEach((f,i)=>{
      const a=phase(t,at(Math.min(i,5)),0.18);
      f.style.opacity=String(a);
      f.style.transform=`translateY(${lerp(100,0,E.outCubic(a)).toFixed(1)}px) scale(${(0.9+0.1*a).toFixed(4)})`;
    });
    // constant travel: the strip never parks
    strip.style.transform=`translate(${lerp(170,-560,clamp(t/dur)).toFixed(1)}px,`+
      `${(Math.sin(t*1.3)*12-t*16).toFixed(1)}px) rotate(${(-5+t*1.5).toFixed(2)}deg)`;
    const pa=phase(t,at(Math.min(6,S.length-1)),0.22);
    play.style.opacity=String(pa);
    play.style.transform=`scale(${(1+spring(t,at(Math.min(6,S.length-1))+0.2,0.3,0.6)).toFixed(4)}) rotate(${(t*24).toFixed(1)}deg)`;
    const fp=phase(t,at(Math.min(7,S.length-1)),0.28);
    fin.style.opacity=String(fp);
    fin.style.transform=`translateX(${lerp(100,0,E.outCubic(fp)).toFixed(1)}px)`;
  };
}

// ==========================================================================
// 11. cta — comment bubble + the three words people can comment.
// ==========================================================================
export function cta(node,dur){
  node.style.background=C.paper;
  const small=el(node,{position:'absolute',left:'90px',top:'230px',fontSize:'21px',fontWeight:'500',
    letterSpacing:'0.4em',textTransform:'uppercase',color:INK.muted,opacity:'0'});
  small.textContent='SEND IT TO YOUR INBOX';
  const big=el(node,{position:'absolute',left:'90px',top:'300px',fontSize:'130px',fontWeight:'900',
    letterSpacing:'-0.045em',lineHeight:'0.95',color:INK.full,opacity:'0'});
  big.textContent='Comment';
  const words=['SOURCE','PROMPT','STACK'];
  const chips=words.map((w,i)=>{
    const c=el(node,{position:'absolute',left:'90px',top:(530+i*200)+'px',padding:'20px 40px',
      border:'3px solid '+C.ink,borderRadius:'60px',fontSize:'62px',fontWeight:'700',
      letterSpacing:'0.02em',color:INK.full,opacity:'0',background:'transparent'});
    c.textContent=w;
    return c;
  });
  const bubble=el(node,{position:'absolute',right:'92px',bottom:'310px',width:'380px',
    padding:'34px 24px',borderRadius:'28px',background:C.green,opacity:'0'});
  el(bubble,{fontSize:'66px',fontWeight:'900',color:'#062B12',textAlign:'center'}).textContent='SOURCE';
  el(bubble,{position:'absolute',left:'40px',bottom:'-24px',width:'48px',height:'28px',
    background:C.green,clipPath:'polygon(0 0,100% 0,0 100%)'});
  const handle=el(node,{position:'absolute',left:'90px',bottom:'180px',fontSize:'32px',
    fontWeight:'500',color:INK.muted,opacity:'0'});
  handle.textContent='@deeperwithharsh';
  const bar=el(node,{position:'absolute',left:'0',top:'0',width:'100%',height:'10px',background:C.green,transformOrigin:'0 50%'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    small.style.opacity=String(phase(t,at(0),0.28));
    const ba=phase(t,at(1),0.24);
    big.style.opacity=String(ba);
    big.style.transform=`translate(${lerp(-420,0,E.outCubic(ba)).toFixed(1)}px,${lerp(60,0,E.outCubic(ba)).toFixed(1)}px)`;
    chips.forEach((c,i)=>{
      const k=Math.min(2+i, S.length-1);
      const a=phase(t,at(k),0.22);
      const sq=spring(t,at(k)+0.22,0.22,0.5);
      c.style.opacity=String(a);
      c.style.transform=`translateX(${lerp(-300,0,E.outCubic(a)).toFixed(1)}px) scale(${(1+sq*0.12).toFixed(4)})`;
      c.style.borderColor = i===0 ? C.green : C.ink;
      c.style.color = i===0 ? '#0B7A34' : INK.full;
    });
    const pop=phase(t,at(Math.min(3,S.length-1)),0.26);
    bubble.style.opacity=String(pop);
    bubble.style.transform=`scale(${lerp(0.6,1,E.outBack(pop)).toFixed(4)}) rotate(${(lerp(9,-t*2.4,E.outCubic(pop))).toFixed(2)}deg)`;
    handle.style.opacity=String(phase(t,at(0)+0.2,0.4));
    bar.style.transform=`scaleX(${clamp(t/dur)})`;
  };
}
