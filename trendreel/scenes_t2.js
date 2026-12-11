// scenes_t2.js — Trend 2: 3D Puffy Clay (three.js). 11 scenes, each its own concept.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const CLAY1='#E8E4DC', CLAY2='#D6D0C4', SHADOW='rgba(30,26,20,0.20)';
// CSS-clay sphere: layered radial gradients fake subsurface + rim light
const clayBall=(parent,size,style)=>{
  const b=mk('div','',parent,{position:'absolute',width:size+'px',height:size+'px',
    borderRadius:'50%',background:
      `radial-gradient(circle at 34% 28%, #FBF8F2 0%, ${CLAY1} 28%, ${CLAY2} 62%, #B8B0A2 100%)`,
    boxShadow:`inset -${size*0.10}px -${size*0.12}px ${size*0.20}px rgba(60,50,40,.28),
               inset ${size*0.06}px ${size*0.05}px ${size*0.12}px rgba(255,255,255,.75),
               0 ${size*0.10}px ${size*0.16}px ${SHADOW}`,...style});
  return b;
};

// ---------- macro_open — macro surface inversion ----------
export function macro_open(node,dur){
  node.style.background='#EFEBE3';
  const world=mk('div','',node,{position:'absolute',inset:'-60%',willChange:'transform',
    backgroundImage:`radial-gradient(circle at 50% 50%, #D6D0C4 0 26%, transparent 27%),
                     radial-gradient(circle at 0% 0%, #E2DCD2 0 22%, transparent 23%)`,
    backgroundSize:'260px 260px,180px 180px',opacity:'0.55'});
  const ball=clayBall(node,760,{left:'50%',top:'50%',marginLeft:'-380px',marginTop:'-380px',
    willChange:'transform'});
  const rim=mk('div','',ball,{position:'absolute',inset:'0',borderRadius:'50%',
    background:`radial-gradient(circle at 78% 82%, rgba(34,197,94,.34), transparent 46%)`});
  const spec=mk('div','',ball,{position:'absolute',left:'26%',top:'20%',width:'120px',
    height:'76px',borderRadius:'50%',background:'rgba(255,255,255,.85)',filter:'blur(10px)'});
  const label=mk('div','mono',node,{position:'absolute',left:'0',right:'0',bottom:'240px',
    textAlign:'center',fontSize:'26px',color:'#5A5A5A',letterSpacing:'0.30em'});
  return (t)=>{
    // camera pulls back: the clay surface starts filling frame (macro), ends as an object
    const z=E.inOutCubic(seg(t,0,2.9));
    const sc=lerp(11.5,1.0,z);
    ball.style.transform=`scale(${sc}) rotate(${lerp(-14,0,z)*0.4}deg)`;
    world.style.transform=`scale(${lerp(6.0,1.0,z)}) translate(${lerp(120,0,z)}px,${lerp(-90,0,z)}px)`;
    world.style.opacity=String(lerp(0.9,0.35,z));
    spec.style.opacity=String(lerp(0.15,0.85,seg(t,0.5,2.4)));
    // settle squash on arrival
    const sq=spring(t,2.86,0.05,0.5);
    ball.style.borderRadius=`${50+sq*12}% ${50-sq*12}% 50% 50%`;
    rim.style.opacity=String(seg(t,1.6,2.6));
    label.textContent=typed('SURFACE · 0.4mm',t,2.2,16);
  };
}

// ---------- claymorph — SURFACE-TENSION MORPH ----------
export function claymorph(node,dur){
  node.style.background='#EFEBE3';
  const stage=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
    width:'700px',height:'700px',marginLeft:'-350px',marginTop:'-350px',
    display:'flex',alignItems:'center',justifyContent:'center'});
  const box=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
    width:'420px',height:'420px',marginLeft:'-210px',marginTop:'-210px',
    background:`linear-gradient(145deg,#F4F0E8,${CLAY2})`,
    boxShadow:`inset -8px -10px 26px rgba(60,50,40,.22), inset 8px 8px 18px rgba(255,255,255,.8),
               0 34px 50px rgba(30,26,20,.22)`,willChange:'transform,border-radius'});
  const blob=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
    width:'420px',height:'420px',marginLeft:'-210px',marginTop:'-210px',
    borderRadius:'50%',background:`radial-gradient(circle at 34% 28%, #FBF8F2, ${CLAY1} 34%, ${CLAY2} 70%, #B8B0A2)`,
    boxShadow:`inset -10px -14px 30px rgba(60,50,40,.24), 0 30px 46px ${SHADOW}`,
    opacity:'0',willChange:'transform,border-radius'});
  const dent=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
    width:'520px',height:'520px',marginLeft:'-260px',marginTop:'-260px',
    borderRadius:'50%',border:'0px solid rgba(34,197,94,.55)',opacity:'0'});
  const cap=mk('div','mono',node,{position:'absolute',left:'0',right:'0',bottom:'250px',
    textAlign:'center',fontSize:'25px',color:'#5A5A5A',letterSpacing:'0.26em'});
  return (t)=>{
    // 1) box -> sphere: corners round out under surface tension, with overshoot
    const m1=seg(t,0.1,1.01);
    const e1=E.inOutCubic(m1);
    const over=spring(t,0.98,0.09,0.55);
    const r=lerp(6,50,e1)+over*10;
    box.style.borderRadius=`${r}%`;
    box.style.transform=`scale(${lerp(1,0.94,e1)}) rotate(${lerp(0,8,e1)}deg)`;
    blob.style.opacity=String(seg(t,0.72,1.02));
    if(t>0.75){
      const m2=seg(t,0.86,1.35);
      blob.style.opacity=String(seg(t,0.86,1.05)*(1-seg(t,1.95,2.2)));
      blob.style.transform=`scale(${lerp(0.9,1.0,E.outBack(clamp(m2)))*lerp(1,0.86,seg(t,1.4,2.2))})`;
      blob.style.borderRadius=`${lerp(56,44,seg(t,1.0,1.5))}% ${lerp(44,56,seg(t,1.0,1.5))}% ${lerp(50,46,seg(t,1.0,1.5))}% ${lerp(50,54,seg(t,1.0,1.5))}%`;
    }
    // 2) tension ring collapses inward, turning blob into cube-ish again
    const ring=seg(t,1.45,2.05);
    dent.style.opacity=String(ring>0?(1-ring)*0.9:0);
    dent.style.borderWidth=lerp(22,1,E.outCubic(ring))+'px';
    dent.style.transform=`scale(${lerp(1.35,0.82,E.inOutCubic(ring))})`;
    // 3) final settle: box shears back into a ball for the next beat
    box.style.opacity=String(1-seg(t,1.9,2.25));
    blob.style.opacity=String(seg(t,1.9,2.1));
    blob.style.transform=`scale(${lerp(0.86,1.0,E.outBack(clamp(seg(t,1.95,2.5))))})`;
    blob.style.borderRadius=`${lerp(46,50,seg(t,2.0,2.4))}%`;
    cap.textContent=typed('NORMAL · ROUGH · 0.35',t,1.3,20);
  };
}

// ---------- drop — GRAVITY DROP + impulse propagation ----------
export function drop(node,dur){
  node.style.background='#EFEBE3';
  const floor=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'72%',
    height:'8px',background:'rgba(30,26,20,0.10)',borderRadius:'4px',
    transform:'scaleX(0)'});
  const ball=clayBall(node,340,{left:'50%',top:'0',marginLeft:'-170px',
    willChange:'transform'});
  const shadowEl=mk('div','',node,{position:'absolute',left:'50%',top:'72%',
    width:'300px',height:'56px',marginLeft:'-150px',marginTop:'-20px',
    borderRadius:'50%',background:'rgba(30,26,20,0.26)',filter:'blur(16px)',
    opacity:'0',willChange:'transform'});
  const ripple=(parent,delay)=>{
    const r=mk('div','',parent,{position:'absolute',left:'50%',top:'72%',
      width:'40px',height:'16px',marginLeft:'-20px',marginTop:'-8px',
      borderRadius:'50%',border:'3px solid rgba(34,197,94,0.55)',opacity:'0'});
    return (t)=>{
      const p=seg(t,delay,delay+0.62);
      r.style.opacity=String(p>0?(1-p)*0.85:0);
      const s=lerp(1,14,E.outCubic(p));
      r.style.transform=`scale(${s})`;
    };
  };
  const rips=[ripple(node,1.24),ripple(node,1.34),ripple(node,1.46)];
  const HIT=1.24;
  return (t)=>{
    floor.style.transform=`scaleX(${seg(t,0.05,0.35)})`;
    // fall: accelerate, hit, then squash+stretch restitution chain
    const fall=seg(t,0.05,HIT);
    const y=-(H*0.72-340)*Math.pow(1-E.inQuad(fall),1);
    const fallY=lerp(-340, (H*0.72-340-0), E.inQuad(fall));
    ball.style.transform=`translateY(${-340+fallY}px)`;
    const sq=spring(t,HIT,0.26,0.62);
    ball.style.transform+=` scale(${1+sq*0.55},${1-sq*0.55})`;
    ball.style.transformOrigin='50% 100%';
    // second smaller bounce
    const b2=seg(t,HIT+0.30,HIT+0.78);
    if(t>HIT+0.28){
      const by=-Math.sin(b2*Math.PI)*150;
      ball.style.transform=`translateY(${(H*0.72-340)+by}px) scale(${1+spring(t,HIT+0.78,0.14,0.5)*0.4},${1-spring(t,HIT+0.78,0.14,0.5)*0.4})`;
    }
    // shadow reacts to height
    const h=Math.max(0,-(fallY-340));
    shadowEl.style.opacity=String(0.10+0.22*seg(t,0,0.4));
    shadowEl.style.transform=`scale(${lerp(1.35,1,E.outCubic(fall))})`;
    rips.forEach(f=>f(t));
  };
}

// ---------- orbit — 70° camera orbit around clay object ----------
export function orbit(node,dur){
  node.style.background='#EFEBE3';
  const plat=mk('div','',node,{position:'absolute',left:'50%',top:'58%',
    width:'620px',height:'140px',marginLeft:'-310px',marginTop:'-70px',
    borderRadius:'50%',background:`radial-gradient(ellipse at 50% 40%, ${CLAY2}, #C9C2B4)`,
    boxShadow:`0 26px 44px rgba(30,26,20,.22)`,willChange:'transform'});
  const obj=mk('div','',node,{position:'absolute',left:'50%',top:'58%',
    width:'380px',height:'380px',marginLeft:'-190px',marginTop:'-330px',
    transformStyle:'preserve-3d',willChange:'transform'});
  // 4 faces of a clay box; depth faked by brightness + rim
  const faces=[];
  const dims=[[380,380,0,0,0,0,'bright'],[380,380,0,0,-190,0,'mid'],
              [380,380,-190,0,0,90,'dark'],[380,380,190,0,0,-90,'darker']];
  // simpler: one puffy box + a side face that reveals on rotation
  const front=mk('div','',obj,{position:'absolute',inset:'0',
    borderRadius:'34px',background:`linear-gradient(150deg,#F7F3EC,${CLAY2})`,
    boxShadow:`inset -12px -14px 34px rgba(60,50,40,.22), inset 10px 10px 22px rgba(255,255,255,.85),
               0 30px 46px ${SHADOW}`});
  const side=mk('div','',obj,{position:'absolute',top:'0',left:'0',width:'380px',
    height:'380px',borderRadius:'34px',transformOrigin:'left center',
    transform:'rotateY(90deg)',
    background:`linear-gradient(180deg,#BEB6A8,#9E968A)`,
    boxShadow:`inset 0 12px 30px rgba(0,0,0,.22)`,opacity:'0'});
  const glint=mk('div','',front,{position:'absolute',left:'16%',top:'12%',
    width:'90px',height:'52px',borderRadius:'50%',background:'rgba(255,255,255,.8)',
    filter:'blur(7px)'});
  const tag=mk('div','mono',node,{position:'absolute',left:'0',right:'0',bottom:'250px',
    textAlign:'center',fontSize:'24px',color:'#5A5A5A',letterSpacing:'0.24em'});
  return (t)=>{
    // orbit 0 -> 70deg; side face unrolls, glint slides across
    const o=E.inOutCubic(seg(t,0.05,1.6));
    const ang=lerp(0,70,o);
    obj.style.transform=`rotateY(${ang}deg) rotateX(${lerp(0,-6,o)}deg)`;
    side.style.opacity=String(seg(t,0.15,0.5));
    front.style.boxShadow=`inset -12px -14px 34px rgba(60,50,40,.22),
      inset 10px 10px 22px rgba(255,255,255,.85),0 30px 46px ${SHADOW},
      ${lerp(-10,-40,o)}px ${lerp(-6,-18,o)}px 0 rgba(0,0,0,.10)`;
    glint.style.transform=`translateX(${lerp(0,210,E.inOutCubic(seg(t,0.2,1.5)))}px)`;
    glint.style.opacity=String(lerp(0.9,0.25,seg(t,1.1,1.8)));
    plat.style.transform=`rotateY(${-ang*0.15}deg) rotateX(74deg)`;
    // settle with a tiny overshoot on the floor plane
    const st=spring(t,1.62,0.04,0.5);
    plat.style.transform+=` translateY(${st*8}px)`;
    tag.textContent=typed('ORBIT 70°',t,1.2,14);
  };
}
