// scenes_t2.js — Trend 2 · 3D Puffy Clay (mrdoob/three.js), scenes 1-4.
//
// TYPE RULE for every scene in this reel:
//   DISPLAY  120-168px / 900 / tracking -0.045em / line-height 0.88
//   MID       36-72px  / 300-500      <- the tier the old cut was missing
//   EYEBROW   14-18px  / 400-500 / tracking 0.30-0.40em / uppercase / faint
//   CAPTION   28-34px  / 300          / muted
// Two or more tiers per scene, always. Heavy and light stacked on the same
// headline in scenes 1,2,4,6,7,10,11.
//
// MOTION RULE: nothing slides in from off-screen. Shapes are masked, morphed,
// scaled through the camera, sheared, or sprung. All enters start at NEGATIVE
// local time so frame 0 (and the t=0 pre-warm in t2.html) is already composed.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';
import {T,Wt,INK,LINE,LIGHT} from './type.js';

// ---- clay material: paper / ghost / faint greys only, no new hues ----
export const MAT={hi:'#FFFFFF',lit:'#F5F3EF',mid:'#D8D3CA',dim:'#A8A29A',deep:'#6B6B6B'};

// soft body: layered radial gradient + inset rim = puffy clay in pure CSS
export function clayBall(parent,size,style){
  return mk('div','',parent,Object.assign({
    position:'absolute',width:size+'px',height:size+'px',borderRadius:'50%',
    background:`radial-gradient(circle at 32% 26%, ${MAT.hi} 0%, ${MAT.lit} 20%, `+
               `${MAT.mid} 56%, ${MAT.dim} 100%)`,
    boxShadow:`inset ${-size*0.09}px ${-size*0.11}px ${size*0.20}px rgba(17,17,17,0.22),`+
              `inset ${size*0.05}px ${size*0.04}px ${size*0.12}px rgba(255,255,255,0.92),`+
              `0 ${size*0.11}px ${size*0.18}px rgba(17,17,17,0.20)`,
    willChange:'transform'
  },style));
}

// slab / plate: hard-ish clay, still reading as a solid object
export function clayPlate(parent,w,h,style){
  return mk('div','',parent,Object.assign({
    position:'absolute',width:w+'px',height:h+'px',borderRadius:'26px',
    background:`linear-gradient(150deg, ${MAT.hi} 0%, ${MAT.lit} 30%, ${MAT.mid} 100%)`,
    boxShadow:`inset -12px -14px 34px rgba(17,17,17,0.16),`+
              `inset 10px 10px 24px rgba(255,255,255,0.92),`+
              `0 40px 56px rgba(17,17,17,0.20)`,
    willChange:'transform'
  },style));
}

// real screenshot. These files are written by shoot.mjs at render time.
export function shot(parent,src,style){
  const im=mk('img','',parent,style||{});
  im.src=src;
  return im;
}

// display word as individual glyph objects, so type can be animated as matter
export function glyphRow(parent,word,o){
  o=o||{};
  const size=o.size||168, weight=o.weight||Wt.black;
  const box=mk('div','',parent,{position:'absolute',left:o.left||'78px',
    top:(o.top||0)+'px',display:'flex',alignItems:'baseline',
    fontSize:size+'px',fontWeight:weight,color:o.color||C.ink,
    letterSpacing:o.track||'-0.045em',lineHeight:String(o.lh==null?0.88:o.lh),
    whiteSpace:'nowrap',transformOrigin:'50% 100%',willChange:'transform'});
  return [...word].map(ch=>{
    const d=mk('div','',box,{display:'inline-block',transformOrigin:'50% 100%',
      willChange:'transform'});
    d.textContent=(ch===' '?'\u00A0':ch);
    return d;
  });
}

// eyebrow + green hairline tick. Reused so the small tier never drifts in size.
function eyebrowBlock(node,text,y,color){
  const eye=mk('div','',node,{position:'absolute',left:'84px',top:y+'px',
    fontSize:'18px',fontWeight:Wt.medium,letterSpacing:'0.34em',
    textTransform:'uppercase',color:color||INK.muted,whiteSpace:'nowrap',
    opacity:'0',willChange:'clip-path'});
  eye.textContent=text;
  const tick=mk('div','',node,{position:'absolute',left:'84px',top:(y+38)+'px',
    height:'3px',width:'0px',background:C.green});
  return {eye,tick};
}

// micro tier: the smallest voice, always wide-tracked, always top-right
function cornerTag(node,text,color){
  const m=mk('div','',node,{position:'absolute',right:'84px',top:'300px',
    textAlign:'right',fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',
    textTransform:'uppercase',color:color||INK.faint,whiteSpace:'nowrap',
    opacity:'0'});
  m.textContent=text;
  return m;
}

// ---------- S1 macro_open — a real screenshot seen as an object under a lens ----------
export function macro_open(node,dur){
  node.style.background=C.paper;

  const eye=eyebrowBlock(node,'Trend 02 · 3D puffy clay',296,INK.muted);
  const tag=cornerTag(node,'t2 / 01');

  // aperture: a hard circular crop of the actual repo page. At frame 0 it is
  // still deep inside the page (22x), so the first frame reads as colour +
  // micro-detail, never a blank field.
  const lens=mk('div','',node,{position:'absolute',left:'50%',top:'880px',
    width:'660px',height:'660px',marginLeft:'-330px',marginTop:'-330px',
    overflow:'hidden',borderRadius:'50%',background:C.ink,
    boxShadow:'0 46px 90px rgba(17,17,17,0.24)',willChange:'transform,border-radius'});
  const img=shot(lens,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'50%',
    width:'1000px',transform:'translate(-50%,-50%) scale(22)',
    transformOrigin:'58% 22%',willChange:'transform'});
  const rim=mk('div','',lens,{position:'absolute',inset:'0',borderRadius:'50%',
    boxShadow:'inset 0 0 0 2px rgba(245,243,239,0.55)',
    background:'radial-gradient(circle at 50% 50%, transparent 58%, rgba(17,17,17,0.34) 100%)'});

  // headline: two glyph objects per word, dropped as matter and squashed on impact
  const disp=glyphRow(node,'CLAY',{size:168,weight:Wt.black,color:INK.full,
    left:'78px',top:'1242px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1386px',
    fontSize:'96px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='not plastic.';
  const cap=mk('div','',node,{position:'absolute',left:'84px',top:'1512px',
    width:'720px',fontSize:'30px',fontWeight:Wt.light,lineHeight:'1.52',
    letterSpacing:'-0.005em',color:INK.muted,clipPath:'inset(0 0 100% 0)'});
  cap.textContent='One sphere, four gradients, no texture map. The whole object is light.';

  const credit=mk('div','',node,{position:'absolute',left:'84px',top:'1652px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',
    textTransform:'uppercase',color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  credit.textContent='mrdoob / three.js';

  return (t)=>{
    // camera: the lens pulls back off the page, then squares up into a frame
    const z=E.inOutCubic(seg(t,-0.34,1.55));
    img.style.transform=`translate(-50%,-50%) scale(${lerp(22,1.02,z).toFixed(3)})`;
    const open=seg(t,0.58,1.28);
    lens.style.borderRadius=lerp(50,6,E.inOutCubic(open))+'%';
    lens.style.transform=`scale(${lerp(1,1.05,E.outCubic(seg(t,0.1,2.20))).toFixed(4)})`;
    rim.style.opacity=String(1-open*0.9);
    lens.style.boxShadow=`0 ${lerp(48,16,z).toFixed(0)}px ${lerp(92,38,z).toFixed(0)}px rgba(17,17,17,${lerp(0.24,0.10,z).toFixed(3)})`;

    // glyphs: cascade begins before frame 0
    disp.forEach((g,i)=>{
      const t0=-0.40+i*0.088, hit=t0+0.26;
      const f=seg(t,t0,hit);
      const yy=-560*(1-Math.pow(f,3));
      const sq=spring(t,hit,0.22,0.55);
      g.style.transform=`translateY(${yy.toFixed(1)}px) scaleY(${(1-sq).toFixed(3)}) scaleX(${(1+sq*0.72).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });

    // light weight line is wiped open by a mask, not faded in
    const l=seg(t,0.26,0.80);
    light.style.clipPath=`inset(0 ${((1-l)*100).toFixed(2)}% 0 0)`;
    const c=seg(t,0.62,1.16);
    cap.style.clipPath=`inset(0 0 ${((1-c)*100).toFixed(2)}% 0)`;

    const e=seg(t,0.04,0.44);
    eye.eye.style.opacity=String(e);
    eye.eye.style.clipPath=`inset(0 ${((1-e)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=(lerp(0,74,E.outExpo(seg(t,0.16,0.72)))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.10,0.42));
    credit.style.opacity=String(seg(t,0.94,1.30)*0.95);
  };
}

// ---------- S2 claymorph — a hard rectangle rounds out, then opens into the repo ----------
export function claymorph(node,dur){
  node.style.background=C.paper;

  const eye=eyebrowBlock(node,'Surface tension · 0.35',296,INK.muted);
  const tag=cornerTag(node,'t2 / 02');

  const plate=clayPlate(node,470,470,{left:'50%',top:'742px',marginLeft:'-235px',
    marginTop:'-235px',borderRadius:'2%',willChange:'transform,border-radius'});
  const win=mk('div','',plate,{position:'absolute',inset:'0',borderRadius:'inherit',
    overflow:'hidden',opacity:'0'});
  const img=shot(win,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'50%',
    width:'760px',transform:'translate(-50%,-50%) scale(1.55)',willChange:'transform'});
  const sheen=mk('div','',plate,{position:'absolute',left:'-10%',top:'-10%',
    width:'70%',height:'52%',borderRadius:'50%',
    background:'radial-gradient(ellipse at 40% 34%, rgba(255,255,255,0.95), transparent 68%)'});
  const dent=mk('div','',node,{position:'absolute',left:'50%',top:'742px',
    width:'560px',height:'560px',marginLeft:'-280px',marginTop:'-280px',
    borderRadius:'50%',border:'0px solid rgba(34,197,94,0.55)',opacity:'0'});

  // two weights on the same headline — the strongest hierarchy move in the reel
  const a=glyphRow(node,'SQUARE',{size:132,weight:Wt.black,color:INK.full,
    left:'74px',top:'1252px'});
  const b=mk('div','',node,{position:'absolute',left:'80px',top:'1370px',
    fontSize:'66px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.05',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  b.textContent='becomes round.';
  const cap=mk('div','',node,{position:'absolute',left:'84px',top:'1474px',
    width:'740px',fontSize:'30px',fontWeight:Wt.light,lineHeight:'1.5',
    color:INK.muted,clipPath:'inset(0 0 100% 0)'});
  cap.textContent='Corners do not cut — they yield, overshoot, and settle.';

  return (t)=>{
    const m=seg(t,-0.32,0.66);
    const e1=E.inOutCubic(m);
    const over=spring(t,0.62,0.10,0.55);
    const r=lerp(2,50,e1)+over*9;
    plate.style.borderRadius=(clamp(r,0,52)).toFixed(2)+'%';

    // stretch into a 3:2 frame; scale only, no width/height churn
    const s=seg(t,0.50,1.14);
    const e2=E.inOutCubic(s);
    plate.style.transform=`scale(${lerp(1,1.34,e2).toFixed(3)},${lerp(1,0.94,e2).toFixed(3)})`+
      ` rotate(${lerp(-3,0,seg(t,-0.3,0.9)).toFixed(2)}deg)`;
    plate.style.borderRadius=lerp(clamp(r,0,52),7,seg(t,0.78,1.12))+'%';
    sheen.style.opacity=String(lerp(0.9,0.22,s));

    // the page is revealed inside the plate by a radial mask opening from centre
    const open=seg(t,0.62,1.22);
    win.style.opacity=String(clamp(open*4));
    win.style.clipPath=`circle(${(open*78).toFixed(1)}% at 50% 50%)`;
    img.style.transform=`translate(-50%,-50%) scale(${lerp(1.55,1.02,E.outCubic(open)).toFixed(3)})`;

    // tension ring collapses inward just before the frame settles
    const ring=seg(t,0.92,1.44);
    dent.style.opacity=String(ring>0?(1-ring)*0.9:0);
    dent.style.borderWidth=lerp(26,1,E.outCubic(ring)).toFixed(1)+'px';
    dent.style.transform=`scale(${lerp(1.34,0.80,E.inOutCubic(ring)).toFixed(3)})`;

    a.forEach((g,i)=>{
      const t0=-0.34+i*0.050, hit=t0+0.20;
      const f=seg(t,t0,hit);
      const sq=spring(t,hit,0.16,0.5);
      g.style.transform=`translateY(${(-46*(1-E.outCubic(f))).toFixed(1)}px) scaleY(${(1-sq).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.4));
    });
    const bl=seg(t,-0.06,0.36);
    b.style.clipPath=`inset(0 ${((1-bl)*100).toFixed(2)}% 0 0)`;
    const c=seg(t,0.10,0.56);
    cap.style.clipPath=`inset(0 0 ${((1-c)*100).toFixed(2)}% 0)`;

    const ee=seg(t,-0.30,0.06);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-ee)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,0.10,0.66))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.06,0.36));
  };
}

// ---------- S3 drop — weight, impact, and a screenshot used as the floor ----------
export function drop(node,dur){
  node.style.background=C.ink;
  node.style.perspective='1500px';

  const eye=eyebrowBlock(node,'Gravity · one take',296,LIGHT.muted);
  const tag=cornerTag(node,'t2 / 03',LIGHT.faint);

  // the floor IS the repo tree, laid flat in perspective. Never a colour block.
  const plateWrap=mk('div','',node,{position:'absolute',left:'50%',top:'900px',
    width:'1500px',height:'700px',marginLeft:'-750px',marginTop:'-350px',
    transformStyle:'preserve-3d',willChange:'transform'});
  const img=shot(plateWrap,'assets/t2_tree.png',{position:'absolute',left:'50%',top:'50%',
    width:'1500px',transform:'translate(-50%,-50%)',willChange:'transform'});
  const plateShade=mk('div','',plateWrap,{position:'absolute',inset:'0',
    background:'linear-gradient(90deg, rgba(17,17,17,0.92), rgba(17,17,17,0.34) 26%,'+
               ' rgba(17,17,17,0.30) 74%, rgba(17,17,17,0.94))'});

  const floorLine=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'1092px',
    height:'2px',background:'rgba(245,243,239,0.22)',transform:'scaleX(0)'});

  const ball=clayBall(node,300,{left:'50%',top:'0',marginLeft:'-150px',willChange:'transform'});
  const shadow=mk('div','',node,{position:'absolute',left:'50%',top:'1088px',
    width:'340px',height:'54px',marginLeft:'-170px',marginTop:'-16px',
    borderRadius:'50%',background:'rgba(17,17,17,0.55)',filter:'blur(18px)',opacity:'0',
    willChange:'transform'});

  const rings=[0,0.10,0.20].map((d)=>{
    const r=mk('div','',node,{position:'absolute',left:'50%',top:'1088px',
      width:'60px',height:'18px',marginLeft:'-30px',marginTop:'-9px',
      borderRadius:'50%',border:'3px solid rgba(34,197,94,0.60)',opacity:'0'});
    return {r,d};
  });

  const disp=glyphRow(node,'WEIGHT',{size:156,weight:Wt.black,color:LIGHT.full,
    left:'74px',top:'1218px'});
  const mid=mk('div','',node,{position:'absolute',left:'84px',top:'1394px',
    fontSize:'72px',fontWeight:Wt.medium,letterSpacing:'-0.030em',lineHeight:'1.0',
    color:LIGHT.body,whiteSpace:'nowrap',opacity:'0'});
  mid.textContent='9.81';
  const midLab=mk('div','',node,{position:'absolute',left:'268px',top:'1420px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:LIGHT.faint,whiteSpace:'nowrap',opacity:'0'});
  midLab.textContent='m · s⁻²';
  const cap=mk('div','',node,{position:'absolute',left:'84px',top:'1498px',
    width:'700px',fontSize:'30px',fontWeight:Wt.light,lineHeight:'1.5',
    color:LIGHT.muted,clipPath:'inset(0 0 100% 0)'});
  cap.textContent='No keyframes. The fall is the animation.';

  const HIT=0.62;
  return (t)=>{
    // the ground plane is tilted almost flat and drifts sideways — camera, not slide
    const pan=E.outCubic(seg(t,-0.3,2.4));
    plateWrap.style.transform=`rotateX(74deg) rotateZ(${lerp(-7,-2,pan).toFixed(2)}deg)`+
      ` translateX(${lerp(40,-40,pan).toFixed(1)}px)`;
    plateShade.style.opacity=String(lerp(0.75,0.45,pan));
    floorLine.style.transform=`scaleX(${lerp(0.25,1,E.outCubic(seg(t,-0.3,0.7))).toFixed(3)})`;

    // fall: already in motion at frame 0 (t0 = -0.62), hit at 0.62
    const fall=seg(t,-0.62,HIT);
    const y=lerp(-460,750,E.inQuad(fall));
    const sq=spring(t,HIT,0.30,0.62);
    const sq2=spring(t,HIT+0.52,0.14,0.5);
    const total=sq+sq2;
    ball.style.transform=`translateY(${y.toFixed(1)}px) scale(${(1+total*0.62).toFixed(3)},${(1-total*0.62).toFixed(3)})`;
    shadow.style.opacity=String(lerp(0.18,0.75,seg(t,-0.4,HIT)));
    shadow.style.transform=`scale(${lerp(1.5,1,E.outCubic(fall)).toFixed(3)},${lerp(0.7,1,E.outCubic(fall)).toFixed(3)})`;

    rings.forEach(({r,d})=>{
      const p=seg(t,HIT+d,HIT+d+0.62);
      r.style.opacity=String(p>0&&p<1?(1-p)*0.8:0);
      r.style.transform=`scale(${lerp(1,13,E.outCubic(p)).toFixed(2)},${lerp(1,3.2,E.outCubic(p)).toFixed(2)})`;
    });

    disp.forEach((g,i)=>{
      const t0=0.42+i*0.055, hit=t0+0.24;
      const f=seg(t,t0,hit);
      g.style.transform=`translateY(${(-58*(1-E.outCubic(f))).toFixed(1)}px)`;
      g.style.opacity=String(clamp(f*3.2));
    });
    const mp=seg(t,0.86,1.24);
    mid.style.opacity=String(mp);
    mid.style.clipPath=`inset(0 ${((1-mp)*100).toFixed(2)}% 0 0)`;
    midLab.style.opacity=String(seg(t,1.04,1.36));
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,1.10,1.62))*100).toFixed(2)}% 0)`;
    const ee=seg(t,0.0,0.34);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-ee)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,0.06,0.60))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.04,0.30));
  };
}

// ---------- S4 orbit — a 70° camera arc, with the repo page as a depth plane ----------
export function orbit(node,dur){
  node.style.background=C.paper;
  node.style.perspective='1400px';

  const eye=eyebrowBlock(node,'Camera · 70° arc',296,INK.muted);
  const tag=cornerTag(node,'t2 / 04');

  // far plane: the page, soft and slow
  const far=shot(node,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'760px',
    width:'980px',transform:'translate(-50%,-50%) scale(1.06)',opacity:'0.18',
    filter:'blur(4px) grayscale(1) contrast(0.9)',willChange:'transform'});

  // mid plane: the same page, sharper, moving faster — parallax in two real planes
  const midWrap=mk('div','',node,{position:'absolute',left:'50%',top:'760px',
    width:'560px',height:'360px',marginLeft:'-280px',marginTop:'-180px',
    overflow:'hidden',borderRadius:'10px',transformStyle:'preserve-3d',
    opacity:'0.92',willChange:'transform'});
  const midImg=shot(midWrap,'assets/t2_tree.png',{position:'absolute',left:'50%',top:'50%',
    width:'700px',transform:'translate(-50%,-50%)',willChange:'transform'});
  const midEdge=mk('div','',midWrap,{position:'absolute',inset:'0',
    boxShadow:'inset 0 0 0 1px rgba(17,17,17,0.12)'});

  // near plane: a puffy clay box on a plinth
  const obj=mk('div','',node,{position:'absolute',left:'50%',top:'742px',
    width:'340px',height:'340px',marginLeft:'-170px',marginTop:'-170px',
    transformStyle:'preserve-3d',willChange:'transform'});
  const front=clayPlate(obj,340,340,{position:'absolute',inset:'0',borderRadius:'54px'});
  const side=mk('div','',obj,{position:'absolute',left:'0',top:'0',width:'340px',
    height:'340px',borderRadius:'54px',transformOrigin:'left center',
    transform:'rotateY(90deg)',
    background:`linear-gradient(180deg, ${MAT.dim}, ${MAT.deep})`,
    boxShadow:'inset 0 14px 30px rgba(17,17,17,0.24)',opacity:'0'});
  const glint=mk('div','',front,{position:'absolute',left:'14%',top:'11%',
    width:'96px',height:'54px',borderRadius:'50%',
    background:'rgba(255,255,255,0.92)',filter:'blur(8px)'});
  const plinth=mk('div','',node,{position:'absolute',left:'50%',top:'1046px',
    width:'520px',height:'120px',marginLeft:'-260px',marginTop:'-60px',
    borderRadius:'50%',
    background:`radial-gradient(ellipse at 50% 40%, ${MAT.mid}, ${MAT.dim})`,
    boxShadow:'0 30px 50px rgba(17,17,17,0.20)',willChange:'transform'});

  const disp=glyphRow(node,'TURN',{size:168,weight:Wt.black,color:INK.full,
    left:'78px',top:'1188px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1332px',
    fontSize:'96px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='it around.';
  const cap=mk('div','',node,{position:'absolute',left:'84px',top:'1458px',
    width:'740px',fontSize:'30px',fontWeight:Wt.light,lineHeight:'1.5',
    color:INK.muted,clipPath:'inset(0 0 100% 0)'});
  cap.textContent='One axis, four surfaces, zero keyframes.';
  const read=mk('div','',node,{position:'absolute',right:'84px',top:'1602px',
    textAlign:'right',fontSize:'20px',fontWeight:Wt.book,letterSpacing:'0.10em',
    color:INK.muted,whiteSpace:'pre',opacity:'0'});
  const credit=mk('div','',node,{position:'absolute',left:'84px',top:'1672px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  credit.textContent='mrdoob / three.js';

  return (t)=>{
    const o=E.inOutCubic(seg(t,-0.36,1.62));
    const ang=lerp(-14,70,o);

    obj.style.transform=`rotateY(${ang.toFixed(2)}deg) rotateX(${lerp(2,-7,o).toFixed(2)}deg)`+
      ` translateY(${(spring(t,1.64,4).toFixed(2))}px)`;
    side.style.opacity=String(seg(t,0.02,0.44));
    glint.style.transform=`translateX(${lerp(-16,196,E.inOutCubic(seg(t,-0.1,1.3))).toFixed(1)}px)`;
    glint.style.opacity=String(lerp(0.95,0.22,seg(t,0.9,1.6)));

    // parallax: far plane barely turns, mid plane turns half as far, opposite sign
    far.style.transform=`translate(calc(-50% + ${lerp(-34,26,o).toFixed(1)}px),-50%)`+
      ` rotateY(${(-ang*0.10).toFixed(2)}deg) scale(${lerp(1.02,1.10,o).toFixed(3)})`;
    midWrap.style.transform=`translateX(${lerp(-96,54,o).toFixed(1)}px)`+
      ` rotateY(${(-ang*0.34).toFixed(2)}deg)`;
    midImg.style.transform=`translate(-50%,-50%) scale(${lerp(1.02,1.14,o).toFixed(3)})`;
    midEdge.style.opacity=String(lerp(0.2,0.85,o));

    plinth.style.transform=`translateY(${(spring(t,1.66,3).toFixed(2))}px) scale(${lerp(1.04,1.0,o).toFixed(3)})`;

    disp.forEach((g,i)=>{
      const t0=0.50+i*0.070, hit=t0+0.24;
      const f=seg(t,t0,hit);
      const sq=spring(t,hit,0.20,0.55);
      g.style.transform=`translateY(${(-52*(1-E.outCubic(f))).toFixed(1)}px) scaleX(${(1+sq*0.5).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,0.78,1.30))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,1.02,1.52))*100).toFixed(2)}% 0)`;

    read.style.opacity=String(seg(t,1.10,1.44));
    read.textContent='Y-AXIS  '+ang.toFixed(0).padStart(3,' ')+'°';

    const ee=seg(t,0.0,0.36);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-ee)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,0.08,0.64))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.04,0.32));
    credit.style.opacity=String(seg(t,1.26,1.60)*0.95);
  };
}
