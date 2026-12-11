// scenes_t1b.js — Trend 1 scenes 5-10. Different concept each.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

// ---------- S5 scale_in — SCALE INVERSION (chip surface is a world) ----------
export function scale_in(node,dur){
  node.style.background=C.paper;
  // hex dot grid surface (the chip, microscopic)
  const surf=mk('div','',node,{position:'absolute',inset:'-40%',
    backgroundImage:`radial-gradient(circle at 3px 3px, #111 2px, transparent 2px)`,
    backgroundSize:'34px 34px',opacity:'0.16',willChange:'transform'});
  const mid=mk('div','',node,{position:'absolute',inset:'-40%',
    backgroundImage:`radial-gradient(circle at 4px 4px, #111 3px, transparent 3px)`,
    backgroundSize:'120px 120px',opacity:'0.10'});
  const label=mk('div','mono',node,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',fontSize:'15px',color:C.ink,letterSpacing:'0.4em',
    opacity:'0.25',whiteSpace:'nowrap',fontWeight:600});
  label.textContent='CHIP 01 · MANIM';
  // progress ring drawn around the label
  const svgNS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(svgNS,'svg');
  svg.setAttribute('width','640'); svg.setAttribute('height','640');
  Object.assign(svg.style,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',opacity:'0.9'});
  const circ=document.createElementNS(svgNS,'circle');
  circ.setAttribute('cx','320'); circ.setAttribute('cy','320'); circ.setAttribute('r','250');
  circ.setAttribute('fill','none'); circ.setAttribute('stroke',C.green);
  circ.setAttribute('stroke-width','4'); circ.setAttribute('stroke-linecap','round');
  circ.setAttribute('transform','rotate(-90 320 320)');
  const LEN=2*Math.PI*250;
  circ.style.strokeDasharray=LEN; circ.style.strokeDashoffset=LEN;
  svg.appendChild(circ); node.appendChild(svg);
  return (t)=>{
    const dolly=E.inOutCubic(seg(t,0.0,2.1));   // pull out from micro to normal
    const sc=lerp(26,1.0,dolly);
    surf.style.transform=`scale(${sc}) translate(${lerp(-10,0,dolly)}px,${lerp(8,0,dolly)}px)`;
    surf.style.opacity=String(lerp(0.30,0.10,dolly));
    mid.style.transform=`scale(${lerp(9,1,dolly)})`;
    mid.style.opacity=String(lerp(0.16,0.06,dolly));
    label.style.opacity=String(seg(t,1.25,1.85)*0.9);
    label.style.letterSpacing=lerp(0.9,0.4,seg(t,1.3,1.9))+'em';
    const p=E.outCubic(seg(t,1.4,2.5));
    circ.style.strokeDashoffset=LEN*(1-p);
    svg.style.opacity=String(seg(t,1.2,1.6));
    svg.style.transform=`translate(-50%,-50%) scale(${E.outBack(clamp(seg(t,1.15,1.7)))})`;
  };
}

// ---------- S6 lattice — SPLIT/LATTICE real transition ----------
export function lattice(node,dur){
  node.style.background=C.paper;
  const N=7, strips=[];
  const texts=['MOTION CANVAS','MOTION CANVAS','THREEJS','THREEJS','MOTION CANVAS','THREEJS','MOTION CANVAS'];
  for(let i=0;i<N;i++){
    const s=mk('div','',node,{position:'absolute',left:'0',width:W+'px',
      height:(H/N)+'px',top:(i*(H/N))+'px',overflow:'hidden',
      background: i%2===0? C.paper : '#EDEAE4',
      borderTop:`1px solid rgba(17,17,17,0.06)`,willChange:'transform'});
    const tx=mk('div','mono',s,{position:'absolute',left:'0',top:'50%',
      transform:'translateY(-50%)',fontSize:'86px',fontWeight:800,color:C.ink,
      letterSpacing:'-0.04em',whiteSpace:'nowrap'});
    tx.textContent=texts[i];
    strips.push({s,tx,off:i*90});
  }
  // green slab sweeps through the shear
  const slab=mk('div','',node,{position:'absolute',inset:'0',background:C.green,opacity:'0'});
  return (t)=>{
    const shear=E.outExpo(seg(t,0.05,0.55));
    const back=E.outBack(clamp(seg(t,0.62,0.98)));
    strips.forEach(({s,tx,off},i)=>{
      const dir=i%2===0?1:-1;
      const x=lerp(0, dir*W*0.62, shear) * (1-back);
      s.style.transform=`translateX(${x}px)`;
      tx.style.transform=`translateY(-50%) translateX(${-off*(1-back)}px)`;
      s.style.opacity=String(1-Math.abs(x)/W*0.55);
    });
    // green flash at peak shear
    const fl=seg(t,0.42,0.58);
    slab.style.opacity=String(fl>0? (1-fl)*0.9*(1-(seg(t,0.56,0.7))) : 0);
    // reassembled: alternating strips shear into two solid halves
    const fin=seg(t,1.5,2.4);
    node.style.background = fin>0? C.paper : C.paper;
  };
}
