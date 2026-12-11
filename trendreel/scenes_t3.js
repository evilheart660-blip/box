// scenes_t3.js — Trend 3: Kinetic Type as physical matter. 9 scenes.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const MONO="ui-monospace,SFMono-Regular,Menlo,monospace";

// helper: a word built from per-letter spans so each letter can move independently
function word(parent,txt,opts={}){
  const {size=190,weight=900,color='#111111',top='50%',left='50%',ls='-0.045em',
         family="'Inter',sans-serif"}=opts;
  const wrap=mk('div','',parent,{position:'absolute',left,top,
    transform:'translate(-50%,-50%)',display:'flex',whiteSpace:'nowrap',
    fontFamily:family,fontSize:size+'px',fontWeight:String(weight),color,
    letterSpacing:ls,lineHeight:'1',willChange:'transform'});
  const letters=[...txt].map(ch=>{
    const s=mk('span','',wrap,{display:'inline-block',willChange:'transform',
      transformOrigin:'50% 100%'});
    s.textContent=ch===' '?'\u00A0':ch;
    return s;
  });
  return {wrap,letters};
}

// ---------- mass_fall — the word has mass and cracks the floor ----------
export function mass_fall(node,dur){
  node.style.background=C.paper;
  const floorY=H*0.70;
  const floorL=mk('div','',node,{position:'absolute',left:'0',top:floorY+'px',
    width:'50%',height:'6px',background:'#111111',transformOrigin:'right center',
    willChange:'transform'});
  const floorR=mk('div','',node,{position:'absolute',right:'0',top:floorY+'px',
    width:'50%',height:'6px',background:'#111111',transformOrigin:'left center',
    willChange:'transform'});
  const W2=word(node,'MASS',{size:230,top:'30%'});
  const HIT=0.62;
  const dust=[];
  for(let i=0;i<12;i++){
    const d=mk('div','',node,{position:'absolute',left:(W/2-6+(i-6)*11)+'px',
      top:(floorY-6)+'px',width:'5px',height:'5px',borderRadius:'50%',
      background:'#111111',opacity:'0',willChange:'transform'});
    dust.push({el:d,vx:(i-6)*13,vy:-(60+Math.abs(i-6)*26)});
  }
  return (t)=>{
    // fall under gravity, land, floor splits under the weight
    const f=E.inQuad(seg(t,0,HIT));
    const y=lerp(-460,0,f);
    const sq=spring(t,HIT,0.30,0.62);
    W2.wrap.style.transform=`translate(-50%,-50%) translateY(${y}px) scale(${1-sq*0.22},${1+sq*0.22})`;
    // floor parts
    const sp=E.outCubic(seg(t,HIT,HIT+0.42));
    floorL.style.transform=`rotate(${lerp(0,7,sp)}deg) translateY(${lerp(0,16,sp)}px)`;
    floorR.style.transform=`rotate(${lerp(0,-7,sp)}deg) translateY(${lerp(0,16,sp)}px)`;
    // letters crack into a slight V under impact
    W2.letters.forEach((s,i)=>{
      const c=Math.abs(i-(W2.letters.length-1)/2);
      const d=spring(t,HIT,0.06,0.4);
      s.style.transform=`translateY(${d*c*10}px) rotate(${d*c*1.2}deg)`;
    });
    dust.forEach(({el,vx,vy},i)=>{
      const p=seg(t,HIT+i*0.012,HIT+0.55+i*0.012);
      el.style.opacity=String(p>0&&p<1?1-p:0);
      el.style.transform=`translate(${vx*p*3.4}px,${vy*p*2.2+340*p*p}px)`;
    });
  };
}

// ---------- lattice_split — letters shear apart, re-form a new word ----------
export function lattice_split(node,dur){
  node.style.background=C.paper;
  const A=word(node,'MASS',{size:200,top:'44%'});
  const B=word(node,'WEIGHT',{size:200,top:'44%'});
  B.wrap.style.opacity='0';
  const rule=mk('div','',node,{position:'absolute',left:'0',width:'100%',height:'2px',
    background:'rgba(17,17,17,0.16)',top:'44%',opacity:'0'});
  return (t)=>{
    // phase 1: A's letters shear vertically on their own baselines
    const sh=E.inOutCubic(seg(t,0.05,0.72));
    A.letters.forEach((s,i)=>{
      const dir=i%2?1:-1;
      s.style.transform=`translateY(${dir*lerp(0,150,sh)}px) rotate(${dir*lerp(0,9,sh)}deg)`;
      s.style.opacity=String(1-seg(t,0.55,0.9));
    });
    rule.style.opacity=String(seg(t,0.1,0.4)*(1-seg(t,0.8,1.05)));
    rule.style.transform=`scaleX(${seg(t,0.1,0.8)})`;
    // phase 2: B assembles on the same baseline from the sheared slots
    B.wrap.style.opacity=String(seg(t,0.62,0.8));
    B.letters.forEach((s,i)=>{
      const p=E.outBack(clamp(seg(t,0.62+i*0.05,1.05+i*0.05)));
      const dir=i%2?1:-1;
      s.style.transform=`translateY(${dir*lerp(120,0,p)}px) scale(${lerp(0.7,1,p)})`;
      s.style.opacity=String(p);
    });
    // settle
    const st=spring(t,1.42,0.05,0.5);
    B.wrap.style.transform=`translate(-50%,-50%) scale(${1+st*0.03})`;
  };
}

// ---------- punch — the word stamps THROUGH a black slab ----------
export function punch(node,dur){
  node.style.background=C.paper;
  // black slab covering the frame, with the word knocked out of it (mask)
  const slab=mk('div','',node,{position:'absolute',inset:'0',background:'#111111',
    willChange:'transform'});
  const hole=mk('div','',slab,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',whiteSpace:'nowrap',
    fontFamily:"'Inter',sans-serif",fontSize:'250px',fontWeight:'900',
    letterSpacing:'-0.05em',lineHeight:'1',color:'transparent',
    mixBlendMode:'destination-out',willChange:'transform'});
  hole.textContent='WEIGHT';
  const shadow=mk('div','',slab,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%) translate(10px,12px)',whiteSpace:'nowrap',
    fontFamily:"'Inter',sans-serif",fontSize:'250px',fontWeight:'900',
    letterSpacing:'-0.05em',lineHeight:'1',color:'rgba(34,197,94,0.85)',
    mixBlendMode:'destination-out',opacity:'0'});
  shadow.textContent='WEIGHT';
  // the stamp: a solid word that presses down then lifts
  const stamp=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',whiteSpace:'nowrap',
    fontFamily:"'Inter',sans-serif",fontSize:'250px',fontWeight:'900',
    letterSpacing:'-0.05em',lineHeight:'1',color:'#F5F3EF',
    willChange:'transform',opacity:'0'});
  stamp.textContent='WEIGHT';
  const HIT=0.78;
  return (t)=>{
    stamp.style.opacity=String(seg(t,0.04,0.2)*(1-seg(t,1.35,1.6)));
    // press down into the slab, then retract
    const dn=E.inQuad(seg(t,0.04,HIT));
    const up=E.inQuad(seg(t,1.32,1.7));
    stamp.style.transform=`translate(-50%,-50%) translateY(${lerp(-120,0,dn)-up*260}px) scale(${lerp(1.5,1,dn)})`;
    // punch fires at HIT: the hole scales in with a shock
    const p=E.outCubic(seg(t,HIT,HIT+0.30));
    const over=spring(t,HIT+0.05,0.10,0.5);
    hole.style.transform=`translate(-50%,-50%) scale(${lerp(0.2,1,p)+over})`;
    shadow.style.opacity=String(seg(t,HIT+0.08,HIT+0.22));
    shadow.style.transform=`translate(-50%,-50%) translate(${lerp(2,14,p)}px,${lerp(3,16,p)}px) scale(${lerp(0.2,1,p)})`;
    // slab recoils and the camera pushes in
    const zoom=E.inOutCubic(seg(t,HIT+0.1,2.0));
    slab.style.transform=`scale(${1+zoom*0.16})`;
  };
}

// ---------- parallax_pan — whip pan through 4 text planes with occlusion ----------
export function parallax_pan(node,dur){
  node.style.background=C.paper;
  const layers=[
    {txt:'KINETIC',size:340,w:0.16,blur:5,op:'0.20',top:'26%',fam:MONO,ls:'0.06em'},
    {txt:'TYPE',size:150,w:0.42,blur:2,op:'0.42',top:'44%',fam:"'Inter',sans-serif",ls:'-0.03em'},
    {txt:'HAS',size:90,w:0.78,blur:0,op:'0.80',top:'58%',fam:MONO,ls:'0.28em'},
    {txt:'WEIGHT',size:250,w:1.25,blur:0,op:'1',top:'74%',fam:"'Inter',sans-serif",ls:'-0.05em'},
  ];
  const els=layers.map(L=>{
    const e=mk('div','',node,{position:'absolute',left:'0',top:L.top,whiteSpace:'nowrap',
      fontFamily:L.fam,fontSize:L.size+'px',fontWeight:'900',color:'#111111',
      letterSpacing:L.ls,lineHeight:'1',opacity:L.op,
      filter:L.blur?`blur(${L.blur}px)`:'none',willChange:'transform'});
    e.textContent=L.txt;
    return e;
  });
  const bar=mk('div','',node,{position:'absolute',inset:'0',background:C.paper,
    willChange:'transform',opacity:'0'});
  return (t)=>{
    // whip pan: each plane travels at its own rate; the fastest one wipes the frame
    const p=E.inOutCubic(seg(t,0.05,1.55));
    els.forEach((e,i)=>{
      const L=layers[i];
      const x=lerp(W*0.55, -W*0.55, p*L.w*1.0);
      e.style.transform=`translateX(${x}px)`;
    });
    // foreground occlusion wipe: a paper bar sweeps across at the end
    const wipe=seg(t,1.45,1.95);
    bar.style.opacity=String(wipe>0?1:0);
    bar.style.transform=`translateX(${lerp(W,0,E.outCubic(wipe))}px)`;
    const wipe2=seg(t,1.75,2.2);
    bar.style.transform=`translateX(${wipe2>0?lerp(0,-W,E.inCubic(wipe2)):lerp(W,0,E.outCubic(wipe))}px)`;
  };
}

