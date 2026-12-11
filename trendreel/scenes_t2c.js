// scenes_t2c.js — Trend 2 scenes 9-11: tension, gravity_cta, cta.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const CLAY1='#E8E4DC', CLAY2='#D6D0C4', SHADOW='rgba(30,26,20,0.20)';

// ---------- tension — SURFACE TENSION SNAP ----------
export function tension(node,dur){
  node.style.background='#EFEBE3';
  // two posts
  const postL=mk('div','',node,{position:'absolute',left:'170px',top:'46%',
    width:'56px',height:'420px',marginTop:'-210px',borderRadius:'28px',
    background:`linear-gradient(90deg,#F2EDE4,${CLAY2})`,
    boxShadow:`inset -6px 0 14px rgba(60,50,40,.18), 0 18px 28px ${SHADOW}`});
  const postR=mk('div','',node,{position:'absolute',right:'170px',top:'46%',
    width:'56px',height:'420px',marginTop:'-210px',borderRadius:'28px',
    background:`linear-gradient(90deg,#F2EDE4,${CLAY2})`,
    boxShadow:`inset 6px 0 14px rgba(60,50,40,.18), 0 18px 28px ${SHADOW}`});
  // membrane between them: a drooping sheet
  const SEGS=22, chain=[];
  for(let i=0;i<SEGS;i++){
    const band=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
      width:(W-400)/SEGS+3+'px',height:'16px',borderRadius:'8px',
      background:`linear-gradient(180deg,#F7F3EC,${CLAY2})`,
      boxShadow:`0 8px 12px ${SHADOW}`,transformOrigin:'50% 50%',
      willChange:'transform'});
    chain.push(band);
  }
  const snapTxt=mk('div','mono',node,{position:'absolute',left:'0',right:'0',bottom:'280px',
    textAlign:'center',fontSize:'28px',color:'#5A5A5A',letterSpacing:'0.22em'});
  const SNAP=1.15;
  return (t)=>{
    const sag=seg(t,0.05,SNAP);
    const snap=seg(t,SNAP,SNAP+0.06);
    const after=seg(t,SNAP,SNAP+0.55);
    const span=W-400;
    chain.forEach((b,i)=>{
      const u=i/(SEGS-1);
      const x0=200+span*u;
      // parabola of a hanging membrane: max droop at center
      const droop=Math.sin(u*Math.PI)*lerp(0,150,E.inQuad(sag));
      // after snap, band retracts toward the posts
      const retract=E.outCubic(after);
      const x=lerp(x0, x0<W/2? 230 : W-230, retract);
      const y=lerp(droop, 0, retract);
      const rot=lerp(0, (u-0.5)*90*retract, 1);
      const sc=lerp(1, 0.25, retract);
      b.style.transform=`translate(${x-W/2}px,${y}px) rotate(${rot*retract}deg) scale(${sc})`;
      b.style.opacity=String(1-retract*0.15);
      // tension brightening: green sheen builds before snap
      const tens=seg(t,SNAP-0.35,SNAP);
      b.style.background=`linear-gradient(180deg,${lerp(0,tens,0)>=0?
        `rgba(${lerp(247,34,tens)},${lerp(243,197,tens)},${lerp(236,94,tens)},1)`:'#F7F3EC'},${CLAY2})`;
      b.style.height=lerp(16,8,E.inQuad(tens))+'px';
    });
    // snap recoil: posts kick outward
    const kick=spring(t,SNAP+0.05,0.08,0.5);
    postL.style.transform=`translateX(${-kick*90}px) rotate(${-kick*5}deg)`;
    postR.style.transform=`translateX(${kick*90}px) rotate(${kick*5}deg)`;
    snapTxt.textContent = t<SNAP ? typed('TENSION  '+lerp(0,100,seg(t,0.1,SNAP)).toFixed(0)+'%',t,0.2,40)
                                 : typed('SNAP',t,SNAP+0.02,20);
    snapTxt.style.color = t>=SNAP&&t<SNAP+0.4 ? C.green : '#5A5A5A';
  };
}

// ---------- gravity_cta — clay falls into a stack that spells the CTA ----------
export function gravity_cta(node,dur){
  node.style.background='#EFEBE3';
  const floor=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'70%',
    height:'10px',background:'rgba(30,26,20,0.12)'});
  const word='CLAY';
  const balls=[];
  for(let i=0;i<4;i++){
    const b=mk('div','',node,{position:'absolute',left:(200+i*175)+'px',top:'0',
      width:'150px',height:'150px',borderRadius:'50%',
      background:`radial-gradient(circle at 34% 28%, #FBF8F2, ${CLAY1} 30%, ${CLAY2} 66%, #B8B0A2)`,
      boxShadow:`inset -10px -12px 26px rgba(60,50,40,.26), 0 20px 30px ${SHADOW}`,
      willChange:'transform'});
    balls.push(b);
  }
  const label=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'76%',
    textAlign:'center',fontSize:'52px',fontWeight:900,color:C.ink,letterSpacing:'-0.03em',
    opacity:'0',whiteSpace:'nowrap'});
  label.textContent='mrdoob/three.js';
  const meta=mk('div','mono',node,{position:'absolute',left:'0',right:'0',top:'82%',
    textAlign:'center',fontSize:'26px',color:'#5A5A5A',letterSpacing:'0.22em',
    opacity:'0'});
  meta.textContent='3D FOR THE WEB · FREE';
  const FLOORY=H*0.70-150;
  return (t)=>{
    balls.forEach((b,i)=>{
      const t0=0.05+i*0.13, hit=t0+0.42;
      const fall=seg(t,t0,hit);
      const y=lerp(-260,FLOORY,E.inQuad(fall));
      const sq=spring(t,hit,0.28,0.6);
      b.style.transform=`translateY(${y}px) scale(${1+sq*0.5},${1-sq*0.5})`;
      b.style.transformOrigin='50% 100%';
      b.style.opacity=String(t<t0?0:1);
    });
    const lp=seg(t,1.05,1.5);
    label.style.opacity=String(lp);
    label.style.transform=`translateY(${lerp(20,0,E.outCubic(lp))}px)`;
    meta.style.opacity=String(seg(t,1.3,1.7));
    floor.style.opacity=String(seg(t,0.02,0.2));
  };
}

// ---------- cta — clay ball flattens into the CTA line ----------
export function cta(node,dur){
  node.style.background='#EFEBE3';
  const ball=mk('div','',node,{position:'absolute',left:'50%',top:'40%',
    width:'420px',height:'420px',marginLeft:'-210px',marginTop:'-210px',
    borderRadius:'50%',
    background:`radial-gradient(circle at 34% 28%, #FBF8F2, ${CLAY1} 30%, ${CLAY2} 66%, #B8B0A2)`,
    boxShadow:`inset -12px -14px 30px rgba(60,50,40,.26), 0 34px 50px ${SHADOW}`,
    willChange:'transform,border-radius'});
  const big=mk('div','',node,{position:'absolute',left:'50%',top:'62%',
    transform:'translate(-50%,-50%)',fontSize:'110px',fontWeight:900,color:C.ink,
    letterSpacing:'-0.045em',opacity:'0',whiteSpace:'nowrap',lineHeight:0.95,
    textAlign:'center'});
  big.innerHTML='THREE<br>CLAIMS.';
  const sub=mk('div','mono',node,{position:'absolute',left:'0',right:'0',top:'76%',
    textAlign:'center',fontSize:'27px',color:'#5A5A5A',letterSpacing:'0.20em',
    opacity:'0',whiteSpace:'nowrap'});
  sub.textContent='NEW REPO · EVERY WEEK';
  const rule=mk('div','',node,{position:'absolute',left:'50%',top:'82%',
    height:'6px',background:C.green,width:'0px',borderRadius:'3px'});
  return (t)=>{
    // ball squashes down into a flat slab, then the slab becomes the underline
    const flat=E.inOutCubic(seg(t,0.05,0.75));
    ball.style.transform=`scale(${lerp(1,1.5,flat)},${lerp(1,0.22,flat)}) translateY(${lerp(0,260,flat)}px)`;
    ball.style.borderRadius=`${lerp(50,26,flat)}%`;
    ball.style.opacity=String(1-seg(t,0.72,1.0));
    const bp=seg(t,0.62,1.05);
    big.style.opacity=String(bp);
    big.style.transform=`translate(-50%,-50%) scale(${lerp(0.88,1,E.outBack(clamp(bp)))})`;
    sub.style.opacity=String(seg(t,1.1,1.45));
    const u=E.outExpo(seg(t,1.15,1.75));
    rule.style.width=(lerp(0,560,u))+'px';
    rule.style.marginLeft=(-lerp(0,560,u)/2)+'px';
  };
}
