// scenes_t1.js — Trend 1, scenes 1-4.
// Typography rule for every scene: one DISPLAY word (168px/900, tight) + one
// EYEBROW (14px/400, tracked) + one CAPTION (30px, muted). Never a single tier.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed,scramble,wordRoll,odometer} from './engine.js';
import {beatPlan,slots,phase,lastBeat} from './beats.js';
import {T,Wt,INK,LINE,LIGHT,display,headline,caption,eyebrow,micro,code} from './type.js';

// ---------- S1 typefall — KINETIC TYPE AS OBJECT ----------
export function typefall(node,dur){
  node.style.background=C.ink;

  const slab=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'900px',height:'420px',margin:'-210px 0 0 -450px',background:C.paper,
    transformOrigin:'50% 50%'});

  const wrap=mk('div','',slab,{position:'absolute',inset:'0',display:'flex',
    alignItems:'center',justifyContent:'center',gap:'4px'});
  const L=['A','G','E','N','T'];
  const gl=L.map((ch)=>{
    const d=mk('div','',wrap,{fontSize:'196px',fontWeight:Wt.black,
      letterSpacing:'-0.055em',lineHeight:'0.86',color:C.ink,
      transformOrigin:'50% 100%',willChange:'transform'});
    d.textContent=ch; return d;
  });

  // eyebrow ABOVE the slab — 18px, tracked, muted. Deliberately tiny next to 196px.
  const eye=mk('div','',node,{position:'absolute',left:'90px',
    top:'calc(50% - 268px)',whiteSpace:'nowrap',opacity:'0',
    fontSize:'18px',fontWeight:Wt.book,letterSpacing:'0.40em',
    textTransform:'uppercase',color:LIGHT.faint});
  eye.textContent='Trend 01 · Agent Skills';

  // caption BELOW the slab — 32px, light weight, two short lines
  const cap=mk('div','',node,{position:'absolute',left:'90px',
    top:'calc(50% + 236px)',width:'860px',opacity:'0',whiteSpace:'pre-line',
    fontSize:'32px',fontWeight:Wt.light,lineHeight:'1.46',
    letterSpacing:'-0.010em',color:LIGHT.body});
  cap.textContent='Five letters.\nOne line of code.';

  // accent rule under the eyebrow
  const rule=mk('div','',node,{position:'absolute',left:'90px',
    top:'calc(50% - 232px)',height:'3px',width:'0px',background:C.green});

  const ring=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'10px',height:'10px',margin:'-5px 0 0 -5px',borderRadius:'50%',
    border:`3px solid ${C.green}`,opacity:'0'});

  return (t)=>{
    // Every beat carries one new readable action: glyph 0 lands on beat 0,
    // glyph 1 on beat 1, ... and the extras (rule, eyebrow, caption, shockwave)
    // ride the same boundaries. No beat is a hold.
    const S=slots(dur), nb=S.length;
    const at=k=>S[Math.min(k,nb-1)];

    gl.forEach((d,i)=>{
      const tHit=at(i), t0=tHit-0.30;
      const fall=seg(t,t0,tHit);
      const yy=-760*(1-Math.pow(fall,3));
      const sq=spring(t,tHit,0.26,0.60);
      d.style.transform=`translateY(${yy}px) scaleY(${1-sq}) scaleX(${1+sq*0.82})`;
      d.style.opacity=String(clamp(fall*3.2));
    });

    // last glyph tips over then rights itself on the closing beat
    const tip=spring(t,at(nb-1)+0.10,0.10,0.70);
    gl[4].style.transform+=` rotate(${tip*58}deg)`;

    slab.style.transform=`rotate(${lerp(-1.5,0,seg(t,-0.3,0.9))}deg) translateY(${spring(t,at(Math.max(0,nb-2)),4)}px)`;

    const eIn=phase(t,at(Math.max(0,nb-3)),0.40);
    eye.style.opacity=String(eIn*0.95);
    eye.style.transform=`translateY(${lerp(14,0,E.outCubic(eIn))}px)`;
    rule.style.width=(lerp(0,96,E.outExpo(phase(t,at(Math.max(0,nb-4)),0.50)))+'px');
    const cIn=phase(t,at(nb-1),0.42);
    cap.style.opacity=String(cIn);
    cap.style.transform=`translateY(${lerp(16,0,E.outCubic(cIn))}px)`;

    // shockwave rides the last beat, so the final second is never still
    const sw=phase(t,at(nb-1)+0.15,0.55);
    if(sw>0){
      ring.style.opacity=String((1-sw)*0.85);
      const s=lerp(10,1600,E.outCubic(sw));
      ring.style.width=s+'px'; ring.style.height=s+'px';
      ring.style.margin=`${-s/2}px 0 0 ${-s/2}px`;
    }
  };
}

// ---------- S2 crack — MASK REVEAL: a slit opens into a real log ----------
export function crack(node,dur){
  node.style.background=C.ink;

  // headline sits BEHIND the slit, huge but light — it is atmosphere, not the message
  const word=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    transform:'translate(-50%,-50%)',fontSize:'230px',fontWeight:Wt.black,
    color:'#1C1C1C',letterSpacing:'-0.06em',whiteSpace:'nowrap'});
  word.textContent='AGENT';

  // small tracked label ABOVE the slit — sets the subject
  const topLabel=mk('div','',node,{position:'absolute',left:'50%',top:'430px',
    transform:'translateX(-50%)',whiteSpace:'nowrap',opacity:'0',
    fontSize:'17px',fontWeight:Wt.book,letterSpacing:'0.40em',
    textTransform:'uppercase',color:LIGHT.faint});
  topLabel.textContent='skills registry';

  const slit=mk('div','',node,{position:'absolute',left:'50%',top:'0',bottom:'0',
    width:'2px',marginLeft:'-1px',background:C.green,overflow:'hidden',
    boxShadow:`0 0 48px ${C.green}`});

  const panel=mk('div','',slit,{position:'absolute',left:'50%',top:'50%',
    width:'960px',transform:'translate(-50%,-50%)',opacity:'0',
    background:'#0B0B0B',border:`1px solid #232323`,borderRadius:'4px',
    padding:'44px 48px 40px'});

  // panel header: tiny mono label + a 3px green tick — micro vs body contrast
  const pHead=mk('div','mono',panel,{fontSize:'15px',fontWeight:Wt.medium,
    letterSpacing:'0.26em',textTransform:'uppercase',color:LIGHT.muted,
    marginBottom:'26px'});
  pHead.textContent='agent.skills';

  const LINES=[
    ["'manim'",'300 frames'],
    ["'motion-canvas'",'procedural'],
    ["'threejs'",'3D'],
    ["'wgpu-shaders'",'GPU'],
  ];
  const rows=LINES.map(([k,v])=>{
    const r=mk('div','',panel,{display:'flex',justifyContent:'space-between',
      alignItems:'baseline',padding:'13px 0',
      borderBottom:'1px solid rgba(245,243,239,0.07)'});
    const a=mk('div','mono',r,{fontSize:'28px',fontWeight:Wt.book,color:'#E8E4DC'});
    a.textContent=k;
    const b=mk('div','mono',r,{fontSize:'19px',fontWeight:Wt.light,
      letterSpacing:'0.10em',color:LIGHT.faint});
    b.textContent=v;
    return {r,a,b};
  });

  const call=mk('div','mono',panel,{marginTop:'30px',fontSize:'27px',
    fontWeight:Wt.bold,color:C.green});
  call.textContent='await agent.render()';

  const renderBar=mk('div','',panel,{marginTop:'24px',height:'3px',width:'100%',
    background:'rgba(245,243,239,0.10)',overflow:'hidden',opacity:'0'});
  const renderFill=mk('div','',renderBar,{height:'100%',width:'0%',background:C.green});
  const tick=mk('div','mono',panel,{marginTop:'16px',fontSize:'18px',
    letterSpacing:'0.12em',color:LIGHT.faint,opacity:'0'});
  tick.textContent='✓ 651 frames · 30 fps · 1080×1920';

  return (t)=>{
    // 8 beats on a 6.5s line: open, push, panel, rows (2 per beat), call,
    // render bar, tick. Each boundary adds something readable; nothing holds.
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    const open=phase(t,at(0),step(0)*0.7);
    const w=lerp(2,300,E.inOutCubic(open));
    const push=phase(t,at(1),step(1)*0.8);
    const w2=lerp(w,1000,E.inOutCubic(push));

    slit.style.width=w2+'px'; slit.style.marginLeft=(-w2/2)+'px';
    slit.style.background = open>0.92? 'transparent': C.green;
    slit.style.boxShadow = open>0.92? 'none' : `0 0 48px ${C.green}`;

    const pIn=phase(t,at(2),step(2)*0.75);
    panel.style.opacity=String(pIn);
    panel.style.transform=`translate(-50%,-50%) scale(${lerp(0.96,1,E.outCubic(pIn))})`;

    // word recedes as the panel takes over, then keeps a slow scale drift
    const rec=phase(t,at(2),step(2)*1.2);
    const wu=clamp(t/Math.max(0.4,dur));
    word.style.opacity=String(1-rec*0.92);
    word.style.transform=`translate(-50%,-50%) scale(${(lerp(1,1.22,rec)*(1+0.05*wu)).toFixed(4)})`;

    rows.forEach(({r,a,b},i)=>{
      const p=phase(t,at(3+(i>>1))+(i%2)*0.20,0.30);
      r.style.opacity=String(p);
      r.style.transform=`translateX(${lerp(-18,0,E.outCubic(p))}px)`;
      a.style.color = p>0.99? '#F5F3EF' : '#B9B4AB';
      b.style.color = p>0.6? LIGHT.faint : 'transparent';
    });

    const cp=phase(t,at(5),0.34);
    call.style.opacity=String(cp);
    call.style.transform=`translateX(${lerp(-14,0,E.outCubic(cp))}px)`;
    const pu=Math.max(0,Math.sin((t-at(5))*8))*Math.exp(-Math.max(0,t-at(5))*2.0);
    call.style.textShadow=`0 0 ${26*pu}px ${C.green}`;

    const tlP=phase(t,at(5)+0.22,0.30);
    topLabel.style.opacity=String(tlP*0.9);
    topLabel.style.transform=`translateX(-50%) translateY(${lerp(10,0,E.outCubic(tlP))}px)`;

    // closing beats: the render bar fills AND the frame counter ticks up live
    const rb=phase(t,at(6),Math.max(0.30,step(6)*1.05));
    renderBar.style.opacity=String(clamp(rb*6));
    renderFill.style.width=(rb*100).toFixed(1)+'%';
    const nfr=Math.round(rb*651);
    tick.style.opacity=String(clamp(rb*3)*0.95);
    tick.textContent=`${String(nfr).padStart(3,'0')} frames · ${(rb*21.7).toFixed(1)}s · 1080×1920`;
  };
}

// ---------- S3 morph_frame — a code panel morphs into a phone shot ----------
export function morph_frame(node,dur){
  node.style.background=C.ink;

  const eye=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'392px',
    textAlign:'center',whiteSpace:'nowrap',opacity:'0',
    fontSize:'16px',fontWeight:Wt.medium,letterSpacing:'0.34em',
    textTransform:'uppercase',color:LIGHT.faint});
  eye.textContent='one command · 651 frames';

  const panel=mk('div','',node,{position:'absolute',left:'50%',top:'50%',
    width:'980px',height:'551px',marginLeft:'-490px',marginTop:'-275px',
    background:'#0A0A0A',border:'1px solid #2A2A2A',borderRadius:'2px',
    overflow:'hidden'});

  const codeTxt=mk('div','mono',panel,{position:'absolute',left:'38px',top:'36px',
    fontSize:'24px',lineHeight:'1.72',color:'#5F5F5F',whiteSpace:'pre'});
  codeTxt.textContent="import {render} from 'animation-skills'\n\nawait render({\n  scene: 'clay',\n  frames: 651\n})";

  const thumb=mk('div','',panel,{position:'absolute',inset:'0',opacity:'0',
    background:'radial-gradient(120% 90% at 30% 20%,#262626,#0A0A0A 72%)'});

  // inside the phone: a big number + a small label — scale contrast on the object itself
  const num=mk('div','',thumb,{position:'absolute',left:'44px',bottom:'86px',
    fontSize:'118px',fontWeight:Wt.black,letterSpacing:'-0.05em',
    lineHeight:1,color:C.paper,opacity:'0'});
  // odometer digits (designbookmark pattern): digits roll, never swap
  const setNum=odometer(num,3);
  const numLab=mk('div','mono',thumb,{position:'absolute',left:'47px',bottom:'52px',
    fontSize:'17px',fontWeight:Wt.book,letterSpacing:'0.30em',
    textTransform:'uppercase',color:C.green,opacity:'0'});
  numLab.textContent='frames rendered';

  const perf=mk('div','',node,{position:'absolute',left:'0',top:'50%',width:'56px',
    height:'0',marginTop:'0',background:C.ink,opacity:'0'});
  const holes=[...Array(9)].map(()=>mk('div','',perf,{position:'absolute',left:'16px',
    width:'24px',height:'24px',borderRadius:'4px',background:C.paper,opacity:'0'}));

  const tag=mk('div','',node,{position:'absolute',left:'50%',top:'calc(50% + 470px)',
    transform:'translateX(-50%)',fontSize:'24px',fontWeight:Wt.light,
    color:LIGHT.muted,opacity:'0',letterSpacing:'0.02em',whiteSpace:'nowrap'});
  tag.textContent='a code file becomes a video';

  return (t)=>{
    // beats: morph (b0-b1), code out (b1), thumb (b2), number (b2-b3),
    // perforation holes (b3), eyebrow + tag on the closing beat.
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    const m=phase(t,at(0),step(0)*1.7);
    const e=E.inOutCubic(m);
    const w=lerp(980,486,e), h=lerp(551,864,e);
    panel.style.width=w+'px'; panel.style.height=h+'px';
    panel.style.marginLeft=(-w/2)+'px'; panel.style.marginTop=(-h/2)+'px';
    panel.style.borderRadius=lerp(2,34,e)+'px';
    // the phone never sits still: a slow rock + micro scale across the scene
    const uu=clamp(t/Math.max(0.4,dur));
    panel.style.transform=`rotate(${lerp(-1.6,1.0,E.inOutCubic(uu)).toFixed(3)}deg) scale(${(1+0.012*Math.sin(Math.PI*uu)).toFixed(4)})`;

    const co=phase(t,at(1),0.30);
    codeTxt.style.opacity=String(1-co);
    codeTxt.style.transform=`translateY(${lerp(0,-16,co)}px)`;

    thumb.style.opacity=String(phase(t,at(2),0.34));
    const nu=phase(t,at(2)+0.18,0.34);
    // the number counts up for the rest of the scene: digits change every frame
    const cu=clamp((t-at(2)-0.18)/Math.max(0.45,dur-at(2)-0.18));
    setNum(651*E.outCubic(cu));
    num.style.opacity=String(nu);
    num.style.transform=`translateY(${lerp(26,0,E.outCubic(nu))}px)`;
    numLab.style.opacity=String(phase(t,at(3),0.26));

    const ph=phase(t,at(3),step(3)*0.9);
    perf.style.height=(lerp(0,860,ph))+'px';
    perf.style.marginTop=(-lerp(0,860,ph)/2)+'px';
    perf.style.left=(lerp(-60,-2,ph))+'px';
    perf.style.opacity=String(ph);
    holes.forEach((hl,i)=>{
      const p=phase(t,at(3)+i*0.06,0.22);
      hl.style.opacity=String(p);
      hl.style.transform=`scale(${E.outBack(clamp(p))})`;
      hl.style.top=(28+i*92)+'px';
    });

    thumb.style.transform=`scale(${lerp(1.06,1.0,phase(t,at(2),1.6))})`;

    eye.style.opacity=String(phase(t,at(nb-1),0.34)*0.95);
    const tg=phase(t,at(nb-1)+0.18,0.30);
    tag.style.opacity=String(tg);
    tag.style.transform=`translateX(-50%) translateY(${lerp(12,0,E.outCubic(tg))}px)`;
    scramble(tag,'a code file becomes a video',t,at(nb-1)+0.18,0.42);
  };
}

// ---------- S4 forcefield — chips attracted, then lock into a ring ----------
export function forcefield(node,dur){
  node.style.background=C.paper;

  // the display word sits in the middle of the ring — huge, and it lands LAST
  const hub=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
    transform:'translate(-50%,-50%)',textAlign:'center',
    fontSize:'86px',fontWeight:Wt.black,letterSpacing:'-0.045em',
    lineHeight:'0.90',color:C.ink,opacity:'0',whiteSpace:'nowrap'});
  hub.innerHTML='ONE<br>AGENT';

  const hubCap=mk('div','',node,{position:'absolute',left:'50%',top:'calc(46% + 96px)',
    transform:'translateX(-50%)',textAlign:'center',whiteSpace:'nowrap',
    fontSize:'21px',fontWeight:Wt.book,letterSpacing:'0.24em',
    textTransform:'uppercase',color:INK.muted,opacity:'0'});
  hubCap.textContent='six skills';

  const N=6;
  const labels=['manim','motion-canvas','threejs','wgpu','remotion','gsap'];
  const chips=labels.map((lb,i)=>{
    const c=mk('div','',node,{position:'absolute',left:'50%',top:'46%',
      width:'300px',height:'96px',marginLeft:'-150px',marginTop:'-48px',
      background:C.ink,borderRadius:'12px',display:'flex',alignItems:'center',
      justifyContent:'center',color:C.paper,
      fontSize:'26px',fontWeight:Wt.medium,letterSpacing:'-0.012em',
      willChange:'transform'});
    // label lives in its own span so word-roll never wipes sibling elements
    const lspan=mk('span','',c,{});
    lspan.textContent=lb;
    const edge=mk('div','',c,{position:'absolute',left:'14px',right:'14px',top:'0',
      height:'3px',background:C.green,borderRadius:'2px'});
    return {c,edge,lb,lspan};
  });

  // footer line: micro tier, wide tracked — deliberately the opposite of the display
  const foot=mk('div','',node,{position:'absolute',left:'0',right:'0',bottom:'300px',
    textAlign:'center',fontSize:'15px',fontWeight:Wt.book,
    letterSpacing:'0.38em',textTransform:'uppercase',color:INK.faint,opacity:'0'});
  foot.textContent='one repo · zero glue code';

  return (t)=>{
    // beats: chips sweep in (b0), lock (b1), hub (b2), footer + compression (last).
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);
    const sweep=phase(t,at(0),step(0)*0.9);
    const comp=spring(t,at(nb-1)+0.25,0.05,0.45);

    chips.forEach(({c,lb,lspan},i)=>{
      // word roll (designbookmark pattern): label cycles before it settles
      wordRoll(lspan,lb,labels,t,at(0)+i*0.03,0.09);
      const ang=-Math.PI/2 + i*(Math.PI*2/N);
      const R=286*(1-comp);
      const tx=W/2+Math.cos(ang)*R, ty=H*0.46+Math.sin(ang)*R;
      const sx=W/2+Math.cos(ang+2.3)*R*2.5, sy=H*0.46+Math.sin(ang+2.3)*R*2.5;
      const lag=Math.max(0,sweep-i*0.028);
      const p=E.outCubic(clamp(lag));
      const lockP=E.outBack(clamp(phase(t,at(1)+i*0.02,0.24)));
      const mix=Math.min(1,p*0.72+lockP*0.28);
      const x=lerp(sx,tx,mix), y=lerp(sy,ty,mix);
      c.style.transform=`translate(${x-W/2}px,${y-H*0.46}px) `+
        `rotate(${(1-lockP)*i*4}deg) scale(${lerp(1.14,1,lockP)})`;
      c.style.opacity=String(clamp(0.18+p*2.6));
    });

    // the hub arrives after the ring is complete — big type, late
    const hIn=phase(t,at(2),0.36);
    hub.style.opacity=String(hIn);
    hub.style.transform=`translate(-50%,-50%) scale(${lerp(0.90,1,E.outBack(clamp(hIn)))})`;
    hubCap.style.opacity=String(phase(t,at(2)+0.22,0.30)*0.95);
    scramble(hubCap,'six skills',t,at(2)+0.22,0.40);

    const fIn=phase(t,at(nb-1),0.34);
    foot.style.opacity=String(fIn*0.9);
    foot.style.letterSpacing=lerp(0.52,0.38,fIn)+'em';
  };
}
