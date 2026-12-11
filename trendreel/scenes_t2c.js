// scenes_t2c.js — Trend 2, scenes 9-11: tension, gravity_cta, cta.
//
// Type contract (same as the rest of the reel):
//   DISPLAY 132-168 / 900 · MID 42-96 / 300-500 · EYEBROW 14-18 · CAPTION 28-34
// Motion: shear/tear of a typographic band, gravity with restitution, a mask
// wipe into the close. Every enter starts at negative local t so frame 0 lives.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';
import {T,Wt,INK,LINE,LIGHT} from './type.js';
import {MAT,clayBall,clayPlate,shot,glyphRow} from './scenes_t2.js';
import {eyeBlock,microTag,capLine} from './scenes_t2b.js';

// ---------- S9 tension — a typographic band is stretched between two posts, then tears ----------
export function tension(node,dur){
  node.style.background=C.ink;

  const eye=eyeBlock(node,'Tension · 0 → 100%',296,LIGHT.muted);
  const tag=microTag(node,'t2 / 09',LIGHT.faint);

  // the band is TYPE, not a rope: a strip of the display word stretched across
  // the frame, clamped to two clay posts. The strip tears at the snap.
  const postL=clayPlate(node,54,470,{left:'128px',top:'560px',borderRadius:'24px',
    background:`linear-gradient(90deg, ${MAT.lit}, ${MAT.mid})`});
  const postR=clayPlate(node,54,470,{left:(W-182)+'px',top:'560px',borderRadius:'24px',
    background:`linear-gradient(90deg, ${MAT.lit}, ${MAT.mid})`});

  const SPAN=W-2*182;
  const BAND=[
    {txt:'SURFACE', size:104, wt:Wt.black, dy:0},
    {txt:'TENSION', size:104, wt:Wt.light, dy:88},
    {txt:'×10', size:42, wt:Wt.medium, dy:196},
  ];
  const strips=BAND.map((b,i)=>{
    const wrap=mk('div','',node,{position:'absolute',left:'182px',top:(646+b.dy)+'px',
      width:SPAN+'px',height:'96px',overflow:'hidden',willChange:'transform'});
    const tx=mk('div','',wrap,{position:'absolute',left:'0',top:'0',
      fontSize:b.size+'px',fontWeight:b.wt,color:i===1?INK.ghost:LIGHT.full,
      letterSpacing:b.size>60?'-0.045em':'-0.010em',lineHeight:'1',
      whiteSpace:'nowrap',willChange:'transform'});
    tx.textContent=b.txt+b.txt;
    return {wrap,tx};
  });

  // the three tear edges: green hairlines that appear only at the break
  const tear=mk('div','',node,{position:'absolute',left:'50%',top:'660px',
    width:'2px',height:'220px',marginLeft:'-1px',background:C.green,opacity:'0',
    boxShadow:`0 0 40px ${C.green}`});

  const disp=glyphRow(node,'SNAP',{size:168,weight:Wt.black,color:LIGHT.full,
    left:'76px',top:'1150px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1300px',
    fontSize:'88px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:C.green,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='is the point.';
  const cap=capLine(node,'A stretched surface stores the shape of its own release.',1396,720,LIGHT.muted);
  const read=mk('div','',node,{position:'absolute',right:'84px',top:'1548px',
    textAlign:'right',fontSize:'20px',fontWeight:Wt.book,letterSpacing:'0.10em',
    color:LIGHT.body,whiteSpace:'pre',opacity:'0'});

  const SNAP=0.86;
  return (t)=>{
    // band stretches: tracking opens and the strips thin under load
    const load=seg(t,-0.34,SNAP);
    const after=seg(t,SNAP,SNAP+0.06);
    strips.forEach(({wrap,tx},i)=>{
      // shear: the strip leans, the type inside counter-shifts — a tear, not a slide
      const lean=lerp(-1.2,1.2,load)*(i===1?-1:1);
      wrap.style.transform=`skewY(${(lean*(1-after)).toFixed(2)}deg)`;
      tx.style.transform=`translateX(${lerp(-40,-150,E.inQuad(load)).toFixed(1)}px)`+
        ` scaleX(${(1+load*0.14).toFixed(3)})`;
      // the snap: strip retracts into the left post, snapping back
      const ret=E.outCubic(after);
      wrap.style.transform=`skewY(${(lean*(1-ret)).toFixed(2)}deg) `+
        `translateX(${(-SPAN*0.52*ret).toFixed(1)}px) scaleY(${(1-ret*0.86).toFixed(3)})`;
      wrap.style.opacity=String(1-ret*0.9);
    });

    tear.style.opacity=String(after>0?(1-after)*0.95:0);
    tear.style.transform=`scaleY(${(1-after*0.4).toFixed(3)})`;

    // posts kick outward on release
    const kick=spring(t,SNAP,0.09,0.55);
    postL.style.transform=`translateX(${(-kick*120).toFixed(1)}px) rotate(${(-kick*4).toFixed(2)}deg)`;
    postR.style.transform=`translateX(${(kick*120).toFixed(1)}px) rotate(${(kick*4).toFixed(2)}deg)`;

    disp.forEach((g,i)=>{
      const t0=SNAP-0.10+i*0.058, hit=t0+0.20;
      const f=seg(t,t0,hit);
      const sq=spring(t,hit,0.24,0.6);
      g.style.transform=`translateY(${(-90*(1-E.outCubic(f))).toFixed(1)}px)`+
        ` scale(${(1+sq*0.34).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,SNAP+0.10,SNAP+0.58))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,SNAP+0.30,SNAP+0.82))*100).toFixed(2)}% 0)`;

    read.style.opacity=String(seg(t,-0.20,0.12));
    read.textContent= t<SNAP
      ? 'LOAD  '+String(Math.round(load*100)).padStart(3,' ')+' %'
      : 'RELEASE';

    const ee=seg(t,-0.28,0.10);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-clamp(ee))*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,-0.18,0.38))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,-0.24,0.06));
  };
}

// ---------- S10 gravity_cta — clay mass falls and stacks into a frame around the repo ----------
export function gravity_cta(node,dur){
  node.style.background=C.paper;

  const eye=eyeBlock(node,'Mass · 4 units',296,INK.muted);
  const tag=microTag(node,'t2 / 10');

  // the stack builds a window; the real page sits behind it and is revealed
  const page=shot(node,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'694px',
    width:'840px',transform:'translate(-50%,-50%) scale(1.04)',opacity:'0',
    willChange:'transform'});

  const frameW=760, frameH=470, frameT=460, frameL=160;
  const blocks=[
    {x:frameL,           y:frameT, w:frameW, h:64,  t0:-0.60},
    {x:frameL,           y:frameT+frameH-64, w:frameW, h:64, t0:-0.44},
    {x:frameL,           y:frameT, w:64, h:frameH,  t0:-0.28},
    {x:frameL+frameW-64, y:frameT, w:64, h:frameH,  t0:-0.12},
  ];
  const clayBlocks=blocks.map(b=>{
    const el=clayPlate(node,b.w,b.h,{left:b.x+'px',top:'0px',borderRadius:'18px',
      willChange:'transform'});
    return {el,b};
  });

  // corner dots: green, tiny, the only saturated marks before the type lands
  const dots=[[frameL,frameT],[frameL+frameW-64,frameT],
              [frameL,frameT+frameH-64],[frameL+frameW-64,frameT+frameH-64]]
    .map(([x,y])=>{
      const d=mk('div','',node,{position:'absolute',left:(x+26)+'px',top:(y+26)+'px',
        width:'12px',height:'12px',borderRadius:'50%',background:C.green,opacity:'0'});
      return {d,x,y};
    });

  const disp=glyphRow(node,'BUILT',{size:150,weight:Wt.black,color:INK.full,
    left:'76px',top:'1088px'});
  const mid=mk('div','',node,{position:'absolute',left:'84px',top:'1240px',
    fontSize:'72px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.02',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  mid.textContent='from weight.';
  const cap=capLine(node,'mrdoob/three.js — 3D for the web, free, since 2010.',1346,720);
  const cta=mk('div','',node,{position:'absolute',left:'84px',top:'1470px',
    fontSize:'34px',fontWeight:Wt.bold,letterSpacing:'-0.012em',lineHeight:'1.3',
    color:INK.full,whiteSpace:'nowrap',opacity:'0'});
  cta.textContent='FOLLOW FOR THE BUILD';

  return (t)=>{
    page.style.opacity=String(seg(t,0.66,1.16));
    page.style.transform=`translate(-50%,-50%) scale(${lerp(1.10,1.0,seg(t,-0.2,2.2)).toFixed(3)})`;

    clayBlocks.forEach(({el,b},i)=>{
      const fall=seg(t,b.t0,b.t0+0.44);
      const hit=b.t0+0.44;
      const y=lerp(-420,0,E.inQuad(fall));
      const sq=spring(t,hit,0.26,0.60);
      el.style.transform=`translateY(${y.toFixed(1)}px)`+
        ` scale(${(1+sq*0.10).toFixed(3)},${(1-sq*0.55).toFixed(3)})`;
      el.style.transformOrigin='50% 100%';
      el.style.opacity=String(clamp(fall*3.4));
    });

    dots.forEach(({d,x,y},i)=>{
      const p=seg(t,0.42+i*0.05,0.60+i*0.05);
      d.style.opacity=String(p);
      d.style.transform=`translate(${x.toFixed(0)}px,${y.toFixed(0)}px) scale(${E.outBack(clamp(p)).toFixed(2)})`;
      d.style.left='0px'; d.style.top='0px';
    });

    disp.forEach((g,i)=>{
      const t0=0.56+i*0.058, hit=t0+0.24;
      const f=seg(t,t0,hit);
      const s=spring(t,hit,0.19,0.55);
      g.style.transform=`translateY(${(-52*(1-E.outCubic(f))).toFixed(1)}px) scaleY(${(1-s).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    mid.style.clipPath=`inset(0 ${((1-seg(t,0.78,1.26))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,1.00,1.48))*100).toFixed(2)}% 0)`;
    cta.style.opacity=String(seg(t,1.16,1.54));
    cta.style.transform=`translateX(${lerp(-14,0,E.outCubic(seg(t,1.16,1.60))).toFixed(1)}px)`;

    const ee=seg(t,-0.40,0.02);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-clamp(ee))*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,-0.28,0.28))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,-0.34,-0.02));
  };
}

// ---------- S11 cta — the last ball flattens into the closing line and a green rule ----------
export function cta(node,dur){
  node.style.background=C.paper;

  const eye=eyeBlock(node,'Three more, this week',296,INK.muted);
  const tag=microTag(node,'t2 / 11');

  // a clay sphere already descending at frame 0; it lands on the baseline and
  // is REGISTERED into a rule — the mass becomes the underline
  const ball=clayBall(node,360,{left:'50%',top:'0',marginLeft:'-180px',
    willChange:'transform,borderRadius'});
  const shadow=mk('div','',node,{position:'absolute',left:'50%',top:'868px',
    width:'300px',height:'48px',marginLeft:'-150px',marginTop:'-14px',
    borderRadius:'50%',background:'rgba(17,17,17,0.30)',filter:'blur(16px)',opacity:'0'});

  const rule=mk('div','',node,{position:'absolute',left:'50%',top:'872px',
    height:'10px',width:'0px',background:C.green,borderRadius:'5px'});

  const disp=glyphRow(node,'THREE',{size:168,weight:Wt.black,color:INK.full,
    left:'76px',top:'1010px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1158px',
    fontSize:'96px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='claims.';
  const cap=capLine(node,'New repo every week. No template, no re-upload.',1254,720);
  const credit=mk('div','',node,{position:'absolute',left:'84px',top:'1372px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  credit.textContent='@deeperwithharsh';

  // real proof in the tail: the repo page, small, bottom-right, un-faked
  const proofWrap=mk('div','',node,{position:'absolute',right:'70px',bottom:'210px',
    width:'330px',height:'200px',overflow:'hidden',borderRadius:'6px',
    boxShadow:'inset 0 0 0 1px rgba(17,17,17,0.12)',opacity:'0',
    willChange:'transform'});
  shot(proofWrap,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'50%',
    width:'420px',transform:'translate(-50%,-46%)'});
  const proofLab=mk('div','',node,{position:'absolute',right:'70px',bottom:'172px',
    textAlign:'right',fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.30em',
    textTransform:'uppercase',color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  proofLab.textContent='github / three.js';

  const HIT=0.46;
  return (t)=>{
    // fall from before frame 0, land, flatten, hold the flatten as the rule
    const fall=seg(t,-0.72,HIT);
    const y=lerp(-520,690,E.inQuad(fall));
    const flat=seg(t,HIT,HIT+0.30);
    const sq=spring(t,HIT,0.34,0.62);
    const fy=lerp(1,0.14,E.outCubic(flat))+(1-flat)*0;
    ball.style.transform=`translateY(${y.toFixed(1)}px) `+
      `scale(${(lerp(1,2.05,E.outCubic(flat))+sq*0.5).toFixed(3)},${(clamp(fy+sq*0.10,0.06,1)).toFixed(3)})`;
    ball.style.borderRadius=lerp(50,30,flat).toFixed(1)+'%';
    ball.style.opacity=String(1-seg(t,HIT+0.20,HIT+0.52));

    shadow.style.opacity=String(lerp(0.10,0.55,seg(t,-0.6,HIT))*(1-seg(t,HIT+0.1,HIT+0.4)));
    shadow.style.transform=`scale(${lerp(1.5,1.0,E.outCubic(fall)).toFixed(3)})`;

    // the flattened mass is replaced by a drawn rule — a morph, not a swap
    const rp=E.outExpo(seg(t,HIT+0.14,HIT+0.78));
    rule.style.width=lerp(0,620,rp).toFixed(1)+'px';
    rule.style.marginLeft=(-lerp(0,620,rp)/2).toFixed(1)+'px';
    rule.style.height=lerp(10,6,rp).toFixed(1)+'px';

    disp.forEach((g,i)=>{
      const t0=-0.10+i*0.062, hit=t0+0.26;
      const f=seg(t,t0,hit);
      const s=spring(t,hit,0.22,0.58);
      g.style.transform=`translateY(${(-66*(1-E.outCubic(f))).toFixed(1)}px) scaleY(${(1-s).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,0.16,0.66))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,0.40,0.92))*100).toFixed(2)}% 0)`;

    // proof screenshot rises into place and settles — the last real asset
    const pp=seg(t,0.78,1.22);
    proofWrap.style.opacity=String(pp);
    proofWrap.style.transform=`translateY(${lerp(26,0,E.outCubic(pp)).toFixed(1)}px)`;
    proofLab.style.opacity=String(seg(t,1.02,1.32)*0.95);
    credit.style.opacity=String(seg(t,1.14,1.46)*0.95);

    const ee=seg(t,-0.30,0.06);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-clamp(ee))*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,-0.20,0.34))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,-0.26,0.04));
  };
}
