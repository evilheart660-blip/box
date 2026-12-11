// scenes_t1c.js — Trend 1 scenes 7-10. Draw-on, parallax, carve, CTA.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

// ---------- S7 drawon — DRAW-ON (terminal draws itself) ----------
export function drawon(node,dur){
  node.style.background=C.paper;
  const win=mk('div','',node,{position:'absolute',left:'90px',top:'560px',
    width:'900px',height:'560px',background:'#0D0D0D',borderRadius:'18px',
    overflow:'hidden',border:`3px solid ${C.ink}`});
  const bar=mk('div','',win,{position:'absolute',left:'0',top:'0',right:'0',height:'56px',
    borderBottom:`1px solid #262626`,display:'flex',alignItems:'center',
    paddingLeft:'22px',gap:'11px'});
  const dots=[0,1,2].map(i=>mk('div','',bar,{width:'15px',height:'15px',borderRadius:'50%',
    background:i===0?'#3A3A3A':'#2A2A2A',transform:'scale(0)'}));
  const body=mk('div','mono',win,{position:'absolute',left:'34px',top:'96px',right:'34px',
    fontSize:'25px',lineHeight:'1.9',color:'#D4D4D4',whiteSpace:'pre-wrap'});
  const cmdLine=mk('div','mono',body,{color:C.green});
  const out=mk('div','mono',body,{color:'#7A7A7A',marginTop:'10px',whiteSpace:'pre'});
  const cursor=mk('span','',body,{display:'inline-block',width:'13px',height:'26px',
    background:C.green,verticalAlign:'-3px',marginLeft:'4px'});
  // progress stroke that thickens
  const pbar=mk('div','',win,{position:'absolute',left:'34px',bottom:'40px',right:'34px',
    height:'22px',borderRadius:'11px',background:'#1C1C1C',overflow:'hidden'});
  const pfill=mk('div','',pbar,{position:'absolute',left:'0',top:'0',bottom:'0',
    width:'0%',background:C.green,borderRadius:'11px'});
  const ring=mk('div','',node,{position:'absolute',left:'50%',top:'50%',width:'10px',
    height:'10px',margin:'-5px 0 0 -5px',borderRadius:'50%',
    border:`3px solid ${C.green}`,opacity:'0'});
  const CMD='$ npx skills add animation-skills';
  return (t)=>{
    // window draws first (border + bar grow)
    const draw=E.outCubic(seg(t,0.02,0.34));
    win.style.clipPath=`inset(0 0 ${(1-draw)*100}% 0)`;
    dots.forEach((d,i)=>{ d.style.transform=`scale(${E.outBack(clamp(seg(t,0.16+i*0.05,0.34+i*0.05)))})`; });
    // type the command
    const typedN=Math.floor(seg(t,0.4,1.5)*CMD.length);
    cmdLine.textContent=CMD.slice(0,typedN);
    cursor.style.opacity=String(Math.floor(t*3)%2?0.15:1);
    cursor.style.display = t<1.5? 'inline-block':'none';
    // output lines appear as a real log, one per event
    const ev=[[1.6,'→ resolved 6 skills'],[1.95,'→ shared/ffmpeg backend'],[2.3,'→ 651 frames @ 30fps']];
    out.textContent=ev.filter(e=>t>e[0]).map(e=>e[1]).join('\n');
    // progress bar is DRAWN as a thickening stroke, not filled
    const pp=E.outCubic(seg(t,2.5,3.5));
    pfill.style.width=(pp*100)+'%';
    pfill.style.height=lerp(4,22,E.outCubic(seg(t,2.5,3.2)))+'px';
    pfill.style.top='50%';
    pfill.style.transform='translateY(-50%)';
    // shockwave ring at bar end
    const sw=seg(t,3.45,3.95);
    if(sw>0){
      const s=lerp(10,900,E.outCubic(sw));
      ring.style.width=s+'px'; ring.style.height=s+'px';
      ring.style.margin=`${-s/2}px 0 0 ${-s/2}px`;
      ring.style.left=`calc(34px + (900px - 68px) * ${pp})`;
      ring.style.top='calc(560px + 560px - 51px)';
      ring.style.margin='-5px 0 0 -5px';
      ring.style.opacity=String((1-sw)*0.85);
      ring.style.width='10px'; ring.style.height='10px';
      ring.style.transform=`scale(${s/10})`;
    }
  };
}

// ---------- S8 parallax — PARALLAX LAYERS with real proof screenshot ----------
export function parallax(node,dur){
  node.style.background=C.ink;
  const p0=mk('div','',node,{position:'absolute',inset:'0',background:C.ink});
  // real proof image, three depth copies
  const mkImg=(depth,scale,blur,op)=>{
    const im=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
      width:'980px',transform:'translate(-50%,-50%)',opacity:String(op),
      filter:blur?`blur(${blur}px)`:'none',willChange:'transform'});
    im.src='assets/t1_tree.png'; im.dataset.d=depth; im.dataset.sc=scale;
    return im;
  };
  const far=mkImg(0.15,0.92,3,0.35);
  const midl=mkImg(0.45,1.0,0,1);
  const near=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'0',
    height:'220px',background:`linear-gradient(180deg,${C.ink},transparent)`});
  const nearTxt=mk('div','mono',near,{position:'absolute',left:'70px',top:'70px',
    fontSize:'30px',color:C.green,letterSpacing:'0.24em',whiteSpace:'nowrap'});
  nearTxt.textContent='651 FRAMES · 21.7s · REAL RUN';
  const badge=mk('div','mono',node,{position:'absolute',right:'56px',bottom:'150px',
    padding:'14px 22px',background:C.green,color:C.ink,fontSize:'24px',fontWeight:700,
    letterSpacing:'0.12em',borderRadius:'6px'});
  badge.textContent='RUN 48588894767';
  return (t)=>{
    const pan=E.outExpo(seg(t,0.05,1.4));
    const drift=(tt)=>lerp(34,-34,tt);
    far.style.transform=`translate(calc(-50% + ${drift(pan)*0.15}px),-50%) scale(0.98)`;
    midl.style.transform=`translate(calc(-50% + ${drift(pan)*0.5}px),calc(-50% + ${lerp(0,4,pan)}px)) scale(${lerp(1.06,1.0,E.outCubic(pan))})`;
    // foreground occluder slides past, occluding the screenshot
    const occl=seg(t,1.0,1.9);
    near.style.transform=`translateY(${lerp(-220,0,occl)}px)`;
    near.style.opacity=String(lerp(1,0.0,occl)>0? 1:1);
    nearTxt.style.transform=`translateX(${lerp(0,-40,occl)}px)`;
    badge.style.opacity=String(seg(t,0.9,1.4));
    badge.style.transform=`translateY(${lerp(24,0,seg(t,0.9,1.4))}px)`;
    // slow continuous push so it never freezes
    midl.style.transform+=` translateZ(0)`;
    midl.style.scale=String(lerp(1.04,1.0,seg(t,0,2.6)));
  };
}

// ---------- S9 carve — SUBTRACTION (letters become windows) ----------
export function carve(node,dur){
  node.style.background=C.ink;
  const bg=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
    width:'900px',transform:'translate(-50%,-50%)',opacity:'0.85'});
  bg.src='assets/t1_repo.png';
  // solid slab covering it, with glyph-shaped windows punched out
  const slab=mk('div','',node,{position:'absolute',inset:'0',background:C.ink});
  const wrap=mk('div','',slab,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',fontSize:'300px',fontWeight:900,
    color:'transparent',letterSpacing:'-0.05em',lineHeight:1,
    mixBlendMode:'destination-out',whiteSpace:'nowrap'});
  wrap.textContent='AGENT';
  const cta=mk('div','mono',node,{position:'absolute',left:'0',right:'0',bottom:'240px',
    textAlign:'center',fontSize:'34px',letterSpacing:'0.22em',color:C.paper,opacity:'0'});
  const under=mk('div','',node,{position:'absolute',left:'50%',bottom:'210px',
    height:'4px',background:C.green,marginLeft:'-0px',width:'0px'});
  return (t)=>{
    // stairs: reveal the windows glyph by glyph via clip-path on the wrap
    const p=E.outCubic(seg(t,0.1,1.1));
    wrap.style.clipPath=`inset(0 ${(1-p)*100}% 0 0)`;
    // while revealing, the slab edges glint
    slab.style.boxShadow = p<1? `inset 0 0 0 0 ${C.green}` : 'none';
    bg.style.transform=`translate(-50%,-50%) scale(${lerp(1.10,1.0,seg(t,0,2.0))})`;
    cta.style.opacity=String(seg(t,1.25,1.7));
    cta.textContent='COMMENT  WORKFLOW';
    const up=E.outExpo(seg(t,1.4,2.0));
    under.style.width=(lerp(0,560,up))+'px';
    under.style.marginLeft=(-lerp(0,560,up)/2)+'px';
  };
}

// ---------- S10 cta — kinetic collapse to CTA ----------
export function cta(node,dur){
  node.style.background=C.paper;
  const words=['manim','motion-canvas','threejs','wgpu-shaders','remotion','gsap-motion'];
  const items=words.map((w,i)=>{
    const d=mk('div','mono',node,{position:'absolute',left:'90px',
      top:(300+i*150)+'px',fontSize:'46px',fontWeight:700,color:C.ink,
      opacity:'0.18',willChange:'transform',whiteSpace:'nowrap'});
    d.textContent=w;
    const tick=mk('span','',d,{color:C.green,marginRight:'16px'});
    tick.textContent='›';
    return {d,i};
  });
  const big=mk('div','',node,{position:'absolute',left:'50%',top:'52%',
    transform:'translate(-50%,-50%)',fontSize:'128px',fontWeight:900,
    letterSpacing:'-0.045em',color:C.ink,lineHeight:0.95,textAlign:'center',
    whiteSpace:'nowrap'});
  big.innerHTML='ONE<br>COMMAND.';
  const sub=mk('div','mono',node,{position:'absolute',left:'0',right:'0',top:'68%',
    textAlign:'center',fontSize:'30px',color:'#5A5A5A',letterSpacing:'0.16em',
    whiteSpace:'nowrap'});
  const word=mk('div','',node,{position:'absolute',left:'50%',bottom:'170px',
    transform:'translateX(-50%)',fontSize:'54px',fontWeight:900,color:C.ink,
    letterSpacing:'0.12em',whiteSpace:'nowrap',opacity:'0'});
  const rule=mk('div','',node,{position:'absolute',left:'50%',bottom:'140px',
    height:'6px',background:C.green,width:'0px'});
  return (t)=>{
    // list items get pulled into the headline one by one and vanish
    items.forEach(({d,i})=>{
      const suck=seg(t,0.12+i*0.055,0.52+i*0.055);
      const e=E.inCubic(suck);
      d.style.transform=`translate(${lerp(0, W*0.30-(90), e)}px,${lerp(0, H*0.52-(300+i*150), e)}px) scale(${lerp(1,0.22,e)}) rotate(${lerp(0,-6,e)}deg)`;
      d.style.opacity=String((1-e)*0.5);
    });
    const hit=seg(t,0.55,0.85);
    big.style.transform=`translate(-50%,-50%) scale(${lerp(0.86,1,E.outBack(clamp(hit)))})`;
    big.style.opacity=String(hit);
    sub.textContent=typed('npx skills add animation-skills',t,1.05,42);
    sub.style.opacity=String(seg(t,1.0,1.2));
    word.style.opacity=String(seg(t,1.6,1.95));
    word.textContent='COMMENT  WORKFLOW';
    const u=E.outExpo(seg(t,1.7,2.3));
    rule.style.width=(lerp(0,520,u))+'px';
    rule.style.marginLeft=(-lerp(0,520,u)/2)+'px';
  };
}
