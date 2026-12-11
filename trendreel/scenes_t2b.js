// scenes_t2b.js — Trend 2, scenes 5-8: press, macro_close, assemble, carve_clay.
//
// Same type contract as scenes_t2.js:
//   DISPLAY 130-168 / 900 · MID 36-96 / 300-500 · EYEBROW 14-18 / 400-500
//   CAPTION 28-34 / 300. Two tiers minimum, three in most frames.
//
// Motion contract: masks, morphs, camera travel, shear, spring. No off-screen
// slides. Every enter starts at a negative local time so t=0 is composed.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';
import {T,Wt,INK,LINE,LIGHT} from './type.js';
import {MAT,clayBall,clayPlate,shot,glyphRow} from './scenes_t2.js';

// small shared pieces, kept here so both this file and t2c can use them
export function capLine(node,text,y,w,color){
  const el=mk('div','',node,{position:'absolute',left:'84px',top:y+'px',
    width:(w||720)+'px',fontSize:'30px',fontWeight:Wt.light,lineHeight:'1.5',
    letterSpacing:'-0.005em',color:color||INK.muted,clipPath:'inset(0 0 100% 0)'});
  el.textContent=text;
  return el;
}
export function eyeBlock(node,text,y,color){
  const eye=mk('div','',node,{position:'absolute',left:'84px',top:y+'px',
    fontSize:'18px',fontWeight:Wt.medium,letterSpacing:'0.34em',
    textTransform:'uppercase',color:color||INK.muted,whiteSpace:'nowrap',
    opacity:'0'});
  eye.textContent=text;
  const tick=mk('div','',node,{position:'absolute',left:'84px',top:(y+38)+'px',
    height:'3px',width:'0px',background:C.green});
  return {eye,tick};
}
export function microTag(node,text,color){
  const m=mk('div','',node,{position:'absolute',right:'84px',top:'300px',
    textAlign:'right',fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',
    textTransform:'uppercase',color:color||INK.faint,whiteSpace:'nowrap',opacity:'0'});
  m.textContent=text;
  return m;
}

// ---------- S5 press — a clay ram presses the real page; structure shows through ----------
export function press(node,dur){
  node.style.background=C.paper;

  const eye=eyeBlock(node,'Pressure test · 18 N',296,INK.muted);
  const tag=microTag(node,'t2 / 05');

  // the bed IS the real file tree, held slightly out of focus so the clay reads
  const bed=shot(node,'assets/t2_tree.png',{position:'absolute',left:'50%',top:'850px',
    width:'1040px',transform:'translate(-50%,-50%) scale(1.04)',
    filter:'grayscale(1) contrast(0.86) brightness(1.06)',opacity:'0.42',
    willChange:'transform'});
  const bedVeil=mk('div','',node,{position:'absolute',inset:'0',
    background:`linear-gradient(180deg, ${C.paper} 0%, rgba(245,243,239,0.20) 26%,`+
               ` rgba(245,243,239,0.16) 68%, ${C.paper} 96%)`});

  // the ram: a thick clay cylinder that is ALREADY falling at frame 0
  const ram=clayPlate(node,300,600,{left:'50%',top:'0',marginLeft:'-150px',
    borderRadius:'28px',willChange:'transform'});
  const ramFace=mk('div','',ram,{position:'absolute',left:'0',right:'0',bottom:'0',
    height:'26px',borderRadius:'0 0 28px 28px',
    background:`linear-gradient(180deg, ${MAT.mid}, ${MAT.dim})`});

  // the slab being pressed: covers the middle band of the page
  const slab=clayPlate(node,700,240,{left:'50%',top:'770px',marginLeft:'-350px',
    marginTop:'-120px',borderRadius:'30px',willChange:'transform'});
  const slabTop=mk('div','',slab,{position:'absolute',left:'0',right:'0',top:'0',
    height:'52px',borderRadius:'30px 30px 0 0',
    background:'linear-gradient(180deg, rgba(255,255,255,0.85), transparent)'});
  const skeleton=mk('div','',slab,{position:'absolute',inset:'0',borderRadius:'30px',
    overflow:'hidden',opacity:'0'});
  const bars=[0,1,2,3,4].map(i=>mk('div','',skeleton,{position:'absolute',left:'34px',
    right:'34px',top:(28+i*40)+'px',height:'3px',background:'rgba(34,197,94,0.72)',
    transform:'scaleX(0)',transformOrigin:'left center'}));

  // type: heavy word, light line, a mid-tier load number that actually moves
  const disp=glyphRow(node,'HOLDS',{size:150,weight:Wt.black,color:INK.full,
    left:'76px',top:'1150px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1300px',
    fontSize:'88px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='its shape.';
  const load=mk('div','',node,{position:'absolute',left:'84px',top:'1418px',
    fontSize:'48px',fontWeight:Wt.medium,letterSpacing:'-0.020em',lineHeight:'1.0',
    color:INK.full,whiteSpace:'nowrap',opacity:'0'});
  const loadLab=mk('div','',node,{position:'absolute',left:'84px',top:'1478px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  loadLab.textContent='load / newtons';
  const cap=capLine(node,'Nothing is added. The object only remembers the push.',1522,700);

  const HIT=0.60;
  return (t)=>{
    bed.style.transform=`translate(-50%,-50%) scale(${lerp(1.10,1.04,seg(t,-0.3,2.2)).toFixed(3)})`;

    // ram: in motion from before frame 0, slams, then releases upward
    const down=seg(t,-0.70,HIT);
    const release=seg(t,1.62,2.02);
    const ramY=lerp(-620,470,E.inQuad(down)) - 620*E.inCubic(release);
    ram.style.transform=`translateY(${ramY.toFixed(1)}px) scaleY(${(1+spring(t,HIT,0.10,0.5)).toFixed(3)})`;
    ramFace.style.opacity=String(lerp(0.6,1,seg(t,-0.4,HIT)));

    // slab compresses under it, then relaxes — never returns to 1.0 flat
    const comp=seg(t,HIT,HIT+0.34);
    const relax=seg(t,1.70,2.04);
    const sy=lerp(1,0.62,E.outCubic(comp));
    const sy2=lerp(0.62,0.86,E.outBack(clamp(relax)));
    const sq=spring(t,HIT+0.02,0.07,0.5);
    slab.style.transform=`translateY(${lerp(0,52,E.outCubic(comp)).toFixed(1)}px)`+
      ` scale(${lerp(1,1.16,E.outCubic(comp)).toFixed(3)},${clamp(sy2-sq,0.4,1).toFixed(3)})`;
    slabTop.style.opacity=String(lerp(0.9,0.3,comp));

    // green skeleton: pressed out of the slab, stays after release
    skeleton.style.opacity=String(seg(t,HIT+0.10,HIT+0.28));
    bars.forEach((b,i)=>{
      const p=E.outCubic(seg(t,HIT+0.16+i*0.06,HIT+0.50+i*0.06));
      b.style.transform=`scaleX(${p.toFixed(3)})`;
    });

    disp.forEach((g,i)=>{
      const t0=-0.42+i*0.070, hit=t0+0.24;
      const f=seg(t,t0,hit);
      const s=spring(t,hit,0.18,0.55);
      g.style.transform=`translateY(${(-70*(1-E.outCubic(f))).toFixed(1)}px) scaleY(${(1-s).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,-0.14,0.40))*100).toFixed(2)}% 0 0)`;

    // live readout: the number climbs as the ram descends — pure function of t
    const n=lerp(0,18,clamp(down));
    load.textContent=n.toFixed(0).padStart(2,'0');
    load.style.opacity=String(seg(t,-0.20,0.14));
    loadLab.style.opacity=String(seg(t,-0.10,0.22)*0.95);
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,0.46,0.96))*100).toFixed(2)}% 0)`;

    const ee=seg(t,-0.24,0.12);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-clamp(ee))*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,-0.14,0.42))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,-0.20,0.10));
    bedVeil.style.opacity='1';
  };
}

// ---------- S6 macro_close — dolly through the page into a crisp inner window ----------
export function macro_close(node,dur){
  node.style.background=C.ink;

  const eye=eyeBlock(node,'Macro · z 0.8 → 6.4 mm',296,LIGHT.muted);
  const tag=microTag(node,'t2 / 06',LIGHT.faint);

  // plane 1: the page, travelling THROUGH the camera
  const page=shot(node,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'50%',
    width:'1180px',transform:'translate(-50%,-50%)',opacity:'0.55',
    filter:'grayscale(1) contrast(1.06) brightness(0.72)',willChange:'transform'});
  const veil=mk('div','',node,{position:'absolute',inset:'0',
    background:`radial-gradient(ellipse 58% 44% at 50% 46%, rgba(17,17,17,0.10) 0%,`+
               ` ${C.ink} 82%)`});

  // plane 2: the inner window — the tree page, sharp, revealed by an iris
  const iris=mk('div','',node,{position:'absolute',left:'50%',top:'760px',
    width:'720px',height:'720px',marginLeft:'-360px',marginTop:'-360px',
    overflow:'hidden',borderRadius:'50%',opacity:'0',willChange:'transform'});
  const inner=shot(iris,'assets/t2_tree.png',{position:'absolute',left:'50%',top:'50%',
    width:'940px',transform:'translate(-50%,-50%) scale(1.4)',willChange:'transform'});
  const irisRing=mk('div','',node,{position:'absolute',left:'50%',top:'760px',
    width:'720px',height:'720px',marginLeft:'-360px',marginTop:'-360px',
    borderRadius:'50%',border:'2px solid rgba(34,197,94,0.70)',opacity:'0'});
  const cross=[0,1,2,3].map(i=>{
    const a=i*90;
    const c=mk('div','',node,{position:'absolute',left:'50%',top:'760px',
      width:'1px',height:'52px',marginLeft:'-0.5px',marginTop:'-26px',
      background:'rgba(245,243,239,0.55)',transformOrigin:'50% 26px',
      transform:`rotate(${a}deg) translateY(-400px)`,opacity:'0'});
    return c;
  });

  const disp=glyphRow(node,'DEPTH',{size:156,weight:Wt.black,color:LIGHT.full,
    left:'74px',top:'1250px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1396px',
    fontSize:'92px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:C.green,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='is the detail.';
  const cap=capLine(node,'Six times closer and the lines still hold.',1492,680,LIGHT.muted);
  const zed=mk('div','',node,{position:'absolute',right:'84px',top:'1600px',
    textAlign:'right',fontSize:'20px',fontWeight:Wt.book,letterSpacing:'0.08em',
    color:LIGHT.body,whiteSpace:'nowrap',opacity:'0'});

  return (t)=>{
    // camera pushes past the page (scale up = travel, not a slide)
    const z=E.inOutCubic(seg(t,-0.34,2.05));
    page.style.transform=`translate(-50%,-50%) scale(${lerp(1.0,3.6,z).toFixed(3)})`+
      ` translateY(${lerp(0,-40,z).toFixed(1)}px)`;
    page.style.opacity=String(lerp(0.62,0.26,z));

    // iris opens on the inner window, then tightens as we settle
    const open=seg(t,0.34,1.16);
    iris.style.opacity=String(clamp(open*4));
    iris.style.transform=`scale(${lerp(0.52,1.0,E.outCubic(open)).toFixed(3)})`;
    inner.style.transform=`translate(-50%,-50%) scale(${lerp(1.40,1.04,E.outCubic(seg(t,0.2,1.6))).toFixed(3)})`;
    iris.style.boxShadow=`0 0 0 1px rgba(245,243,239,0.20), 0 40px 80px rgba(0,0,0,0.55)`;

    irisRing.style.opacity=String(seg(t,0.60,1.06));
    irisRing.style.transform=`scale(${lerp(1.18,1,E.outCubic(seg(t,0.60,1.30))).toFixed(3)})`;
    cross.forEach((c,i)=>{
      const p=seg(t,0.70+i*0.05,1.10+i*0.05);
      c.style.opacity=String(p*0.8);
      c.style.transform=`rotate(${i*90}deg) translateY(${lerp(-330,-400,E.outCubic(p)).toFixed(1)}px)`;
    });

    disp.forEach((g,i)=>{
      const t0=0.52+i*0.062, hit=t0+0.24;
      const f=seg(t,t0,hit);
      const s=spring(t,hit,0.20,0.55);
      g.style.transform=`translateY(${(-54*(1-E.outCubic(f))).toFixed(1)}px) scaleX(${(1+s*0.55).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,0.82,1.32))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,1.04,1.56))*100).toFixed(2)}% 0)`;
    zed.style.opacity=String(seg(t,1.10,1.44));
    zed.textContent='z · '+lerp(0.8,6.4,seg(t,-0.2,1.9)).toFixed(1)+' mm';

    const ee=seg(t,0.0,0.34);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-ee)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,0.08,0.62))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.04,0.32));
  };
}

// ---------- S7 assemble — eight real page fragments shear in and lock into one page ----------
export function assemble(node,dur){
  node.style.background=C.paper;

  const eye=eyeBlock(node,'Assembly · 8 fragments',296,INK.muted);
  const tag=microTag(node,'t2 / 07');

  // one page, cut into eight irregular wedges; each wedge carries its own slice
  const PLATE_W=1000, PLATE_H=640, PLATE_TOP=430;
  const plate=mk('div','',node,{position:'absolute',left:'50%',top:PLATE_TOP+'px',
    width:PLATE_W+'px',height:PLATE_H+'px',marginLeft:(-PLATE_W/2)+'px',
    willChange:'transform'});

  const POLY=[
    '0% 0%, 34% 0%, 30% 48%, 0% 44%',
    '34% 0%, 68% 0%, 70% 44%, 30% 48%',
    '68% 0%, 100% 0%, 100% 46%, 70% 44%',
    '0% 44%, 30% 48%, 26% 100%, 0% 100%',
    '30% 48%, 70% 44%, 74% 100%, 26% 100%',
    '70% 44%, 100% 46%, 100% 100%, 74% 100%',
    '0% 44%, 26% 100%, 12% 100%, 0% 74%',
    '74% 100%, 100% 72%, 100% 100%, 88% 100%',
  ];
  const START=[
    [-300,-190, -9], [ 40,-250, 6], [ 330,-160,-7],
    [-330, 120, 11], [  0, 300,-4], [ 340, 140,  8],
    [-210, 260, -6], [ 260, 250,  5],
  ];
  const frags=POLY.map((poly,i)=>{
    const w=mk('div','',plate,{position:'absolute',inset:'0',overflow:'hidden',
      clipPath:'polygon('+poly+')',willChange:'transform'});
    shot(w,'assets/t2_tree.png',{position:'absolute',left:'50%',top:'50%',
      width:(PLATE_W*0.94)+'px',transform:'translate(-50%,-50%)'});
    const seam=mk('div','',w,{position:'absolute',inset:'0',
      background:'rgba(17,17,17,0.06)'});
    return {w,seam,s:START[i],delay:i*0.045};
  });

  // a green survey rule that sweeps once the page is whole
  const rule=mk('div','',node,{position:'absolute',left:'50%',top:(PLATE_TOP+PLATE_H+34)+'px',
    height:'3px',width:'0px',marginLeft:'0px',background:C.green});

  const disp=glyphRow(node,'WHOLE',{size:150,weight:Wt.black,color:INK.full,
    left:'76px',top:'1216px'});
  const light=mk('div','',node,{position:'absolute',left:'84px',top:'1362px',
    fontSize:'88px',fontWeight:Wt.light,letterSpacing:'-0.028em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  light.textContent='from parts.';
  const cap=capLine(node,'Eight cuts, one page, no visible seam.',1458,700);
  const credit=mk('div','',node,{position:'absolute',left:'84px',top:'1600px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  credit.textContent='mrdoob / three.js · dev/src';

  const LOCK=1.30;
  return (t)=>{
    // camera settles as the fragments land
    plate.style.transform=`rotate(${lerp(-1.6,0,seg(t,-0.3,1.5)).toFixed(2)}deg)`;

    frags.forEach(({w,seam,s,delay})=>{
      const t0=-0.55+delay, t1=0.62+delay;
      const p=seg(t,t0,t1);
      const e=E.outCubic(p);
      const back=E.outBack(clamp(seg(t,t0,t1+0.16)));
      const j=spring(t,LOCK+delay*0.4,0.035,0.5);
      w.style.transform=`translate(${(s[0]*(1-e)).toFixed(1)}px,${(s[1]*(1-e)).toFixed(1)}px)`+
        ` rotate(${(s[2]*(1-back)+j*30).toFixed(2)}deg)`+
        ` scale(${(lerp(1.06,1.0,e)).toFixed(3)})`;
      w.style.opacity=String(clamp(p*2.4));
      // seam light fades as fragments resolve into one page
      seam.style.opacity=String(lerp(0.9,0.0,clamp((p-0.55)/0.45)));
    });

    const rw=lerp(0,PLATE_W,E.outExpo(seg(t,LOCK+0.06,LOCK+0.62)));
    rule.style.width=rw.toFixed(1)+'px';
    rule.style.marginLeft=(-rw/2).toFixed(1)+'px';

    disp.forEach((g,i)=>{
      const t0=LOCK+0.02+i*0.052, hit=t0+0.22;
      const f=seg(t,t0,hit);
      const s=spring(t,hit,0.17,0.52);
      g.style.transform=`translateY(${(-48*(1-E.outCubic(f))).toFixed(1)}px) scaleY(${(1-s).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    light.style.clipPath=`inset(0 ${((1-seg(t,LOCK+0.16,LOCK+0.66))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,LOCK+0.34,LOCK+0.86))*100).toFixed(2)}% 0)`;
    credit.style.opacity=String(seg(t,LOCK+0.52,LOCK+0.86)*0.95);

    const ee=seg(t,-0.34,0.06);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-clamp(ee))*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,-0.22,0.34))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,-0.30,0.02));
  };
}

// ---------- S8 carve_clay — subtraction: grooves cut into clay become code windows ----------
export function carve_clay(node,dur){
  node.style.background=C.paper;

  const eye=eyeBlock(node,'Subtractive · 3 passes',296,INK.muted);
  const tag=microTag(node,'t2 / 08');

  // the block: real clay sitting on the real repo page, which shows through the cuts
  const page=shot(node,'assets/t2_repo.png',{position:'absolute',left:'50%',top:'742px',
    width:'1010px',transform:'translate(-50%,-50%)',opacity:'0.30',
    filter:'grayscale(1) contrast(0.94)',willChange:'transform'});

  const blockW=760, blockH=560, blockL=160, blockT=462;
  const block=clayPlate(node,blockW,blockH,{left:blockL+'px',top:blockT+'px',
    borderRadius:'34px',overflow:'hidden',willChange:'transform'});
  const blockGrain=mk('div','',block,{position:'absolute',inset:'0',borderRadius:'34px',
    background:'radial-gradient(circle at 26% 18%, rgba(255,255,255,0.55), transparent 52%)'});

  // three grooves: each is a window onto the page beneath, so carving = code
  const GROOVES=[[96,34],[258,22],[420,40]];
  const cuts=GROOVES.map(([y,h])=>{
    const cut=mk('div','',block,{position:'absolute',left:'0px',top:y+'px',
      width:blockW+'px',height:h+'px',overflow:'hidden',opacity:'0',
      background:'#111111',willChange:'transform'});
    shot(cut,'assets/t2_tree.png',{position:'absolute',left:'0px',top:(-blockT-y)+'px',
      width:'1040px'});
    const lip=mk('div','',cut,{position:'absolute',left:'0',right:'0',top:'0',
      height:'3px',background:'rgba(34,197,94,0.85)'});
    const lipB=mk('div','',cut,{position:'absolute',left:'0',right:'0',bottom:'0',
      height:'2px',background:'rgba(17,17,17,0.55)'});
    return {cut,lip,lipB};
  });

  // the blade: a narrow steel-green stylus that travels down the block
  const blade=mk('div','',node,{position:'absolute',left:'50%',top:'0',
    width:'22px',height:'300px',marginLeft:'-11px',borderRadius:'2px 2px 10px 10px',
    background:`linear-gradient(180deg, ${INK.full} 0%, ${INK.body} 62%, ${C.green} 100%)`,
    boxShadow:'0 18px 30px rgba(17,17,17,0.30)',willChange:'transform'});
  const shards=[...Array(9)].map((_,i)=>{
    const s=mk('div','',node,{position:'absolute',left:'50%',top:'0',
      width:(9+(i%4)*5)+'px',height:(9+(i%3)*7)+'px',background:MAT.mid,
      borderRadius:'2px',opacity:'0',willChange:'transform'});
    return {s,a:-0.9+ (i/9)*1.8,v:150+i*26,d:i*0.03};
  });

  const disp=glyphRow(node,'CUT',{size:168,weight:Wt.black,color:INK.full,
    left:'78px',top:'1126px'});
  const mid=mk('div','',node,{position:'absolute',left:'300px',top:'1216px',
    fontSize:'64px',fontWeight:Wt.light,letterSpacing:'-0.026em',lineHeight:'1.0',
    color:INK.body,whiteSpace:'nowrap',clipPath:'inset(0 100% 0 0)'});
  mid.textContent='the excess.';
  const cap=capLine(node,'Remove clay and the code is what is left.',1320,740);
  const credit=mk('div','',node,{position:'absolute',left:'84px',top:'1452px',
    fontSize:'14px',fontWeight:Wt.book,letterSpacing:'0.34em',textTransform:'uppercase',
    color:INK.faint,whiteSpace:'nowrap',opacity:'0'});
  credit.textContent='three passes · no undo';

  const PASS=[0.30,1.02,1.72];
  return (t)=>{
    page.style.transform=`translate(-50%,-50%) scale(${lerp(1.06,1.0,seg(t,-0.3,2.4)).toFixed(3)})`;
    block.style.transform=`rotate(${lerp(1.4,0,seg(t,-0.3,1.2)).toFixed(2)}deg)`+
      ` translateY(${spring(t,PASS[2]+0.16,3).toFixed(2)}px)`;

    // blade sweeps: enters already descending (t<0 start), one stroke per groove
    let y= -300, visible=false;
    PASS.forEach((p0,k)=>{
      const travel=seg(t,p0-0.16,p0+0.16);
      if(t>=p0-0.16){
        y=blockT+GROOVES[k][0]-160+travel*(GROOVES[k][1]+150);
        visible=true;
      }
    });
    const exit=seg(t,PASS[2]+0.30,PASS[2]+0.62);
    blade.style.opacity=String(visible&&exit<1?1:0);
    blade.style.transform=`translateY(${y.toFixed(1)}px)`;

    cuts.forEach(({cut,lip,lipB},k)=>{
      const p0=PASS[k];
      const open=seg(t,p0,p0+0.30);
      cut.style.opacity=String(clamp(open*3));
      cut.style.transform=`scaleX(${lerp(0.02,1,E.inOutCubic(open)).toFixed(3)})`;
      cut.style.transformOrigin='left center';
      lip.style.opacity=String(lerp(0.9,0.55,seg(t,p0+0.2,p0+1.2)));
      lipB.style.opacity=String(open);
    });

    shards.forEach(({s,a,v,d},i)=>{
      const k=i%3;
      const p0=PASS[k]+0.02+d;
      const sp=seg(t,p0,p0+0.44);
      if(sp<=0||sp>=1){ s.style.opacity='0'; return; }
      const r=v*E.outCubic(sp);
      s.style.opacity=String((1-sp)*0.85);
      s.style.transform=`translate(${(Math.cos(a)*r).toFixed(1)}px,`+
        `${(blockT+GROOVES[k][0]+Math.sin(a)*r+120*sp*sp).toFixed(1)}px)`+
        ` rotate(${(a*120*sp).toFixed(1)}deg)`;
    });

    disp.forEach((g,i)=>{
      const t0=0.34+i*0.075, hit=t0+0.24;
      const f=seg(t,t0,hit);
      const sq=spring(t,hit,0.19,0.55);
      g.style.transform=`translateY(${(-64*(1-E.outCubic(f))).toFixed(1)}px) scaleX(${(1+sq*0.6).toFixed(3)})`;
      g.style.opacity=String(clamp(f*3.2));
    });
    mid.style.clipPath=`inset(0 ${((1-seg(t,0.72,1.22))*100).toFixed(2)}% 0 0)`;
    cap.style.clipPath=`inset(0 0 ${((1-seg(t,0.98,1.50))*100).toFixed(2)}% 0)`;
    credit.style.opacity=String(seg(t,1.16,1.52)*0.95);

    const ee=seg(t,0.0,0.34);
    eye.eye.style.opacity=String(ee);
    eye.eye.style.clipPath=`inset(0 ${((1-ee)*100).toFixed(2)}% 0 0)`;
    eye.tick.style.width=lerp(0,74,E.outExpo(seg(t,0.06,0.60))).toFixed(1)+'px';
    tag.style.opacity=String(seg(t,0.02,0.30));
  };
}
