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
