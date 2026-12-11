// scenes_t1.js — Trend 1: AI Workflow. Each scene = one distinct motion concept.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const FS = (n,w=800)=>`font-size:${n}px;font-weight:${w};letter-spacing:-0.03em;line-height:0.92;`;

// ---------- S1 typefall — KINETIC TYPE AS OBJECT ----------
export function typefall(node,dur){
  node.style.background=C.ink;
  const slab=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'900px',height:'420px',margin:'-210px 0 0 -450px',background:C.paper,
    transformOrigin:'50% 50%'});
  const wrap=mk('div','',slab,{position:'absolute',inset:'0',display:'flex',
    alignItems:'center',justifyContent:'center',gap:'6px'});
  const L=['A','G','E','N','T'];
  const gl=L.map((ch,i)=>{
    const d=mk('div','',wrap,{...{fontSize:'210px',fontWeight:900,letterSpacing:'-0.05em',
      color:C.ink,transformOrigin:'50% 100%',willChange:'transform'}});
    d.textContent=ch; return d;
  });
  // shockwave element
  const ring=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'10px',height:'10px',margin:'-5px 0 0 -5px',borderRadius:'50%',
    border:`3px solid ${C.green}`,opacity:'0'});
  return (t)=>{
    const T=0.34;
    gl.forEach((d,i)=>{
      const t0=i*0.115, tHit=t0+0.30;
      const y=-900*(1-8*Math.pow(seg(t,t0,tHit),3))||0;
      const yRaw=y;
      const sq=spring(t,tHit,0.22);
      const fall=seg(t,t0,tHit);
      const yy=-900*(1-Math.pow(fall,3));   // ease in (accelerate)
      d.style.transform=`translateY(${yy}px) scaleY(${1-sq}) scaleX(${1+sq*0.8})`;
      d.style.opacity= t<t0?0:1;
    });
    // T tips and springs back at 1.9s
    const tip=spring(t,1.95,0.09,0.7);
    gl[4].style.transform+=` rotate(${tip*60}deg)`;
    // slab shadow
    slab.style.transform=`rotate(${lerp(-1.4,0,seg(t,0,1.2))}deg) translateY(${spring(t,1.72,4)}px)`;
    // shockwave from left at 2.35s
    const sw=seg(t,2.35,2.85);
    if(sw>0){
      ring.style.opacity=String((1-sw)*0.9);
      const s=lerp(10,1500,E.outCubic(sw));
      ring.style.width=s+'px'; ring.style.height=s+'px';
      ring.style.margin=`${-s/2}px 0 0 ${-s/2}px`;
    }
    // letters shear with the wave
    gl.forEach((d,i)=>{ if(t>2.35&&t<2.75){ d.style.letterSpacing='-0.05em'; } });
  };
}

// ---------- S2 crack — MASK REVEAL (slit meaning) ----------
export function crack(node,dur){
  node.style.background=C.ink;
  const word=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',fontSize:'170px',fontWeight:900,color:C.paper,
    letterSpacing:'-0.05em'});
  word.textContent='AGENT';
  const slit=mk('div','',node,{position:'absolute',left:'50%',top:'0',bottom:'0',
    width:'2px',marginLeft:'-1px',background:C.green,overflow:'hidden',
    boxShadow:`0 0 40px ${C.green}`});
  const inner=mk('div','',slit,{position:'absolute',left:'50%',top:'0',width:'1080px',
    height:'100%',transform:'translateX(-50%)',background:C.ink,opacity:'0'});
  const code=mk('div','mono',inner,{position:'absolute',left:'40px',top:'50%',
    transform:'translateY(-50%)',fontSize:'26px',lineHeight:'1.75',color:'#8C8C8C',
    whiteSpace:'pre'});
  const LINES=[
    'agent.skills = [',
    "  'manim', 'motion-canvas',",
    "  'threejs', 'wgpu-shaders',",
    "  'remotion', 'gsap-motion' ]",
    'await agent.render()',
  ];
  const spans=LINES.map(l=>{const d=mk('div','',code);d.textContent=l;d.style.clipPath='inset(0 100% 0 0)';return d;});
  const renderTok=mk('span','',code,{color:C.green,fontWeight:700});
  return (t)=>{
    const open=seg(t,0.15,0.62);
    const w=lerp(2,340,E.inOutCubic(open));
    slit.style.width=w+'px'; slit.style.marginLeft=(-w/2)+'px';
    slit.style.background = open>0.9? 'transparent': C.green;
    inner.style.opacity=String(open>0.55?1:0);
    // push into the slit
    const push=seg(t,0.9,2.2);
    const sc=lerp(1,1.85,E.inOutCubic(push));
    slit.style.width=(w*sc)+'px'; slit.style.marginLeft=(-w*sc/2)+'px';
    slit.style.height='100%';
    inner.style.transform=`translateX(-50%) scale(${lerp(1,1.0,push)})`;
    // word fades as we push in
    word.style.opacity=String(1-seg(t,0.8,1.5));
    // lines draw on
    spans.forEach((s,i)=>{
      const p=seg(t,1.6+i*0.16,2.2+i*0.16);
      s.style.clipPath=`inset(0 ${100-p*100}% 0 0)`;
      s.style.color= p>0.99? '#C9C9C9':'#8C8C8C';
    });
    // render() token pulses
    const pu=Math.max(0,Math.sin((t-3.0)*9))*Math.exp(-Math.max(0,t-3.0)*1.6);
    renderTok.textContent='render()';
    renderTok.style.textShadow=`0 0 ${18*pu}px ${C.green}`;
  };
}

// ---------- S3 morph_frame — MORPH (continuity is the transition) ----------
export function morph_frame(node,dur){
  node.style.background=C.ink;
  const panel=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'980px',height:'551px',marginLeft:'-490px',marginTop:'-275px',
    background:'#0A0A0A',border:`1px solid #2A2A2A`,borderRadius:'2px',overflow:'hidden'});
  const codeTxt=mk('div','mono',panel,{position:'absolute',left:'34px',top:'34px',
    fontSize:'23px',lineHeight:'1.7',color:'#5A5A5A',whiteSpace:'pre'});
  codeTxt.textContent="import {render} from 'animation-skills'\n\nawait render({\n  scene: 'clay',\n  frames: 651\n})";
  const thumb=mk('div','',panel,{position:'absolute',inset:'0',opacity:'0',
    background:`linear-gradient(135deg,#1a1a1a,#0a0a0a)`});
  const perf=mk('div','',node,{position:'absolute',left:'0',top:'50%',width:'56px',
    height:'0',marginTop:'0',background:C.ink,opacity:'0'});
  const holes=[...Array(9)].map(()=>mk('div','',perf,{position:'absolute',left:'16px',
    width:'24px',height:'24px',borderRadius:'4px',background:C.paper,opacity:'0'}));
  const tag=mk('div','mono',node,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',fontSize:'30px',color:C.green,opacity:'0',
    letterSpacing:'0.18em'});
  tag.textContent='RENDERED 651 FRAMES';
  return (t)=>{
    const m=seg(t,0.1,0.75);
    const e=E.inOutCubic(m);
    const w=lerp(980,486,e), h=lerp(551,864,e);
    const r=lerp(2,34,e);
    panel.style.width=w+'px'; panel.style.height=h+'px';
    panel.style.marginLeft=(-w/2)+'px'; panel.style.marginTop=(-h/2)+'px';
    panel.style.borderRadius=r+'px';
    codeTxt.style.opacity=String(1-seg(t,0.25,0.6));
    thumb.style.opacity=String(seg(t,0.35,0.72));
    thumb.style.background=`radial-gradient(120% 90% at 30% 20%,#232323,#0a0a0a 70%)`;
    // perforations punch in with stagger
    const ph=seg(t,0.7,0.95);
    perf.style.height=(lerp(0,860,ph))+'px';
    perf.style.marginTop=(-lerp(0,860,ph)/2)+'px';
    perf.style.left=(lerp(-60,-2,ph))+'px';
    perf.style.opacity=String(ph);
    holes.forEach((hl,i)=>{
      const p=seg(t,0.78+i*0.035,0.86+i*0.035);
      hl.style.opacity=String(p);
      hl.style.transform=`scale(${E.outBack(clamp(p))})`;
      hl.style.top=(28+i*92)+'px';
    });
    // slow drift of the thumbnail
    const drift=lerp(1.05,1.0,seg(t,0.4,2.4));
    thumb.style.transform=`scale(${drift})`;
    tag.style.opacity=String(seg(t,1.5,1.9)*(1-seg(t,2.5,2.9)));
  };
}

// ---------- S4 forcefield — chips attracted, then lock into ring ----------
export function forcefield(node,dur){
  node.style.background=C.paper;
  const N=6;
  const labels=['manim','motion-canvas','threejs','wgpu','remotion','gsap'];
  const chips=labels.map((lb,i)=>{
    const c=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
      width:'300px',height:'104px',marginLeft:'-150px',marginTop:'-52px',
      background:C.ink,borderRadius:'14px',display:'flex',alignItems:'center',
      justifyContent:'center',color:C.paper,fontSize:'26px',fontWeight:600,
      letterSpacing:'-0.01em',willChange:'transform'});
    c.textContent=lb;
    const edge=mk('div','',c,{position:'absolute',left:'14px',right:'14px',top:'0',
      height:'3px',background:C.green,borderRadius:'2px'});
    return {c,edge,lb};
  });
  const counter=mk('div','mono',node,{position:'absolute',left:'50%',bottom:'150px',
    transform:'translateX(-50%)',fontSize:'24px',color:'#5A5A5A',letterSpacing:'0.2em'});
  return (t)=>{
    const sweep=seg(t,0.05,0.72);      // attractor sweeps in
    const lock=seg(t,0.72,1.0);
    const ax=lerp(-200,W*0.5,sweep), ay=lerp(H*1.05,H*0.46,sweep);
    chips.forEach(({c,edge},i)=>{
      // start scattered with lag, pull toward the ring position
      const ang=-Math.PI/2 + i*(Math.PI*2/N);
      const R=250;
      const tx=W/2+Math.cos(ang)*R, ty=H*0.46+Math.sin(ang)*R;
      const sx=W/2+Math.cos(ang+2.3)*R*2.4, sy=H*0.46+Math.sin(ang+2.3)*R*2.4;
      const lag=Math.max(0,sweep-i*0.03);
      const p=E.outCubic(clamp((lag*1.0)));
      const lockP=E.outBack(clamp(seg(t,0.72+i*0.02,0.95+i*0.02)));
      const x=lerp(sx,tx,Math.min(1,p*0.75+lockP*0.25));
      const y=lerp(sy,ty,Math.min(1,p*0.75+lockP*0.25));
      // orient toward attractor while free
      const dx=ax-x, dy=ay-y;
      const freeAng=Math.atan2(dy,dx)*180/Math.PI*(1-lockP);
      c.style.transform=`translate(${x-W/2}px,${y-H/2}px) rotate(${freeAng*0.22}deg) scale(${lerp(1.16,1,lockP)})`;
      c.style.opacity=String(clamp(p*2));
      edge.style.width=`calc(100% - 28px)`;
    });
    // radial compression on lock complete
    const comp=spring(t,1.98,0.06,0.4);
    chips.forEach(({c},i)=>{
      const ang=-Math.PI/2 + i*(Math.PI*2/N);
      const R=250*(1-comp);
      const x=W/2+Math.cos(ang)*R, y=H*0.46+Math.sin(ang)*R;
      if(t>1.95) c.style.transform=`translate(${x-W/2}px,${y-H/2}px) rotate(0deg) scale(1)`;
    });
    counter.textContent=typed('6 SKILLS · 1 REPO',t,2.1,18);
  };
}
