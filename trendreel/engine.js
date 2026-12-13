// engine.js — deterministic timeline. Every visual state is a pure function of t.
export const W=1080, H=1920;
export const C={paper:'#F5F3EF', ink:'#111111', green:'#22C55E'};
export const E={
  lin:t=>t,
  inQuad:t=>t*t,
  outQuad:t=>1-(1-t)*(1-t),
  inOutQuad:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,
  inCubic:t=>t*t*t,
  outCubic:t=>1-Math.pow(1-t,3),
  inOutCubic:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
  outExpo:t=>t>=1?1:1-Math.pow(2,-10*t),
  inExpo:t=>t<=0?0:Math.pow(2,10*t-10),
  outBack:(t,s=1.70158)=>{const c3=s+1;return 1+c3*Math.pow(t-1,3)+s*Math.pow(t-1,2);},
  inOutBack:t=>{const c1=1.70158,c2=c1*1.525;return t<.5?(Math.pow(2*t,2)*((c2+1)*2*t-c2))/2:(Math.pow(2*t-2,2)*((c2+1)*(2*t-2)+c2)+2)/2;},
  outElastic:t=>{const c4=(2*Math.PI)/3;return t<=0?0:t>=1?1:Math.pow(2,-10*t)*Math.sin((t*10-.75)*c4)+1;},
};
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const seg=(t,a,b)=>clamp((t-a)/(b-a));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const range=(t,a,b)=>t>=a&&t<b;

// squash-stretch spring return; t0 = impact time
export function spring(t,t0,amp=0.24,dur=0.55,freq=3.1){
  if(t<t0) return 0;
  const u=(t-t0)/dur; if(u>=1) return 0;
  return amp*Math.exp(-4.2*u)*Math.sin(u*freq*Math.PI);
}
// gravity drop: y from -startY to 0 at tHit, ease inQuad
export function dropY(t,t0,tHit,dist){
  const u=seg(t,t0,tHit); return -dist*(1-E.inQuad(u));
}
export function mk(tag,cls,parent,style){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(style)Object.assign(e.style,style);
  (parent||document.getElementById('stage')).appendChild(e);
  return e;
}
// deterministic "typewriter" that reveals characters by count
export function typed(text,t,t0,cps=30){return text.slice(0,Math.max(0,Math.floor((t-t0)*cps)));}

// Glide (motiondivision/motion generator): eased approach with a decaying
// oscillation - lands with a soft settle instead of a hard stop.
export function glide(t,t0,dur,from=0,to=1){
  const p=clamp((t-t0)/Math.max(1e-3,dur));
  const e=1-Math.pow(1-p,3);
  const wobble=Math.sin(p*Math.PI*2.2)*Math.pow(1-p,2)*0.035;
  return from+(to-from)*(e+wobble);
}

// ---- reference-inspired text machines -----------------------------------
// Scramble decode (designbookmark "Scramble text"): glyphs resolve left to
// right into the final string. Pure function of t - deterministic frames.
const GLYPHS='█▓▒░#@%&*+=<>/\\|{}[]$';
export function scramble(el,finalText,t,t0,dur=0.5){
  if(t<t0) return;
  const p=clamp((t-t0)/dur);
  const locked=Math.floor(p*finalText.length);
  let out='';
  for(let i=0;i<finalText.length;i++){
    const ch=finalText[i];
    if(i<locked||p>=1||ch===' '||ch==='\n') out+=ch;
    else out+=GLYPHS[(i*13+Math.floor(t*30)*7)%GLYPHS.length];
  }
  el.textContent=out;
}

// Word roll (designbookmark "Word roll"): the slot cycles through a pool at
// a fixed cadence, then settles on the final word.
export function wordRoll(el,finalWord,pool,t,t0,per=0.07){
  if(t<t0){return;}
  const k=Math.floor((t-t0)/per);
  el.textContent=k>=pool.length?finalWord:pool[(k+pool.indexOf(finalWord)+1)%pool.length];
}

// Odometer (designbookmark "Odometer"): real digit columns - each digit is a
// 0-9 strip translated vertically, so digits roll instead of swapping.
export function odometer(el,digits){
  el.style.display='inline-flex'; el.style.overflow='hidden'; el.style.lineHeight='1';
  const cols=[];
  for(let d=0;d<digits;d++){
    const c=document.createElement('span');
    c.style.cssText='display:inline-block;overflow:hidden;height:1em;';
    const strip=document.createElement('span');
    strip.style.cssText='display:flex;flex-direction:column;transition:none;';
    for(let n=0;n<10;n++){const s=document.createElement('span');s.textContent=String(n);strip.appendChild(s);}
    c.appendChild(strip); el.appendChild(c); cols.push(strip);
  }
  return (v)=>{
    const ss=String(Math.max(0,Math.round(v))).padStart(cols.length,'0').slice(-cols.length);
    for(let i=0;i<cols.length;i++) cols[i].style.transform=`translateY(${-(+ss[i])*10}%)`;
  };
}
