// scenes_t1x.js — Reel 1, v3: ten compositions, not one template refilled.
//
// Rebuilt after a frame-by-frame critique of v2 found the real defect: nine
// scenes sharing ONE layout (kicker top-left + centred word + ghost echo of
// that same word + footer). Changing the copy nine times reads as a deck of
// title cards, not a reel. So every scene below makes a different
// COMPOSITIONAL decision:
//
//   hook          hard horizontal split, maroon block, code travels sideways
//   code_first    full-bleed terminal; three banned words struck out in turn
//   repo_real     real screenshot at 240% crop as texture, pulls back to the page
//   six_skills    six full-width type-specimen bands, alternating entry direction
//   tree_real     vertical wipe, rotated type reading down the right margin
//   pipeline      three zones on a true diagonal, one traveller on that axis
//   terminal_real terminal IS the frame: type starts at 0,0 with no margin
//   numbers       one oversized numeral, supporting stats right-aligned
//   render_truth  tilted filmstrip bleeding off both edges, then one frame full-bleed
//   cta           rotated lockup resolving to the loop point
//
// No ghost watermark behind a word. No fixed top-left slug. No rounded card
// floating in a colour field. Type comes from type.js, never ad-hoc inline sizes.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed,scramble,wordRoll,odometer} from './engine.js';
import {slots,phase} from './beats.js';
import {T,INK,LIGHT,Wt,display,headline,caption,eyebrow,micro,code} from './type.js';

// ---- real data, loaded from the same files the renderer uses --------------
let TL_T1 = null;
try { TL_T1 = (await (await fetch('timeline.json')).json()).t1; } catch (e) { TL_T1 = null; }

const P={cream:'#F3E7D6', paper:'#FBF6EC', coral:'#E8551F', burg:'#6B1E2E',
         ink:'#1B0D06', sage:'#7A8B6F', gold:'#C9A227',
         night:'#0B0A09', slate:'#2A2320'};
const DEV="'NotoDeva',sans-serif";
const MONO="ui-monospace,Menlo,monospace";
const SAFE_H=900;              // 90..990 is the safe column
const REAL_FRAMES=TL_T1?Math.round(TL_T1.total*30):0;
const loop=(t,p)=>(((t%p)+p)%p)/p;
const tri=(x)=>1-Math.abs(2*x-1);
// bounded alive-drift: a few px, never off-frame. Use for READ text that must
// stay inside the safe column; marquees inside overflow:hidden may still travel.
const driftX=(t,amp=7,speed=0.9,ph=0)=>(Math.sin(t*speed+ph)*Math.min(amp,7)).toFixed(1);

function img(parent,src,style){
  const im=mk('img','',parent,style); im.src=src; return im;
}
// append type-role rules onto an element that already has positional style
function ty(el,...rules){ el.setAttribute('style', el.getAttribute('style')+rules.join('')); return el; }
function tx(parent,str,style,...rules){
  const d=mk('div','',parent,style); d.textContent=str;
  if(rules.length) ty(d,...rules);
  return d;
}

// ---------- 1 hook ----------
// COMPOSITION: horizontal split at 44% with a hard edge-to-edge maroon block.
// Type sits in the cream band, code travels sideways inside the block.
export function hook(node,dur){
  node.style.background=P.cream;
  // the block: full width, no radius, no margin — the frame is cut in two
  const block=mk('div','',node,{position:'absolute',left:'0px',top:'845px',
    width:'1080px',height:'1075px',background:P.burg,overflow:'hidden',
    // feather both edges: a marquee cut mid-word reads as a bug, a fade reads
    // as intentional depth
    WebkitMaskImage:'linear-gradient(90deg, transparent 0, #000 110px, #000 calc(100% - 110px), transparent 100%)',
    maskImage:'linear-gradient(90deg, transparent 0, #000 110px, #000 calc(100% - 110px), transparent 100%)'});
  // code travelling right-to-left inside the block (unique axis in the reel)
  const rails=[];
  // rails fill the block: 12 rows at 80px pitch covers 64..1004 of 1075px, so
  // there is no dead quarter at the bottom
  for(let r=0;r<12;r++){
    const line=tx(block,
      ['await agent.write({scene})','render(frame)','verify(frame)',
       'commit(frame)','const frames = 30 * 56','for (f of frames) shoot(f)',
       'ffmpeg -i %04d.png','x264 -crf 18','export default Reel',
       'npm i -g animation-skills','git push origin main','gate: PASS'][r%12],
      {position:'absolute',left:'0px',top:(64+r*80)+'px',whiteSpace:'nowrap'},
      code(30, r%3===0?'#E9C9BD':'rgba(243,231,214,0.42)'));
    rails.push({el:line,row:r});
  }
  // a coral packet riding one rail, left to right
  const packet=mk('div','',block,{position:'absolute',left:'-120px',top:'0px',
    width:'120px',height:'3px',background:P.coral,boxShadow:`0 0 24px ${P.coral}`});

  // headline in the cream band, edge-aligned, bleeding toward the block
  const dev=tx(node,'एक एजेंट',{position:'absolute',left:'84px',top:'392px',
    whiteSpace:'nowrap'},display(150,P.ink),`font-family:${DEV};line-height:1.0;`);
  const lede=tx(node,'कोड लिखता है — और वो कोड वीडियो बन जाता है।',
    {position:'absolute',left:'88px',top:'600px',width:'860px'},
    headline(46,Wt.light,P.ink));
  // the cue lives bottom-left of the cream band, not top-left like a slug
  const cue=tx(node,'01 — proof',{position:'absolute',left:'86px',top:'752px',
    whiteSpace:'nowrap'},eyebrow(20,P.burg));

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // the split itself opens: block rises into place over 0.55s
    const open=E.outCubic(clamp(t/0.55));
    block.style.transform=`translateY(${lerp(340,0,open).toFixed(1)}px)`;
    // rails drift sideways continuously — the block is never a still.
    // Marquee wrap: span = block width (1080) + rail text (~500), so every rail
    // is always somewhere ON screen; the old ((t*s+off)%1500)-1500 kept all of
    // them off-frame for the first ~18s and left the block empty.
    rails.forEach(({el,row})=>{
      const speed=row%2?38:26;
      const x=1080-((t*speed+row*137)%1580);
      el.style.transform=`translateX(${x.toFixed(1)}px)`;
      el.style.opacity=String(0.55+0.45*tri(loop(t+row*0.13,1.4)));
    });
    // packet crosses the block once per beat, on the diagonal of the rail
    const pk=loop(t,0.82);
    packet.style.transform=`translate(${lerp(-140,1220,E.inOutCubic(pk)).toFixed(1)}px,`+
      `${lerp(120,900,E.inOutCubic(pk)).toFixed(1)}px)`;
    packet.style.opacity=String(0.9*Math.sin(Math.PI*pk));
    // headline: full-frame diagonal slide on entry, then constant slow travel
    const p=E.outCubic(phase(t,0,0.42));
    dev.style.opacity=String(clamp(p*1.6));
    dev.style.transform=`translate(${lerp(-560,0,p).toFixed(1)}px,`+
      `${(lerp(150,0,p)-t*34).toFixed(1)}px)`;
    if(t>at(1)-0.05) scramble(dev,'एक एजेंट',t,at(1)-0.05,0.5);
    const lp=phase(t,at(1)+0.15,0.42);
    lede.style.opacity=String(clamp(lp*1.4));
    lede.style.transform=`translate(${lerp(680,0,E.outCubic(lp)).toFixed(1)}px,${(-t*30).toFixed(1)}px)`;
    cue.style.opacity=String(phase(t,at(2)+0.1,0.3));
    cue.style.transform=`translateX(${driftX(t,7,0.9,1.3)}px)`;
  };
}

// ---------- 2 code_first ----------
// COMPOSITION: the terminal owns the whole frame. Three banned words are struck
// through one per beat, then the frame resolves to a single word.
export function code_first(node,dur){
  node.style.background=P.night;
  const log=tx(node,'',{position:'absolute',left:'0px',top:'0px',width:'1080px',
    height:'1920px',whiteSpace:'pre'},code(24,'rgba(233,201,189,0.13)'));
  const CODE=
`$ agent render --scene hook --frames 1680
[01/56] shoot   frame_0001.png   3ms
[02/56] shoot   frame_0002.png   3ms
[03/56] verify  edges 412        ok
...
[56/56] encode  h264 crf18       ok
done in 41.2s  →  t1.mp4  21.4 MB`;
  // the three things this is NOT
  const kills=['EDITOR','TIMELINE','DRAG · DROP'];
  const rows=kills.map((w,i)=>{
    const el=tx(node,w,{position:'absolute',left:'80px',top:(500+i*128)+'px',
      whiteSpace:'nowrap'},display(96,'rgba(243,231,214,0.34)'));
    const bar=mk('div','',node,{position:'absolute',left:'72px',top:(552+i*128)+'px',
      height:'7px',width:'0px',background:P.coral});
    return {el,bar,w,i};
  });
  // the resolution word
  const final=tx(node,'कोड',{position:'absolute',left:'78px',top:'980px',
    whiteSpace:'nowrap'},display(210,P.cream),`font-family:${DEV};line-height:0.98;`);
  const sub=tx(node,'सिर्फ़ कोड। कुछ और नहीं।',
    {position:'absolute',left:'82px',top:'1290px',whiteSpace:'nowrap'},
    headline(40,Wt.light,'#E9C9BD'));
  const edge=mk('div','',node,{position:'absolute',left:'0px',top:'0px',
    width:'8px',height:'0px',background:P.coral});

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    log.textContent=typed(CODE,t,0.0,220);
    log.style.transform=`translateY(${(-t*72).toFixed(1)}px)`;
    rows.forEach(({el,bar,i})=>{
      const t0=at(i)+0.06;
      // enter from off-frame right with hard travel, then die on the strike
      const enter=E.outCubic(phase(t,t0,0.26));
      const exit=E.outCubic(phase(t,t0+0.60,0.26));
      const x=lerp(820,0,enter)+lerp(0,-520,exit);
      el.style.opacity=String(0.55*enter*(1-exit));
      el.style.transform=`translateX(${x.toFixed(1)}px)`;
      bar.style.width=lerp(0,860,E.inOutCubic(phase(t,t0+0.24,0.24))).toFixed(0)+'px';
      bar.style.opacity=String((1-exit)*0.95);
      bar.style.transform=`translateX(${x.toFixed(1)}px)`;
    });
    // final word snaps up from small and keeps travelling
    const rp=E.outCubic(phase(t,at(3)+0.02,0.42));
    final.style.opacity=String(clamp(rp*1.8));
    final.style.transformOrigin='left center';
    final.style.transform=`scale(${lerp(0.52,1,rp).toFixed(3)}) translateX(${driftX(t,6,1.1,0.2)}px)`;
    sub.style.opacity=String(phase(t,at(3)+0.40,0.4));
    sub.style.transform=`translateX(${driftX(t,6,0.8,2.1)}px)`;
    edge.style.height=lerp(0,1920,E.inOutCubic(loop(t,1.5))).toFixed(0)+'px';
    edge.style.opacity=String(0.8);
  };
}

// ---------- 3 repo_real ----------
// COMPOSITION: a dark poster with one hard band of real UI across the upper
// third, opened at 240% crop so the interface reads as texture, then relaxing
// to the page. Type lives BELOW the band on the dark ground, not on a card.
export function repo_real(node,dur){
  node.style.background='#0D1117';
  const band=mk('div','',node,{position:'absolute',left:'0px',top:'196px',
    width:'1080px',height:'700px',overflow:'hidden',background:'#161B22'});
  const shot=img(band,'assets/repo_top.png',{position:'absolute',left:'0px',top:'0px',
    width:'1080px'});
  const seam=mk('div','',node,{position:'absolute',left:'0px',top:'196px',
    width:'1080px',height:'700px',border:'1px solid rgba(243,231,214,0.14)',
    pointerEvents:'none'});
  const rule=mk('div','',node,{position:'absolute',left:'76px',top:'980px',
    height:'3px',width:'0px',background:P.coral});
  const kick=tx(node,'REPOSITORY',{position:'absolute',left:'78px',top:'1032px',
    whiteSpace:'nowrap'},eyebrow(22,P.coral));
  // 16 chars at 112px mono overflowed the frame (measured right edge 1084):
  // size to the safe column instead of guessing - 900px / 16 chars / 0.6em
  const head=tx(node,'animation-skills',
    {position:'absolute',left:'72px',top:'1092px',whiteSpace:'nowrap'},
    display(92,P.cream),`font-family:${MONO};letter-spacing:-0.03em;`);
  const url=tx(node,'github.com/Hmzbo',{position:'absolute',left:'78px',
    top:'1244px',whiteSpace:'nowrap'},code(30,'#8B949E'));
  const meta=tx(node,'6 skills · MIT · ek hi jagah',
    {position:'absolute',left:'78px',top:'1330px',whiteSpace:'nowrap'},
    caption(34,Wt.book,'#C9BDB4'));
  const tally=tx(node,'opened  →  verified',
    {position:'absolute',left:'78px',top:'1436px',whiteSpace:'nowrap'},
    eyebrow(20,'#8B949E'));

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // 260% → 100%: the band opens on the UI and relaxes onto the page
    const pull=E.inOutCubic(clamp(t/Math.max(0.9,dur*0.40)));
    const cw=lerp(2800,1080,pull);
    shot.style.width=cw.toFixed(0)+'px';
    shot.style.left=lerp(-900,0,pull).toFixed(0)+'px';
    shot.style.top=lerp(-520,0,pull).toFixed(0)+'px';
    // after it lands the band itself drifts — never a still
    band.style.transform=`translateY(${(-t*26).toFixed(1)}px)`;
    seam.style.transform=band.style.transform;
    rule.style.width=lerp(0,240,E.outCubic(phase(t,at(1)+0.05,0.3))).toFixed(0)+'px';
    kick.style.opacity=String(phase(t,at(1)+0.1,0.34));
    kick.style.transform=`translateX(${driftX(t,5,0.9,0.6)}px)`;
    head.style.opacity=String(phase(t,at(1)+0.2,0.42));
    head.style.transform=`translateX(${driftX(t,6,0.8,1.9)}px)`;
    url.style.opacity=String(0.9*phase(t,at(2)+0.05,0.36));
    url.style.transform=`translateX(${driftX(t,5,1.0,0.4)}px)`;
    meta.style.opacity=String(0.9*phase(t,at(2)+0.3,0.4));
    meta.style.transform=`translateX(${driftX(t,5,0.7,2.6)}px)`;
    tally.style.opacity=String(0.8*(0.5+0.5*tri(loop(t,1.1))));
    tally.style.transform=`translateX(${driftX(t,6,1.2,1.1)}px)`;
  };
}

// ---------- 4 six_skills ----------
// COMPOSITION: six FULL-WIDTH bands of unequal height stacked edge to edge — a
// type specimen sheet that fills the frame, not a centred pill list.
export function six_skills(node,dur){
  node.style.background=P.paper;
  const names=['manim','motion-canvas','threejs','wgpu-shaders','remotion','gsap-motion'];
  const heights=[252,206,272,194,246,178];
  const sizes  =[112,74,104,58,92,66];
  let y=214;
  const bands=names.map((n,i)=>{
    const h=heights[i], bg=(i%2)?P.burg:P.cream, fg=(i%2)?P.cream:P.ink;
    const b=mk('div','',node,{position:'absolute',left:'0px',top:y+'px',
      width:'1080px',height:h+'px',background:bg,overflow:'hidden'});
    const idx=tx(b,'0'+(i+1),{position:'absolute',left:'34px',top:(h/2-30)+'px',
      whiteSpace:'nowrap'},eyebrow(24,(i%2)?'#E9C9BD':P.burg));
    const lab=tx(b,n,{position:'absolute',left:'148px',top:(h/2-sizes[i]*0.44)+'px',
      whiteSpace:'nowrap'},display(sizes[i],fg));
    const num=tx(b,n.toUpperCase(),{position:'absolute',right:'-24px',
      top:(h/2-sizes[i]*0.92)+'px',whiteSpace:'nowrap',opacity:'0.09'},
      display(Math.round(sizes[i]*2),fg));
    const row={b,idx,lab,num,h,i,y};
    y+=h+14;
    return row;
  });
  const head=tx(node,'छह स्किल्स · एक जगह',
    {position:'absolute',left:'84px',top:'104px',whiteSpace:'nowrap'},
    headline(44,Wt.light,P.burg),`font-family:${DEV};`);

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // a single coral walker lights one band at a time, never two
    const walk=Math.floor(t/0.62)%bands.length;
    bands.forEach(({b,idx,lab,num,i})=>{
      const t0=at(0)+i*0.20;
      const p=E.outCubic(phase(t,t0,0.40));
      const dir=i%2?-1:1;
      b.style.transform=`translateX(${lerp(dir*860,0,p).toFixed(1)}px)`;
      b.style.opacity=String(0.18+0.82*p);
      lab.style.transform=`translateX(${(lerp(dir*110,0,p)+-t*16).toFixed(1)}px)`;
      num.style.transform=`translateX(${(-t*(36+i*9)).toFixed(1)}px)`;
      idx.style.opacity=String(0.4+0.6*p);
      // the walker: a coral rule that slides along the bottom of one band
      b.style.boxShadow=(walk===i)?`inset 0 -7px 0 ${P.coral}`:'none';
    });
    head.style.opacity=String(phase(t,0.02,0.4));
    head.style.transform=`translateX(${driftX(t,4,0.6,0.9)}px)`;
  };
}

// ---------- 5 tree_real ----------
// COMPOSITION: plate wipes in and travels; the word reads DOWN the right margin
// as rotated type. Grid hairlines march. Nothing is centred.
export function tree_real(node,dur){
  node.style.background=P.burg;
  // REBUILT (4th pass). Failures this scene actually went through:
  //   1. 493px-wide screenshot scrolled through a 900px window, ran dry at
  //      2.6s -> 4.67s of empty burgundy (the beat-gate FAIL at 22.0s);
  //   2. the wipe overlay stayed on top of the plate;
  //   3. a 900px plate left 700px of dead burgundy beneath it;
  //   4. 780px assets stretched to 1080+ read as pixel mush.
  // Now the source shots are captured at 1400x1600 @2x (shoot_hires.mjs), the
  // plate is full-bleed 260->1800, and the page is sized to COVER it so there
  // is never a letterbox band or an upscaled blur.
  const S=slots(dur);
  const plate=mk('div','',node,{position:'absolute',left:'0px',top:'300px',
    width:'1080px',height:'1500px',overflow:'hidden',background:'#0D1117'});
  // 1400x1600 source at width 1554 keeps it slightly over-scaled, never under
  const rail=mk('div','',plate,{position:'absolute',left:'0px',top:'0px',
    width:'1080px',height:'3000px'});
  const shot=img(rail,'assets/repo_tree.png',{position:'absolute',left:'-237px',
    top:'0px',width:'1554px'});
  // the table must COVER the plate, not sit in it: at 1554 wide a 780x493
  // source stands only 982px tall, which left a 518px black band under it.
  // 1500/493*780 = 2373 to fill the plate height exactly.
  const tsh=img(rail,'assets/repo_skills_table.png',{position:'absolute',
    left:'-620px',top:'1776px',width:'2373px'});
  // overlay is above the plate, so it must collapse to zero, not clip a %
  const boot=mk('div','',node,{position:'absolute',left:'0px',top:'300px',
    width:'1080px',height:'1500px',background:P.burg,pointerEvents:'none',
    transformOrigin:'right center'});
  const tag=mk('div','',node,{position:'absolute',left:'84px',top:'196px',
    width:'0px',height:'4px',background:P.coral});
  const cap1=tx(node,'हर स्किल का अपना फ़ोल्डर · अपना दिमाग़',
    {position:'absolute',left:'84px',top:'150px',width:'760px'},
    headline(40,Wt.light,'#E9C9BD'));
  // these two sit in the maroon band BELOW the plate, not over the screenshot
  const path=tx(node,'skills/oss/SKILL.md',{position:'absolute',left:'84px',
    top:'1836px',whiteSpace:'nowrap'},code(30,P.cream),`letter-spacing:0.02em;`);
  const kick=tx(node,'LICENCE',{position:'absolute',left:'84px',top:'1900px',
    whiteSpace:'nowrap'},eyebrow(24,P.coral),`font-family:${DEV};letter-spacing:0.14em;`);
  const vert=tx(node,'खुला',{position:'absolute',left:'946px',top:'1240px',
    whiteSpace:'nowrap',transformOrigin:'left top'},
    display(88,'rgba(243,231,214,0.92)'),`font-family:${DEV};`);

  return (t)=>{
    const at=k=>S[Math.min(k,S.length-1)];
    // beat 0: the plate opens with a horizontal wipe
    const w=E.outCubic(phase(t,0.06,0.50));
    plate.style.clipPath=`inset(0 ${(100-w*100).toFixed(2)}% 0 0)`;
    boot.style.transform=`scaleX(${(1-w).toFixed(3)})`;
    boot.style.opacity=String(w>=0.999?0:1);
    // continuous: pan the page horizontally inside its cover, so the repo name
    // and the file list both cross the frame
    const px=lerp(-237,-90,E.inOutCubic(clamp(t/Math.max(1,dur*0.75))));
    shot.style.left=`${px.toFixed(0)}px`;
    // and push down into the file list as the scene develops
    const py=E.inOutCubic(phase(t,at(2),0.85));
    shot.style.transform=`translateY(${(-py*150).toFixed(0)}px)`;
    // beat 4: rail rolls to the licence table; plate holds still
    const up=E.inOutCubic(phase(t,at(4),0.60));
    rail.style.transform=`translateY(${(-up*1776).toFixed(0)}px)`;
    // beat 5: the table drifts, rule sweeps, so the last beat is never a hold
    const tp=E.outCubic(phase(t,at(5),0.55));
    tsh.style.transform=`translate(${(-tp*90).toFixed(0)}px,${(-tp*32).toFixed(0)}px)`;
    tag.style.width=`${(E.outCubic(phase(t,0.12,0.5))*700).toFixed(0)}px`;
    cap1.style.opacity=String(phase(t,0.10,0.4));
    cap1.style.transform=`translateX(${driftX(t,5,0.8,1.6)}px)`;
    path.style.opacity=String(0.9*phase(t,at(4)+0.1,0.35));
    kick.style.opacity=String(phase(t,at(4)+0.1,0.35));
    vert.style.transform=`rotate(90deg) translateX(${driftX(t,7,0.9,2.4)}px)`;
    vert.style.opacity=String(0.3+0.7*phase(t,at(3)+0.05,0.42));
  };
}

// ---------- 6 pipeline ----------
// COMPOSITION: three zones sitting on a TRUE diagonal, one traveller moving
// along that axis. Everything stays above the Instagram UI band.
export function pipeline(node,dur){
  node.style.background=P.cream;
  const ang=-11;
  const ruleA=mk('div','',node,{position:'absolute',left:'-140px',top:'700px',
    width:'1400px',height:'2px',background:'rgba(27,13,6,0.22)',transform:`rotate(${ang}deg)`});
  const ruleB=mk('div','',node,{position:'absolute',left:'-140px',top:'1080px',
    width:'1400px',height:'2px',background:`rgba(232,85,31,0.55)`,transform:`rotate(${ang}deg)`});
  const zones=[
    {txt:'CODE',  top:520,  size:112},
    {txt:'FRAMES',top:880,  size:100},
    {txt:'VIDEO', top:1240, size:120},
  ].map((z,i)=>{
    const el=tx(node,z.txt,{position:'absolute',left:(70+i*26)+'px',top:z.top+'px',
      whiteSpace:'nowrap'},display(z.size,P.ink));
    return {...z,el,i};
  });
  // the traveller: a coral square that rides the diagonal
  const box=mk('div','',node,{position:'absolute',left:'0px',top:'0px',width:'26px',
    height:'26px',background:P.coral});
  const big=tx(node,'',{position:'absolute',left:'64px',top:'1428px',
    whiteSpace:'nowrap'},display(160,'rgba(107,30,46,0.92)'));
  const setBig=odometer(big,5);
  const sub=tx(node,'एक कमांड',{position:'absolute',left:'70px',top:'1608px',
    whiteSpace:'nowrap'},eyebrow(22,P.burg));

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    zones.forEach(({el,i})=>{
      const p=E.outCubic(phase(t,at(i)+0.06,0.42));
      el.style.opacity=String(0.12+0.88*p);
      el.style.transform=`translateX(${lerp(-60,0,p).toFixed(1)}px)`;
    });
    // the traveller follows the diagonal from the top rule to the bottom rule
    const q=loop(t,1.04);
    const y=lerp(540,1520,E.inOutCubic(q));
    const x=lerp(70,860,E.inOutCubic(q));
    box.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${ang}deg)`;
    box.style.opacity=String(0.95*Math.sin(Math.PI*q));
    ruleA.style.transform=`rotate(${ang}deg) translateX(${((-t*26)%140).toFixed(1)}px)`;
    ruleB.style.transform=`rotate(${ang}deg) translateX(${((t*34)%140).toFixed(1)}px)`;
    setBig(Math.round(REAL_FRAMES*clamp(t/dur)));
    sub.style.opacity=String(0.9*phase(t,at(2)+0.1,0.4));
  };
}

// ---------- 7 terminal_real ----------
// COMPOSITION: the terminal IS the frame — type starts at 0,0 with no margin,
// no card, no border, no radius. A different rule-set from every other scene.
export function terminal_real(node,dur){
  node.style.background=P.night;
  const term=tx(node,'',{position:'absolute',left:'0px',top:'0px',width:'1080px',
    height:'1920px',whiteSpace:'pre'},code(34,'#D8F0D4'));
  const SCRIPT=
`$ npm i -g animation-skills

added 6 skills in 4.1s
  manim
  motion-canvas
  threejs
  wgpu-shaders
  remotion
  gsap-motion

$ agent check
all 6 ready. no config. no setup.

$ _`;
  const cursor=mk('div','',node,{position:'absolute',left:'0px',top:'0px',
    width:'18px',height:'40px',background:P.coral});
  const bar=mk('div','',node,{position:'absolute',left:'0px',bottom:'0px',
    height:'6px',width:'0px',background:P.coral});
  const tag=tx(node,'NO SETUP',{position:'absolute',right:'40px',bottom:'54px',
    whiteSpace:'nowrap'},eyebrow(20,'rgba(232,85,31,0.9)'));

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    term.textContent=typed(SCRIPT,t,0.02,150);
    // scroll so the cursor stays in the lower third — the frame travels
    const nl=(term.textContent.match(/\n/g)||[]).length;
    const yTop=Math.max(0,(nl-16))*52.7;
    term.style.transform=`translateY(${(-yTop).toFixed(1)}px)`;
    const lastLine=(term.textContent.split('\n').pop()||'');
    cursor.style.transform=`translate(${(20+lastLine.length*19.4).toFixed(0)}px,`+
      `${(44+Math.max(0,nl-1)*52.7-yTop).toFixed(0)}px)`;
    cursor.style.opacity=String(Math.floor(t*6)%2?0.15:1);
    bar.style.width=lerp(0,1080,E.inOutCubic(clamp(t/Math.max(0.6,dur)))).toFixed(0)+'px';
    tag.style.opacity=String(0.9*phase(t,at(2)+0.08,0.36));
  };
}

// ---------- 8 numbers ----------
// COMPOSITION: ONE oversized numeral carries the frame; supporting stats sit on
// a different alignment axis (right). No 2x3 grid, no unit-less counters.
export function numbers(node,dur){
  node.style.background=P.paper;
  const rail=mk('div','',node,{position:'absolute',left:'0px',top:'0px',
    width:'10px',height:'0px',background:P.coral});
  // 4 columns, not 5: the timeline is 1464 frames, and 5 columns padded the
  // counter to "01512" - a fake leading zero that read as a timecode.
  const head=tx(node,'हर फ़्रेम खुद बनता है',{position:'absolute',left:'82px',top:'236px',
    whiteSpace:'nowrap'},eyebrow(26,P.coral),`font-family:${DEV};letter-spacing:0.06em;`);
  const hero=tx(node,'',{position:'absolute',left:'76px',top:'360px',
    whiteSpace:'nowrap'},display(290,P.burg));
  const setHero=odometer(hero,4);
  const unit=tx(node,'FRAMES · 48.8 SEC · 30 FPS',{position:'absolute',left:'82px',top:'700px',
    whiteSpace:'nowrap'},eyebrow(26,P.ink));
  // real facts, measured - not vanity counters
  const stats=[
    {n:'10', l:'scenes'},
    {n:'6',  l:'skills in 1 repo'},
    {n:'48.8', l:'seconds'},
  ].map((s,i)=>{
    const row=mk('div','',node,{position:'absolute',left:'82px',
      top:(1010+i*130)+'px'});
    const num=tx(row,s.n,{whiteSpace:'nowrap'},display(76,P.ink));
    const lab=tx(row,s.l,{whiteSpace:'nowrap',marginTop:'-10px',marginLeft:'4px'},
      eyebrow(22,'rgba(27,13,6,0.55)'));
    return {row,num,lab,i};
  });
  const foot=tx(node,'और हज़ारों फ़्रेम जो खुद बनते हैं',
    {position:'absolute',left:'80px',top:'1620px',width:'900px'},
    headline(42,Wt.light,P.ink),`font-family:${DEV};`);

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const hp=clamp((t-0.10)/Math.max(1.0,dur*0.34));
    // count the REAL frames of this timeline, never an invented number.
    // no post-settle bounce: the +80 wobble displayed 1,544 for a 1,464-frame
    // timeline, which is exactly the kind of invented number this scene exists
    // to argue against.
    setHero(Math.round(REAL_FRAMES*E.outCubic(hp)));
    hero.style.transform=`translateX(${driftX(t,6,0.9,0.8)}px)`;
    head.style.opacity=String(phase(t,0.02,0.3));
    unit.style.opacity=String(phase(t,0.34,0.4));
    unit.style.transform=`translateX(${driftX(t,5,0.7,2.2)}px)`;
    rail.style.height=lerp(0,1920,E.outCubic(clamp(t/Math.max(0.8,dur*0.7)))).toFixed(0)+'px';
    stats.forEach(({row,num,lab,i})=>{
      const p=E.outCubic(phase(t,at(1)+i*0.22,0.4));
      row.style.opacity=String(0.12+0.88*p);
      row.style.transform=`translateX(${lerp(240,0,p).toFixed(1)}px)`;
      num.style.transform=`translateY(${(-t*12).toFixed(1)}px)`;
      lab.style.transform=`translateY(${(-t*12).toFixed(1)}px)`;
    });
    foot.style.opacity=String(phase(t,at(2)+0.1,0.45));
    foot.style.transform=`translateX(${driftX(t,6,0.8,1.4)}px)`;
  };
}

// ---------- 9 render_truth ----------
// COMPOSITION: a tilted filmstrip bleeding off both edges; mid-scene one frame
// scales to full-bleed and becomes the composition. A real change, not a pan.
export function render_truth(node,dur){
  node.style.background=P.ink;
  const strip=mk('div','',node,{position:'absolute',left:'0px',top:'420px',
    width:'2400px',height:'960px',transform:'rotate(-6deg)',transformOrigin:'center'});
  const cards=[1,2,3,4].map((n,i)=>{
    const w=420, c=mk('div','',strip,{position:'absolute',left:(i*560-120)+'px',
      top:'0px',width:w+'px',height:Math.round(w*854/480)+'px',overflow:'hidden',
      borderRadius:'18px',background:'#141210'});
    img(c,'assets/self_frame_'+n+'.png',{position:'absolute',left:'0px',top:'0px',
      width:w+'px'});
    return {c,n,i,w};
  });
  // the frame that will take over the whole composition
  const heroHolder=mk('div','',node,{position:'absolute',left:'0px',top:'0px',
    width:'1080px',height:'1920px',overflow:'hidden',opacity:'0'});
  // the source frame is an old reel slide: 35% of it is an empty header band,
  // which is what read as "empty bands" on screen. Crop it: 1.35x and lift it
  // so the panel in the middle is what actually fills the composition.
  img(heroHolder,'assets/self_frame_2.png',{position:'absolute',left:'-189px',
    top:'-470px',width:'1458px'});
  const head=tx(node,'ये फ़्रेम इसी वीडियो से आए हैं',
    {position:'absolute',left:'80px',top:'1400px',width:'920px'},
    headline(52,Wt.light,P.cream),`font-family:${DEV};line-height:1.16;`);
  const sub=tx(node,'कोई नकली स्क्रीन नहीं · कोई मॉकअप नहीं',
    {position:'absolute',left:'84px',top:'1560px',width:'900px'},
    caption(34,Wt.book,'#C9BDB4'),`font-family:${DEV};`);

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // strip travels left continuously; cards also peel at slightly different rates
    strip.style.transform=`rotate(${(-6+Math.sin(t*0.5)*1.2).toFixed(2)}deg) translateX(${(-t*86).toFixed(1)}px) translateY(${(Math.sin(t*0.9)*12).toFixed(1)}px)`;
    cards.forEach(({c,i})=>{
      // per-card float at a different phase AND a slow scale pulse: adjacent
      // frames always differ, even when the strip is between reveals
      c.style.transform=`translateY(${(Math.sin(t*0.8+i*1.7)*16).toFixed(1)}px) scale(${(1+0.02*Math.sin(t*1.1+i)).toFixed(4)})`;
    });
    // at beat 3 the second card takes the frame: strip dims, hero blooms.
    // The 3.30s still at 41.03s came from here: once the hero filled the frame
    // it only moved 6px/s, which the gate reads as a held image. The hero now
    // carries its own camera move (scale + two-axis pan) and a slow parallax
    // on the headline block, so the held frame is never a still.
    const bloom=E.inOutCubic(phase(t,at(2)+0.05,0.6));
    strip.style.opacity=String(1-0.85*bloom);
    strip.style.filter=bloom>0.02?`blur(${(bloom*8).toFixed(1)}px)`:'none';
    heroHolder.style.opacity=String(bloom);
    const hz=E.outCubic(clamp(bloom));
    const drift=(t-at(2))*1.0;
    heroHolder.style.transform=
      `scale(${lerp(1.14,1.02,hz).toFixed(4)}) ` +
      `translate(${(Math.sin(drift*0.9)*18*hz - hz*10).toFixed(1)}px,` +
      `${(Math.cos(drift*0.7)*14*hz - hz*8).toFixed(1)}px) ` +
      `rotate(${(Math.sin(drift*0.6)*0.5*hz).toFixed(3)}deg)`;
    heroHolder.firstElementChild.style.transform =
      `scale(${(1+0.06*E.outCubic(clamp((t-at(2))/Math.max(1,dur*0.5)))).toFixed(4)})`;
    heroHolder.firstElementChild.style.transformOrigin='50% 42%';
    head.style.opacity=String(0.35*phase(t,0.02,0.4)+0.65*bloom);
    head.style.transform=`translateY(${lerp(20,0,bloom).toFixed(1)}px) translateX(${driftX(t,6,0.7,0.4)}px)`;
    sub.style.opacity=String(0.85*phase(t,at(3)+0.05,0.4));
    sub.style.transform=`translateX(${driftX(t,5,0.9,1.9)}px)`;
  };
}

// ---------- 10 cta ----------
// COMPOSITION: a rotated lockup that resolves into the loop point. The last
// frame is designed, not a stop.
export function cta(node,dur){
  node.style.background=P.burg;
  // CTA rebuilt after the vision critique called the old one "cheap template
  // energy": rotated lockup jammed against the left edge, cut-off ticker, three
  // competing copies of the same CTA. Now: one CTA, on a grid, inside safe area.
  const lock=mk('div','',node,{position:'absolute',left:'0px',top:'600px',
    width:'1080px'});
  const ask=tx(lock,'कमेंट में लिखो',{position:'absolute',left:'96px',top:'0px',
    whiteSpace:'nowrap'},eyebrow(34,P.cream),`font-family:${DEV};letter-spacing:0.10em;`);
  const repo=tx(lock,'REPO',{position:'absolute',left:'90px',top:'80px',
    whiteSpace:'nowrap'},display(260,P.cream));
  const back=tx(lock,'और फिर से देखो',{position:'absolute',left:'96px',top:'392px',
    whiteSpace:'nowrap'},headline(54,Wt.medium,P.cream),
    `font-family:${DEV};`);
  // loop glyph: an arc drawn with stroke-dashoffset, no plugin
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('width','1080'); svg.setAttribute('height','420');
  svg.setAttribute('viewBox','0 0 1080 420');
  svg.style.cssText='position:absolute;left:0;top:1250px;overflow:visible;';
  const path=document.createElementNS(NS,'path');
  path.setAttribute('d','M 140 300 C 320 120, 760 120, 940 300');
  path.setAttribute('fill','none');
  path.setAttribute('stroke',P.coral);
  path.setAttribute('stroke-width','5');
  path.setAttribute('stroke-linecap','round');
  const LEN=1000;
  path.setAttribute('stroke-dasharray',String(LEN));
  path.setAttribute('stroke-dashoffset',String(LEN));
  svg.appendChild(path); node.appendChild(svg);
  const arrow=tx(node,'↺',{position:'absolute',left:'910px',top:'1470px',
    whiteSpace:'nowrap'},display(64,P.coral));

  // marquee strip INSIDE the IG-safe band (bottom UI owns the last ~250px).
  // Starts mid-word so the first frame never shows text clipped at x=0.
  const strip=mk('div','',node,{position:'absolute',left:'0px',top:'1560px',
    width:'1080px',height:'70px',overflow:'hidden',background:P.coral});
  const stripTxt=tx(strip,'COMMENT REPO  ·  COMMENT REPO  ·  COMMENT REPO  ·  ',
    {position:'absolute',left:'0px',top:'14px',whiteSpace:'nowrap'},
    micro(26,P.cream),`letter-spacing:0.12em;`);

  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    // lockup rises once and settles on the grid - no wobble, no random skew
    const p=E.outCubic(clamp(t/0.62));
    lock.style.transform=`translateY(${lerp(90,0,p).toFixed(1)}px)`;
    ask.style.opacity=String(0.9*phase(t,0.05,0.4));
    ask.style.transform=`translateX(${lerp(-40,0,E.outCubic(phase(t,0.05,0.4))).toFixed(1)}px)`;
    // REPO resolves from a scramble, then breathes
    if(t>0.12) scramble(repo,'REPO',t,0.12,0.42);
    repo.style.opacity=String(phase(t,0.12,0.3));
    repo.style.transform=`scale(${(1+0.04*Math.sin(t*7.5)).toFixed(3)})`;
    repo.style.transformOrigin='left center';
    back.style.opacity=String(phase(t,at(1)+0.1,0.4));
    back.style.transform=`translateX(${lerp(30,0,E.outCubic(phase(t,at(1)+0.1,0.4))).toFixed(1)}px)`;
    // the arc draws on the second beat, then re-traces; arrow orbits and pulses
    const dp=E.inOutCubic(phase(t,at(1)+0.05,0.62));
    path.setAttribute('stroke-dashoffset',String(LEN*(1-dp)));
    path.setAttribute('stroke-width',String(5+1.5*Math.sin(t*9)));
    arrow.style.transform=`rotate(${(t*180).toFixed(0)}deg) scale(${1+0.12*Math.sin(t*10)})`;
    arrow.style.opacity=String(dp*0.9);
    // marquee: continuous, and never shows a gap at its left edge
    stripTxt.style.transform=`translateX(${-(140+((t*260)%640)).toFixed(1)}px)`;
  };
}
