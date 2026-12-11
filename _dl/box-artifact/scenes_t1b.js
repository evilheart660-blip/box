// scenes_t1b.js — Trend 1, scenes 5-6.
// S5 presents a real proof screenshot as microscopic-to-macro; S6 is a shear lattice.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';
import {T,Wt,INK,LINE,LIGHT} from './type.js';

// ---------- S5 scale_in — real screenshot, microscopic -> macro ----------
export function scale_in(node,dur){
  node.style.background=C.ink;

  // the real repo screenshot is the subject. It starts at 26x zoom (a patch of
  // pixels) and dollies out to a readable page. Never a flat block.
  const shot=mk('img','',node,{position:'absolute',left:'50%',top:'50%',
    width:'960px',transform:'translate(-50%,-50%) scale(26)',
    transformOrigin:'62% 30%',willChange:'transform'});
  shot.src='assets/t1_repo.png';

  // vignette so the edges of the screenshot melt into ink instead of ending hard
  const veil=mk('div','',node,{position:'absolute',inset:'0',
    background:`radial-gradient(ellipse 64% 58% at 50% 46%,transparent 22%,${C.ink} 78%)`});

  // eyebrow top-left, micro tier
  const eye=mk('div','',node,{position:'absolute',left:'90px',top:'300px',
    fontSize:'16px',fontWeight:Wt.medium,letterSpacing:'0.34em',
    textTransform:'uppercase',color:C.green,opacity:'0'});
  eye.textContent='real repository';

  // display word bottom — arrives after the zoom settles, so the eye reads image first
  const big=mk('div','',node,{position:'absolute',left:'84px',top:'1352px',
    fontSize:'112px',fontWeight:Wt.black,letterSpacing:'-0.048em',
    lineHeight:'0.92',color:C.paper,opacity:'0',whiteSpace:'nowrap'});
  big.textContent='SKILLS,';

  const big2=mk('div','',node,{position:'absolute',left:'84px',top:'1452px',
    fontSize:'112px',fontWeight:Wt.light,letterSpacing:'-0.030em',
    lineHeight:'0.92',color:C.green,opacity:'0',whiteSpace:'nowrap'});
  big2.textContent='not slides.';

  // caption beside the word — 26px light, the quiet third tier
  const cap=mk('div','',node,{position:'absolute',left:'88px',top:'1604px',
    width:'700px',fontSize:'25px',fontWeight:Wt.book,lineHeight:'1.5',
    color:LIGHT.muted,opacity:'0'});
  cap.textContent='The agent does the whole job — inspect, act, verify.';

  // measuring HUD marks: tiny mono numbers at the screenshot corners
  const hudL=mk('div','mono',node,{position:'absolute',left:'90px',top:'470px',
    fontSize:'13px',fontWeight:Wt.book,letterSpacing:'0.24em',
    color:'rgba(245,243,239,0.34)',opacity:'0'});
  hudL.textContent='github.com';
  const hudR=mk('div','mono',node,{position:'absolute',right:'90px',top:'470px',
    fontSize:'13px',fontWeight:Wt.book,letterSpacing:'0.24em',
    color:'rgba(245,243,239,0.34)',opacity:'0',textAlign:'right'});
  hudR.textContent='OFL-1.1';

  return (t)=>{
    const dolly=E.inOutCubic(seg(t,0.02,2.05));
    shot.style.transform=`translate(-50%,-50%) scale(${lerp(26,1.0,dolly)})`;
    shot.style.opacity=String(lerp(1,0.92,dolly));
    veil.style.opacity=String(lerp(0.45,1,dolly)*0.9);

    const eIn=seg(t,1.90,2.28);
    eye.style.opacity=String(eIn);
    eye.style.transform=`translateY(${lerp(12,0,E.outCubic(eIn))}px)`;

    hudL.style.opacity=String(seg(t,2.05,2.4)*0.8);
    hudR.style.opacity=String(seg(t,2.15,2.5)*0.8);

    // display word lands hard, then the light line follows — weight contrast in motion
    const b1=seg(t,2.32,2.72);
    big.style.opacity=String(b1);
    big.style.transform=`translateY(${lerp(40,0,E.outBack(clamp(b1)))}px)`;

    const b2=seg(t,2.60,3.05);
    big2.style.opacity=String(b2);
    big2.style.transform=`translateY(${lerp(34,0,E.outCubic(b2))}px)`;

    cap.style.opacity=String(seg(t,2.95,3.35)*0.92);

    // keep pushing so the frame never freezes
    shot.style.filter='saturate(0.92)';
  };
}

// ---------- S6 lattice — SHEAR: seven bands of real type tear and reassemble ----------
export function lattice(node,dur){
  node.style.background=C.paper;

  // varying sizes across bands = the hierarchy is inside the structure itself
  const BANDS=[
    {txt:'MOTION',   size:104, wt:Wt.black,  col:INK.full, off:0},
    {txt:'CANVAS',   size:104, wt:Wt.light,  col:INK.body, off:190},
    {txt:'THREEJS',  size:52,  wt:Wt.medium, col:INK.muted, off:340},
    {txt:'651 frames', size:26, wt:Wt.book,  col:INK.faint, off:60},
    {txt:'REMOTION', size:104, wt:Wt.black,  col:INK.full, off:240},
    {txt:'GSAP',     size:52,  wt:Wt.light,  col:INK.muted, off:520},
    {txt:'SKILLS',   size:104, wt:Wt.black,  col:INK.full, off:120},
  ];
  const N=BANDS.length;
  const strips=BANDS.map((b,i)=>{
    const s=mk('div','',node,{position:'absolute',left:'0',width:W+'px',
      height:(H/N)+'px',top:(i*(H/N))+'px',overflow:'hidden',
      background: i%2===0? C.paper : '#EFECE5',
      borderTop:'1px solid rgba(17,17,17,0.055)',willChange:'transform'});
    const tx=mk('div','',s,{position:'absolute',left:'0',top:'50%',
      transform:`translateY(-50%) translateX(${-b.off}px)`,
      fontSize:b.size+'px',fontWeight:b.wt,color:b.col,
      letterSpacing:b.size>80?'-0.048em':'-0.010em',whiteSpace:'nowrap',
      lineHeight:'1'});
    tx.textContent=b.txt;
    return {s,tx,off:b.off};
  });

  // a green hairline rule that sweeps — the only bright element
  const rule=mk('div','',node,{position:'absolute',left:'0',width:'0px',
    top:'30%',height:'4px',background:C.green});

  // caption bottom-right, tiny, explains the thing without shouting
  const cap=mk('div','',node,{position:'absolute',right:'84px',bottom:'190px',
    textAlign:'right',fontSize:'19px',fontWeight:Wt.book,letterSpacing:'0.20em',
    textTransform:'uppercase',color:INK.faint,opacity:'0'});
  cap.textContent='one render · six skills';

  return (t)=>{
    const shear=E.outExpo(seg(t,0.04,0.52));
    const back=E.outBack(clamp(seg(t,0.60,1.00)));

    strips.forEach(({s,tx,off},i)=>{
      const dir=i%2===0?1:-1;
      const x=lerp(0, dir*W*0.58, shear) * (1-back);
      s.style.transform=`translateX(${x}px)`;
      tx.style.transform=`translateY(-50%) translateX(${-off*(1-back)}px)`;
      s.style.opacity=String(1-Math.abs(x)/W*0.5);
    });

    rule.style.width=(lerp(0,W,E.outExpo(seg(t,0.52,0.92)))+'px');
    rule.style.opacity=String(seg(t,0.52,0.66)*(1-seg(t,1.1,1.5)));
    cap.style.opacity=String(seg(t,1.25,1.65)*0.85);

    // after reassembly a slow vertical drift keeps it alive
    if(t>1.0){
      const d=seg(t,1.0,2.6);
      strips.forEach(({s},i)=>{
        s.style.transform+=` translateY(${lerp(0,(i%2?1:-1)*10,d)}px)`;
      });
    }
  };
}
