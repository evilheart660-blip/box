// scenes_t2b.js — Trend 2 scenes 5-11.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const CLAY1='#E8E4DC', CLAY2='#D6D0C4', SHADOW='rgba(30,26,20,0.20)';

// ---------- press — INVISIBLE PRESS (deformation reveals structure) ----------
export function press(node,dur){
  node.style.background='#EFEBE3';
  const bed=mk('div','',node,{position:'absolute',left:'50%',top:'56%',
    width:'760px',height:'300px',marginLeft:'-380px',marginTop:'-150px',
    borderRadius:'60px',background:`linear-gradient(180deg,#E2DCD2,#CFC8BA)`,
    boxShadow:`inset 0 18px 40px rgba(60,50,40,.18), 0 24px 40px ${SHADOW}`});
  const slab=mk('div','',node,{position:'absolute',left:'50%',top:'56%',
    width:'680px',height:'230px',marginLeft:'-340px',marginTop:'-260px',
    borderRadius:'44px',background:`linear-gradient(160deg,#F9F5EF,${CLAY1})`,
    boxShadow:`inset -10px -12px 28px rgba(60,50,40,.20), inset 10px 10px 20px rgba(255,255,255,.9),
               0 26px 40px rgba(30,26,20,.18)`,willChange:'transform'});
  // internal "skeleton" lines revealed as the slab compresses
  const craft=mk('div','',slab,{position:'absolute',inset:'0',borderRadius:'44px',
    overflow:'hidden',opacity:'0'});
  const lines=[];
  for(let i=0;i<5;i++){
    const l=mk('div','',craft,{position:'absolute',left:'0',right:'0',top:(30+i*40)+'px',
      height:'3px',background:'rgba(34,197,94,0.75)',transform:'scaleX(0)',
      transformOrigin:'left center'});
    lines.push(l);
  }
  const pressDot=mk('div','',node,{position:'absolute',left:'50%',top:'0',
    width:'180px',height:'180px',marginLeft:'-90px',borderRadius:'50%',
    background:`radial-gradient(circle at 40% 34%, #FBF8F2, ${CLAY2})`,
    boxShadow:`0 20px 30px rgba(30,26,20,.20)`,opacity:'0',willChange:'transform'});
  const readout=mk('div','mono',node,{position:'absolute',right:'80px',top:'30%',
    fontSize:'30px',color:'#5A5A5A',letterSpacing:'0.10em',textAlign:'right',
    lineHeight:'1.8',whiteSpace:'pre-line'});
  const PRESS_T=0.95;
  return (t)=>{
    // presser comes down from above, hits, slab compresses
    const dn=E.inQuad(seg(t,0.05,PRESS_T));
    pressDot.style.opacity=String(seg(t,0.02,0.15));
    pressDot.style.transform=`translateY(${lerp(-260, 900, dn)}px) scale(${lerp(1.1,1,dn)})`;
    const hit=seg(t,PRESS_T,PRESS_T+0.08);
    // compression with rebound
    const comp=spring(t,PRESS_T+0.05,0.08,0.5);
    const squash=seg(t,PRESS_T+0.05,PRESS_T+0.5);
    slab.style.transform=`scaleY(${lerp(1,0.66,E.outCubic(squash))+ (-comp)})
                          scaleX(${lerp(1,1.14,E.outCubic(squash))})
                          translateY(${lerp(0,60,E.outCubic(squash))}px)`;
    bed.style.transform=`scaleY(${lerp(1,0.92,E.outCubic(seg(t,PRESS_T,PRESS_T+0.4)))})`;
    // skeleton lines get revealed by the compression, then stay
    craft.style.opacity=String(seg(t,PRESS_T+0.12,PRESS_T+0.3));
    lines.forEach((l,i)=>{
      const p=E.outCubic(seg(t,PRESS_T+0.2+i*0.07,PRESS_T+0.62+i*0.07));
      l.style.transform=`scaleX(${p})`;
    });
    // release: slab springs back but the lines remain = structure learned
    const rel=seg(t,1.95,2.35);
    slab.style.transform=`scaleY(${lerp(0.66,0.82,E.outBack(clamp(rel)))})
                          scaleX(${lerp(1.14,1.06,E.outCubic(rel))})
                          translateY(${lerp(60,24,E.outCubic(rel))}px)`;
    pressDot.style.opacity=String(1-seg(t,1.7,1.95));
    pressDot.style.transform=`translateY(${lerp(900,-600,E.inQuad(clamp(seg(t,1.6,2.0))))}px)`;
    const v=lerp(0,18,seg(t,PRESS_T,PRESS_T+0.2));
    readout.textContent = t>0.4 ? 'LOAD\n' + (lerp(0,18,seg(t,0.5,1.0))).toFixed(0) + ' N' : '';
  };
}

// ---------- macro_close — MACRO DOLLY THROUGH surface ----------
export function macro_close(node,dur){
  node.style.background='#EFEBE3';
  const surf=mk('div','',node,{position:'absolute',inset:'-70%',
    backgroundImage:`radial-gradient(circle at 2px 2px, rgba(60,50,40,.16) 1.6px, transparent 1.8px)`,
    backgroundSize:'26px 26px',willChange:'transform'});
  const pores=mk('div','',node,{position:'absolute',inset:'-70%',
    backgroundImage:`radial-gradient(circle at 50% 50%, rgba(60,50,40,.10) 26%, transparent 27%)`,
    backgroundSize:'190px 190px',willChange:'transform'});
  const hole=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'120px',height:'120px',marginLeft:'-60px',marginTop:'-60px',
    borderRadius:'50%',background:'radial-gradient(circle at 40% 36%,#2A2620,#111 70%)',
    boxShadow:`inset 0 14px 30px rgba(0,0,0,.6), 0 0 0 6px rgba(232,228,220,.9),
               0 0 60px rgba(34,197,94,.25)`,willChange:'transform',opacity:'0'});
  const scaleTxt=mk('div','mono',node,{position:'absolute',left:'70px',top:'62%',
    fontSize:'26px',color:'#5A5A5A',letterSpacing:'0.14em'});
  return (t)=>{
    // dolly in: pores grow and pass camera; surface detail becomes architecture
    const z=E.inExpo(seg(t,0.05,2.0));
    surf.style.transform=`scale(${lerp(1,7.5,z)}) rotate(${lerp(0,4,z)}deg)`;
    pores.style.transform=`scale(${lerp(1,11,z)}) translate(${lerp(0,-30,z)}px,0)`;
    surf.style.opacity=String(lerp(0.55,0.16,seg(t,0,1.2)));
    // aperture opens at the end: dark hole grows with green rim
    const ap=seg(t,1.15,2.0);
    hole.style.opacity=String(ap);
    hole.style.transform=`scale(${lerp(0.4,3.4,E.outCubic(ap))})`;
    hole.style.boxShadow=`inset 0 14px 30px rgba(0,0,0,.6), 0 0 ${lerp(0,90,ap)}px rgba(34,197,94,${0.25*ap})`;
    scaleTxt.textContent = 'z · ' + lerp(0.8,6.4,seg(t,0.1,2.0)).toFixed(1) + 'mm';
  };
}

// ---------- assemble — VORONOI ASSEMBLY (fragments gather) ----------
export function assemble(node,dur){
  node.style.background='#EFEBE3';
  const center=mk('div','',node,{position:'absolute',left:'50%',top:'48%',
    width:'430px',height:'430px',marginLeft:'-215px',marginTop:'-215px',
    borderRadius:'32px',background:`linear-gradient(155deg,#F7F3EC,${CLAY2})`,
    boxShadow:`inset -10px -12px 30px rgba(60,50,40,.20), inset 10px 10px 22px rgba(255,255,255,.85),
               0 34px 50px ${SHADOW}`,opacity:'0',willChange:'transform'});
  // 12 fragments, deterministic angles (voronoi-ish wedges)
  const N=12, frags=[];
  for(let i=0;i<N;i++){
    const a=(i/N)*Math.PI*2 + (i%3)*0.12;
    const f=mk('div','',node,{position:'absolute',left:'50%',top:'48%',
      width:'150px',height:'150px',marginLeft:'-75px',marginTop:'-75px',
      background:`linear-gradient(${(i*37)%360}deg,#E6E0D6,#CEC6B8)`,
      borderRadius:`${(i%4)*22+8}px`,
      boxShadow:`inset -4px -6px 14px rgba(60,50,40,.20), inset 4px 4px 10px rgba(255,255,255,.75),
                 0 14px 22px ${SHADOW}`,willChange:'transform',opacity:'0'});
    const ang=a, R=520+(i%4)*130;
    frags.push({f,x:Math.cos(ang)*R,y:Math.sin(ang)*R,rot:(i%2?1:-1)*(40+i*14),delay:i*0.045});
  }
  const lock=mk('div','',node,{position:'absolute',left:'50%',top:'48%',
    width:'520px',height:'520px',marginLeft:'-260px',marginTop:'-260px',
    borderRadius:'50%',border:'4px solid rgba(34,197,94,.55)',opacity:'0',
    willChange:'transform'});
  return (t)=>{
    frags.forEach(({f,x,y,rot,delay})=>{
      const p=E.outBack(clamp(seg(t,0.05+delay,0.85+delay)));
      const s=seg(t,0.85+delay,1.05+delay);
      const cx=lerp(x,0,Math.pow(p,1.6)), cy=lerp(y,0,Math.pow(p,1.6));
      // late stage: fragments shrink into the slab seam, then vanish
      const con=E.inCubic(clamp(seg(t,0.95+delay*0.5,1.35+delay*0.5)));
      f.style.transform=`translate(${cx*(1-con)}px,${cy*(1-con)}px) rotate(${lerp(rot,0,p)}deg) scale(${lerp(1,0.32,con)})`;
      f.style.opacity=String(p*(1-con));
    });
    const built=seg(t,0.9,1.45);
    center.style.opacity=String(built);
    center.style.transform=`scale(${lerp(0.72,1,E.outBack(clamp(built)))}) rotate(${lerp(-6,0,E.outCubic(built))}deg)`;
    // lock ring: array finishes, green ring tightens
    const lr=seg(t,1.35,1.95);
    lock.style.opacity=String(lr>0?(1-lr*0.75):0);
    lock.style.transform=`scale(${lerp(1.5,0.86,E.inOutCubic(lr))})`;
    // slab breathes once assembled
    const br=spring(t,1.9,0.05,0.5);
    center.style.transform=`scale(${1+br}) rotate(0deg)`;
  };
}

// ---------- carve_clay — STYLUS CARVE (subtractive) ----------
export function carve_clay(node,dur){
  node.style.background='#EFEBE3';
  const slab=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'720px',height:'720px',marginLeft:'-360px',marginTop:'-360px',
    borderRadius:'40px',background:`linear-gradient(150deg,#F7F3EC,${CLAY2})`,
    boxShadow:`inset -12px -14px 34px rgba(60,50,40,.22), inset 12px 12px 24px rgba(255,255,255,.85),
               0 40px 56px ${SHADOW}`,overflow:'hidden'});
  // grooves carved out (green-lit)
  const grooves=[[0,90,720,26],[0,300,720,18],[0,500,720,30],[240,0,22,720],[520,0,16,720]];
  const gEls=grooves.map(([x,y,w,h])=>{
    const g=mk('div','',slab,{position:'absolute',left:x+'px',top:y+'px',
      width:w+'px',height:h+'px',background:'#2A2620',borderRadius:'14px',
      transform:'scaleX(0)',transformOrigin:'left center',opacity:'0'});
    const glow=mk('div','',g,{position:'absolute',inset:'0',borderRadius:'14px',
      boxShadow:'inset 0 0 26px rgba(34,197,94,.55)'});
    return g;
  });
  const stylus=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'26px',height:'260px',marginLeft:'-13px',marginTop:'-330px',
    borderRadius:'13px 13px 4px 4px',
    background:`linear-gradient(180deg,#3A3A3A,#111)`,
    boxShadow:'0 20px 30px rgba(0,0,0,.35)',willChange:'transform',opacity:'0'});
  const tip=mk('div','',stylus,{position:'absolute',left:'3px',bottom:'-22px',
    width:'20px',height:'26px',background:C.green,borderRadius:'0 0 9px 9px',
    boxShadow:`0 0 22px ${C.green}`});
  const shards=[];
  for(let i=0;i<10;i++){
    const s=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
      width:(10+i%5*6)+'px',height:(10+i%4*8)+'px',background:'#D8D2C6',
      borderRadius:'3px',opacity:'0',willChange:'transform'});
    shards.push({s,a:(i/10)*Math.PI*2,v:220+i*24,d:i*0.04});
  }
  return (t)=>{
    // three carve passes, each: stylus dives, groove opens, shards fly
    const passes=[0.10,0.72,1.34];
    let active=-1;
    passes.forEach((p0,k)=>{
      const dp=seg(t,p0,p0+0.20);
      if(dp>0&&dp<1) active=k;
    });
    if(active>=0){
      stylus.style.opacity='1';
      const p0=passes[active], dp=seg(t,p0,p0+0.20);
      const gy=[90,300,500][active];
      stylus.style.transform=`translateY(${lerp(-420, gy-330, E.inQuad(dp))}px) rotate(${lerp(-14,0,dp)}deg)`;
      const g=grooves[active];
      const grow=seg(t,p0+0.14,p0+0.46);
      gEls[active].style.opacity='1';
      gEls[active].style.transform=`scaleX(${E.outCubic(grow)})`;
      // shards eject at the carve moment
      shards.forEach(({s,a,v,d},i)=>{
        const sp=seg(t,p0+0.14+d,p0+0.62+d);
        if(sp<=0||sp>=1) return;
        s.style.opacity=String((1-sp)*0.9);
        const r=v*sp;
        s.style.transform=`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+60*sp*sp}px) rotate(${a*90*sp}deg)`;
      });
    } else {
      stylus.style.opacity=String(t<passes[0]?0: (t>passes[2]+0.3? 1-seg(t,passes[2]+0.3,passes[2]+0.6):0));
    }
    // final: all grooves lit, slab breathing
    const fin=seg(t,1.95,2.5);
    if(fin>0){
      stylus.style.opacity=String(1-fin);
      gEls.forEach((g,i)=>g.style.opacity=String(Math.max(Number(g.style.opacity)||0, 0.85)));
    }
  };
}
