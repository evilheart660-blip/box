// scenes_t1c.js — Trend 1, scenes 7-10.
// drawon = terminal draws itself · parallax = real screenshot depth stack
// carve = letters become windows onto the repo · cta = kinetic collapse
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';
import {beatPlan,slots,phase,lastBeat} from './beats.js';
import {T,Wt,INK,LINE,LIGHT} from './type.js';

// ---------- S7 drawon — a terminal draws itself, then fills a real progress bar ----------
export function drawon(node,dur){
  node.style.background=C.paper;

  // section header: DROP CAP scale + tiny eyebrow. Two tiers, far apart.
  const eye=mk('div','',node,{position:'absolute',left:'90px',top:'318px',
    fontSize:'15px',fontWeight:Wt.medium,letterSpacing:'0.36em',
    textTransform:'uppercase',color:INK.faint,opacity:'0'});
  eye.textContent='step 01';

  const hd=mk('div','',node,{position:'absolute',left:'86px',top:'352px',
    fontSize:'88px',fontWeight:Wt.black,letterSpacing:'-0.046em',
    lineHeight:'0.94',color:C.ink,opacity:'0'});
  hd.textContent='Install once.';

  const win=mk('div','',node,{position:'absolute',left:'90px',top:'560px',
    width:'900px',height:'620px',background:'#0D0D0D',borderRadius:'16px',
    overflow:'hidden',border:`3px solid ${C.ink}`});

  const bar=mk('div','',win,{position:'absolute',left:'0',top:'0',right:'0',
    height:'58px',borderBottom:'1px solid #262626',display:'flex',
    alignItems:'center',paddingLeft:'24px',gap:'11px'});
  const dots=[0,1,2].map(i=>mk('div','',bar,{width:'14px',height:'14px',
    borderRadius:'50%',background:i===0?'#3E3E3E':'#2A2A2A',transform:'scale(0)'}));

  const label=mk('div','mono',bar,{marginLeft:'14px',fontSize:'15px',
    fontWeight:Wt.book,letterSpacing:'0.22em',textTransform:'uppercase',
    color:'#6A6A6A'});
  label.textContent='zsh — agent';

  const body=mk('div','mono',win,{position:'absolute',left:'38px',top:'100px',
    right:'38px',fontSize:'27px',lineHeight:'1.86',color:'#D6D6D6',
    whiteSpace:'pre-wrap'});
  const cmdLine=mk('div','',body,{color:C.green,fontWeight:Wt.medium});
  const out=mk('div','',body,{color:'#7E7E7E',marginTop:'16px',
    whiteSpace:'pre',fontWeight:Wt.light});
  const cursor=mk('span','',body,{display:'inline-block',width:'14px',
    height:'28px',background:C.green,verticalAlign:'-4px',marginLeft:'5px'});

  const pbar=mk('div','',win,{position:'absolute',left:'38px',bottom:'44px',
    right:'38px',height:'26px',borderRadius:'13px',background:'#1B1B1B',
    overflow:'hidden'});
  const pfill=mk('div','',pbar,{position:'absolute',left:'0',top:'0',
    bottom:'0',width:'0%',background:C.green,borderRadius:'13px'});

  // the count-up number INSIDE the bar — display scale inside a small object
  const pnum=mk('div','mono',win,{position:'absolute',right:'44px',bottom:'96px',
    fontSize:'62px',fontWeight:Wt.black,letterSpacing:'-0.03em',
    color:C.ink,opacity:'0'});
  pnum.textContent='0';

  const pcap=mk('div','mono',win,{position:'absolute',right:'46px',bottom:'78px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.26em',
    textTransform:'uppercase',color:'#6A6A6A',opacity:'0'});
  pcap.textContent='frames';

  const CMD='$ npx skills add animation-skills';

  return (t)=>{
    // beats: window draws (b0), dots + typing (b1), log lines (b2), progress (last).
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    const draw=E.outCubic(phase(t,at(0),step(0)*0.9));
    win.style.clipPath=`inset(0 0 ${(1-draw)*100}% 0)`;
    dots.forEach((d,i)=>{
      d.style.transform=`scale(${E.outBack(clamp(phase(t,at(1)+i*0.06,0.24)))})`;
    });

    eye.style.opacity=String(phase(t,at(0),0.30)*0.9);
    hd.style.opacity=String(phase(t,at(0)+0.08,0.34));
    hd.style.transform=`translateY(${lerp(22,0,E.outCubic(phase(t,at(0)+0.08,0.40)))}px)`;

    // typing spans b1 -> b2 so the line is being written the whole time
    const typeStart=at(1)+0.10, typeEnd=at(2)+step(2)*0.75;
    const typedN=Math.floor(clamp((t-typeStart)/Math.max(0.2,typeEnd-typeStart))*CMD.length);
    cmdLine.textContent=CMD.slice(0,typedN);
    cursor.style.opacity=String(Math.floor(t*3)%2?0.15:1);
    cursor.style.display = t<typeEnd? 'inline-block':'none';

    const ev=['→ resolved 6 skills','→ shared/ffmpeg backend','→ 651 frames @ 30fps'];
    out.textContent=ev.filter((e,i)=>t>at(2)+i*0.22).join('\n');

    const pp=E.outCubic(phase(t,at(nb-1),step(nb-1)*0.92));
    pfill.style.width=(pp*100)+'%';
    pnum.textContent=String(Math.round(pp*651));
    pnum.style.opacity=String(phase(t,at(nb-1),0.20));
    pnum.style.color= pp>0.5? C.ink : '#6A6A6A';
    pcap.style.opacity=String(phase(t,at(nb-1)+0.18,0.24)*0.9);
  };
}

// ---------- S8 parallax — real screenshot in three depth planes ----------
export function parallax(node,dur){
  node.style.background=C.ink;

  const far=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
    width:'940px',transform:'translate(-50%,-50%) scale(0.94)',
    filter:'blur(5px) brightness(0.5)',opacity:'0.5',willChange:'transform'});
  far.src='assets/t1_tree.png';

  const midl=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
    width:'1000px',transform:'translate(-50%,-50%)',
    willChange:'transform'});
  midl.src='assets/t1_tree.png';

  // foreground: dark plate + eyebrow that slides, occluding the shot
  const near=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'0',
    height:'300px',background:`linear-gradient(180deg,${C.ink} 46%,transparent)`});
  const nearEye=mk('div','',near,{position:'absolute',left:'84px',top:'158px',
    fontSize:'17px',fontWeight:Wt.medium,letterSpacing:'0.38em',
    textTransform:'uppercase',color:C.green,whiteSpace:'nowrap'});
  nearEye.textContent='real run · real repo';

  // bottom: display headline in two weights — the hierarchy moment of this scene
  const bot=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'1508px',
    height:'360px',background:`linear-gradient(0deg,${C.ink} 52%,transparent)`});
  const h1=mk('div','',bot,{position:'absolute',left:'84px',top:'96px',
    fontSize:'96px',fontWeight:Wt.black,letterSpacing:'-0.046em',
    lineHeight:'0.90',color:C.paper,opacity:'0',whiteSpace:'nowrap'});
  h1.textContent='PROOF,';
  const h2=mk('div','',bot,{position:'absolute',left:'84px',top:'184px',
    fontSize:'96px',fontWeight:Wt.light,letterSpacing:'-0.028em',
    lineHeight:'0.90',color:C.green,opacity:'0',whiteSpace:'nowrap'});
  h2.textContent='not promises.';
  const bcap=mk('div','',bot,{position:'absolute',left:'88px',top:'268px',
    fontSize:'23px',fontWeight:Wt.book,letterSpacing:'0.01em',
    color:LIGHT.muted,opacity:'0'});
  bcap.textContent='651 frames · every one a real render';

  return (t)=>{
    // beats: pan (b0-b4), near plate retracts (b2), h1 (b3), h2 (b4),
    // caption (last). The pan is continuous underneath, so no beat is still.
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    const pan=E.outExpo(clamp(t/Math.max(0.6,at(4))));
    far.style.transform=`translate(calc(-50% + ${lerp(52,-52,pan)*0.22}px),calc(-50% + 6px)) scale(${lerp(0.98,0.94,pan)})`;
    midl.style.transform=`translate(calc(-50% + ${lerp(30,-30,pan)*0.55}px),-50%) scale(${lerp(1.08,1.00,E.outCubic(pan))})`;

    // the foreground plate retracts — a reveal, not a fade
    const ret=phase(t,at(2),step(2)*1.1);
    near.style.transform=`translateY(${lerp(0,-190,E.outCubic(ret))}px)`;
    nearEye.style.transform=`translateY(${lerp(0,-24,E.outCubic(ret))}px)`;
    nearEye.style.opacity=String(1-phase(t,at(2)+0.20,0.40));

    const h1p=phase(t,at(3),0.34);
    h1.style.opacity=String(h1p);
    h1.style.transform=`translateY(${lerp(42,0,E.outBack(clamp(h1p)))}px)`;
    const h2p=phase(t,at(4),0.34);
    h2.style.opacity=String(h2p);
    h2.style.transform=`translateY(${lerp(38,0,E.outCubic(h2p))}px)`;
    bcap.style.opacity=String(phase(t,at(nb-1),0.30)*0.9);

    midl.style.scale=String(lerp(1.05,1.0,clamp(t/Math.max(0.6,at(nb-1)))));
  };
}

// ---------- S9 carve — the letters become windows onto the repo ----------
export function carve(node,dur){
  node.style.background=C.ink;

  const bg=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
    width:'1000px',transform:'translate(-50%,-50%)',opacity:'0.95'});
  bg.src='assets/t1_repo.png';

  // solid ink slab with glyph-shaped holes punched via destination-out
  const slab=mk('div','',node,{position:'absolute',inset:'0',background:C.ink,
    isolation:'isolate'});
  const wrap=mk('div','',slab,{position:'absolute',left:'50%',top:'47%',
    transform:'translate(-50%,-50%)',fontSize:'330px',fontWeight:Wt.black,
    color:'#000',letterSpacing:'-0.06em',lineHeight:0.86,
    mixBlendMode:'destination-out',whiteSpace:'nowrap',textAlign:'center'});
  wrap.innerHTML='AGENT';

  // eyebrow above, micro tier
  const eye=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'300px',
    textAlign:'center',fontSize:'16px',fontWeight:Wt.medium,
    letterSpacing:'0.40em',textTransform:'uppercase',color:C.green,opacity:'0'});
  eye.textContent='read the source';

  // closing line: display weight + light weight on the same baseline row
  const lineA=mk('div','',node,{position:'absolute',left:'0',top:'1560px',
    width:'100%',textAlign:'center',fontSize:'62px',fontWeight:Wt.black,
    letterSpacing:'-0.040em',lineHeight:'1',color:C.paper,opacity:'0'});
  lineA.textContent='No wrapper.';
  const lineB=mk('div','',node,{position:'absolute',left:'0',top:'1632px',
    width:'100%',textAlign:'center',fontSize:'62px',fontWeight:Wt.light,
    letterSpacing:'-0.020em',lineHeight:'1',color:C.green,opacity:'0'});
  lineB.textContent='The real repo.';

  const under=mk('div','',node,{position:'absolute',left:'50%',top:'1738px',
    height:'4px',background:C.green,width:'0px'});

  // a green scan line that crosses the whole scene once — motion that never stops
  const sweep=mk('div','',node,{position:'absolute',left:'0',top:'0',width:'5px',
    height:'100%',background:`linear-gradient(180deg,transparent 8%,${C.green} 50%,transparent 92%)`,
    opacity:'0.55',mixBlendMode:'screen',willChange:'transform'});

  return (t)=>{
    // beats: windows wipe open (b0-b1), eye (b1), lineA (b2), lineB + rule (last).
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    // windows wipe open glyph by glyph, across the first two beats
    const p=E.outCubic(phase(t,at(0),step(0)+step(1)*0.8));
    wrap.style.clipPath=`inset(0 ${(1-p)*100}% 0 0)`;

    // camera: sawtooth pan inside every beat (direction alternates per beat and
    // cuts at the boundary). The frame never sits still for a whole beat.
    let bk=0; for(let k=0;k<nb;k++) if(t>=at(k)) bk=k;
    const bp=clamp((t-at(bk))/Math.max(0.12,step(bk)));
    const dir=bk%2? -1: 1;
    const panX=dir*lerp(-64,64,E.inOutCubic(bp));
    const panY=(bk%3-1)*lerp(-14,14,bp);
    const drift=clamp(t/Math.max(0.4,dur));
    bg.style.transform=`translate(calc(-50% + ${panX}px),calc(-50% + ${panY}px)) scale(${lerp(1.16,1.03,drift)})`;
    bg.style.filter=`contrast(${lerp(1.15,1.0,drift)}) saturate(0.9)`;
    sweep.style.transform=`translateX(${lerp(-30,W+30,clamp(t/Math.max(0.4,dur)))}px)`;

    eye.style.opacity=String(phase(t,at(1),0.34));
    eye.style.letterSpacing=lerp(0.52,0.40,phase(t,at(1),0.44))+'em';

    const a=phase(t,at(2),0.34);
    lineA.style.opacity=String(a);
    const ud=clamp(t/Math.max(0.4,dur));
    lineA.style.transform=`translateY(${lerp(26,0,E.outCubic(a))-6*ud}px)`;
    const b=phase(t,at(nb-1),0.34);
    lineB.style.opacity=String(b);
    lineB.style.transform=`translateY(${lerp(24,0,E.outCubic(b))+6*ud}px)`;
    // the carved word keeps re-spacing: glyph edges move every frame
    wrap.style.letterSpacing=lerp(-0.060,-0.018,E.inOutCubic(ud))+'em';

    const u=E.outExpo(phase(t,at(nb-1)+0.18,0.46));
    under.style.width=(lerp(0,520,u))+'px';
    under.style.marginLeft=(-lerp(0,520,u)/2)+'px';
  };
}

// ---------- S10 cta — kinetic collapse into the call to action ----------
export function cta(node,dur){
  node.style.background=C.paper;

  // the six skill names are the pre-collapse material: small, ghosted, mono
  const words=['manim','motion-canvas','threejs','wgpu-shaders','remotion','gsap-motion'];
  const items=words.map((w,i)=>{
    const d=mk('div','mono',node,{position:'absolute',left:'96px',
      top:(330+i*132)+'px',fontSize:'38px',fontWeight:Wt.light,
      color:INK.ghost,opacity:'0.9',willChange:'transform',whiteSpace:'nowrap',
      letterSpacing:'0.01em'});
    d.textContent=w;
    return {d,i};
  });

  // display: two words, two weights — the hierarchy closer
  const big=mk('div','',node,{position:'absolute',left:'50%',top:'47%',
    transform:'translate(-50%,-50%)',textAlign:'center',
    lineHeight:'0.88',opacity:'0',whiteSpace:'nowrap'});
  const b1=mk('div','',big,{fontSize:'132px',fontWeight:Wt.black,
    letterSpacing:'-0.050em',color:C.ink});
  b1.textContent='ONE';
  const b2=mk('div','',big,{fontSize:'132px',fontWeight:Wt.light,
    letterSpacing:'-0.026em',color:C.ink,marginTop:'-4px'});
  b2.textContent='COMMAND';

  // the command line: mono, 26px — a third voice
  const sub=mk('div','mono',node,{position:'absolute',left:'0',right:'0',
    top:'63%',textAlign:'center',fontSize:'26px',fontWeight:Wt.book,
    color:INK.muted,letterSpacing:'0.02em',whiteSpace:'nowrap'});

  // CTA word: display size, green, the only saturated thing left on screen
  const word=mk('div','',node,{position:'absolute',left:'50%',top:'calc(63% + 150px)',
    transform:'translateX(-50%)',fontSize:'58px',fontWeight:Wt.black,
    color:C.ink,letterSpacing:'0.10em',whiteSpace:'nowrap',opacity:'0'});
  word.textContent='COMMENT "HERMES"';

  const e1=mk('div','',node,{position:'absolute',left:'0',right:'0',
    top:'calc(63% + 96px)',textAlign:'center',fontSize:'16px',
    fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,opacity:'0'});
  e1.textContent='save this';

  const rule=mk('div','',node,{position:'absolute',left:'50%',
    top:'calc(63% + 232px)',height:'5px',background:C.green,width:'0px'});

  return (t)=>{
    // beats: names sucked in (b0-b1), big hit (b1), command typed (b2),
    // save line (b3), CTA word + rule (last).
    const S=slots(dur), nb=S.length; const at=k=>S[Math.min(k,nb-1)];
    const step=k=>at(k+1)-at(k);

    // each name is pulled into the headline point and collapses
    items.forEach(({d,i})=>{
      const suck=phase(t,at(0)+i*0.12,step(0)*2.2);
      const e=E.inCubic(clamp(suck));
      d.style.transform=`translate(${lerp(0, W*0.5-96, e)}px,`+
        `${lerp(0, H*0.47-(330+i*132), e)}px) `+
        `scale(${lerp(1,0.16,e)}) rotate(${lerp(0,-8,e)}deg)`;
      d.style.opacity=String((1-e)*0.75);
    });

    const hit=phase(t,at(1),0.34);
    big.style.opacity=String(hit);
    const settle=E.outCubic(clamp(t/Math.max(0.6,dur)));
    big.style.transform=`translate(-50%,-50%) scale(${lerp(0.90,1.02,settle)})`;
    b1.style.letterSpacing=lerp(-0.020,-0.050,settle)+'em';
    b2.style.letterSpacing=lerp(-0.010,-0.026,settle)+'em';

    sub.textContent=typed('npx skills add animation-skills',t,at(2),18);
    sub.style.opacity=String(phase(t,at(2),0.22)*0.95);

    const e1p=phase(t,at(3),0.28);
    e1.style.opacity=String(e1p*0.9);
    e1.style.transform=`translateY(${lerp(14,0,E.outCubic(e1p))}px)`;
    const wp=phase(t,at(nb-1),0.34);
    word.style.opacity=String(wp);
    word.style.transform=`translateX(-50%) translateY(${lerp(20,0,E.outCubic(wp))}px)`;

    const ruleStart=at(nb-1)+0.10;
    const u=E.outExpo(phase(t,ruleStart,Math.max(0.25,dur-ruleStart)));
    rule.style.width=(lerp(0,460,u))+'px';
    rule.style.marginLeft=(-lerp(0,460,u)/2)+'px';
  };
}
