// scenes_t1x.js - Reel 1, reference-grade motion.
// Motion language taken from the premium references (measured + decoded):
//   * elements ENTER on a diagonal 3D plane (rotateX/rotateZ) and settle flat
//   * after entry the composition keeps PUSHING (scale) - never a frozen hold
//   * layered PARALLAX: ghost/background drifts opposite to the foreground
//   * VERTICAL travel: content scrolls up/down through windows, rows feed upward
//   * one travelling protagonist per scene (cursor / ring / scan / packet / strip)
//   * repeatable text machines (scramble, word-roll, odometer) keep cycling
// No tickers, no progress bar, no HUD, no sine wobble.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed,scramble,wordRoll,odometer} from './engine.js';
import {slots,phase} from './beats.js';

const P={cream:'#F3E7D6', paper:'#FBF6EC', coral:'#E8551F', burg:'#6B1E2E',
         ink:'#1B0D06', sage:'#7A8B6F', gold:'#C9A227'};
const DEV="'NotoDeva',sans-serif";
const loop=(t,p)=>(((t%p)+p)%p)/p;
const tri=(x)=>1-Math.abs(2*x-1);

function img(parent,src,style){
  const im=mk('img','',parent,style); im.src=src; return im;
}
// every text block is clamped to the safe column so zoom can never crop it
const SAFE='max-width:900px;overflow-wrap:anywhere;';
function cap01(node,txt,color){
  const d=mk('div','',node,{position:'absolute',left:'90px',top:'150px',
    fontSize:'17px',fontWeight:500,letterSpacing:'0.30em',textTransform:'uppercase',
    whiteSpace:'nowrap'});
  d.textContent=txt; if(color) d.style.color=color; return d;
}
// diagonal 3D entrance, settles flat; returns progress 0..1
function tiltIn(el,t,t0,d=0.65,rz=-7,rx=16,s0=0.9){
  const p=E.outCubic(clamp((t-t0)/d));
  el.style.transform=`perspective(1400px) rotateX(${lerp(rx,0,p).toFixed(2)}deg) `+
    `rotateZ(${lerp(rz,0,p).toFixed(2)}deg) translateY(${lerp(90,0,p).toFixed(1)}px) `+
    `scale(${lerp(s0,1,p).toFixed(3)})`;
  return p;
}

// ---------- 1 hook ----------
export function hook(node,dur){
  node.style.background=P.cream;
  const ghost=mk('div','',node,{position:'absolute',left:'-40px',top:'1180px',
    fontSize:'300px',fontWeight:900,letterSpacing:'-0.05em',color:'rgba(107,30,46,0.07)',
    whiteSpace:'nowrap',fontFamily:DEV});
  ghost.textContent='एजेंट';
  const eye=cap01(node,'episode 01 · proof',P.burg);
  const line=mk('div','',node,{position:'absolute',left:'90px',top:'430px',
    width:'3px',height:'3px',background:P.coral});
  const dev=mk('div','',node,{position:'absolute',left:'86px',top:'500px',
    fontSize:'132px',fontWeight:700,fontFamily:DEV,lineHeight:'1.06',
    letterSpacing:'-0.02em',color:P.ink,whiteSpace:'nowrap'});
  const roll=mk('div','',node,{position:'absolute',left:'90px',top:'860px',
    fontSize:'96px',fontWeight:900,letterSpacing:'-0.04em',color:P.burg,
    whiteSpace:'nowrap'});
  const pool=['AGENT','STUDIO','SIX SKILLS','CODE','VIDEO'];
  const foot=mk('div','',node,{position:'absolute',left:'90px',bottom:'220px',
    fontSize:'26px',fontWeight:400,color:P.ink,opacity:'0.55',whiteSpace:'nowrap'});
  foot.textContent='manim · motion-canvas · threejs · wgpu · remotion · gsap';
  return (t)=>{
    // diagonal entry on the headline, then the whole block keeps rising
    tiltIn(dev,t,0.05,0.75,-8,18,0.86);
    dev.style.transform+=` translateY(${-t*10}px)`;
    scramble(dev,'एक एजेंट',loop(t,3.2)*3.2,0,0.55);
    // parallax: the giant ghost drifts the opposite way, fast enough to read
    ghost.style.transform=`translateX(${t*90}px) translateY(${-t*40}px)`;
    line.style.width=(260+640*tri(loop(t,2.2)))+'px';
    line.style.transform=`translateY(${t*14}px)`;
    // the word slot keeps cycling for the whole scene, never settles
    const slotIdx=Math.floor((t-0.25)/0.28);
    if(t<0.25){ roll.textContent=''; }
    else { roll.textContent=slotIdx<5?pool[(slotIdx+4)%pool.length]:pool[Math.floor(t*1.3)%pool.length]; }
    const pr=E.outCubic(clamp((t-0.25)/0.4));
    roll.style.transform=`translateY(${lerp(26,0,pr)-t*6}px)`;
    roll.style.opacity=String(0.4+0.6*pr);
    foot.style.opacity=String(0.55*(0.6+0.4*tri(loop(t,1.6))));
    foot.style.transform=`translateX(${-((t*70)%330)}px)`;
    eye.style.opacity=String(clamp(t/0.3));
  };
}

// ---------- 2 code_first ----------
export function code_first(node,dur){
  node.style.background=P.burg;
  const ghost=mk('div','',node,{position:'absolute',left:'-60px',top:'980px',
    fontSize:'430px',fontWeight:900,letterSpacing:'-0.06em',color:'rgba(243,231,214,0.22)',
    whiteSpace:'nowrap',fontFamily:'ui-monospace,Menlo,monospace'});
  ghost.textContent='CODE';
  const eye=cap01(node,'step 01 · code first','#E9C9BD');
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'300px',
    fontSize:'128px',fontWeight:900,letterSpacing:'-0.045em',color:P.cream,
    lineHeight:'0.92',whiteSpace:'nowrap'});
  big.textContent='CODE.';
  const panel=mk('div','',node,{position:'absolute',left:'90px',top:'640px',
    width:'900px',height:'520px',background:P.ink,borderRadius:'14px',
    border:'1px solid rgba(243,231,214,0.18)',overflow:'hidden'});
  [0,1,2].forEach(i=>mk('div','',panel,{position:'absolute',
    left:(26+i*26)+'px',top:'22px',width:'12px',height:'12px',borderRadius:'50%',
    background:['#FF5F57','#FEBC2E','#28C840'][i],opacity:'0.85'}));
  const inner=mk('div','',panel,{position:'absolute',left:'30px',top:'64px',
    right:'20px',bottom:'10px',overflow:'hidden'});
  const txt=mk('div','',inner,{position:'absolute',left:0,top:0,
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'34px',lineHeight:'1.55',
    color:'#D8F0D4',whiteSpace:'pre'});
  const CODE="await agent.write({\n  scene: 'hook',\n  frames: 30 * 56,\n  fps: 30\n});\n\n// render\nfor (frame of frames) {\n  shoot(frame);\n  verify(frame);\n  commit(frame);\n}";
  const curLine=mk('div','',inner,{position:'absolute',left:'-30px',right:'0',
    height:'52px',background:'rgba(232,85,31,0.16)',top:'64px'});
  const cur=mk('div','',panel,{position:'absolute',left:'30px',top:'64px',
    width:'14px',height:'34px',background:P.coral});
  const scan=mk('div','',panel,{position:'absolute',left:'0',right:'0',height:'120px',
    background:`linear-gradient(180deg,transparent,${'rgba(232,85,31,0.45)'},transparent)`,
    top:'0px'});
  const fr=mk('div','',node,{position:'absolute',right:'90px',bottom:'300px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',color:'#E9C9BD',
    letterSpacing:'0.06em'});
  const setFr=odometer(fr,4);
  return (t)=>{
    const p=tiltIn(panel,t,0.02,0.55,-6,16,0.88);
    // continuous push + upward travel: never-zero slope from frame one
    panel.style.transform+=` translateY(${(-t*20).toFixed(1)}px) scale(${lerp(1,1.03,E.outCubic(clamp(t/1.9))).toFixed(3)})`;
    big.style.transform=`translateY(${(-t*26).toFixed(1)}px) translateX(${(-t*8).toFixed(1)}px)`;
    const gP=clamp(t/Math.max(0.6,dur));
    ghost.style.transform=`translateX(${lerp(0,-760,gP).toFixed(1)}px) translateY(${lerp(60,-140,gP).toFixed(1)}px)`;
    txt.textContent=typed(CODE,t,0.04,40);
    const scroll0=Math.max(0,t*1.6-3.2)*40+Math.max(0,t-0.9)*55;
    txt.style.transform=`translateY(${-scroll0}px)`;
    const nl=(txt.textContent.match(/\n/g)||[]).length;
    const last=(txt.textContent.split('\n').pop()||'');
    const visTop=64+nl*52.7-scroll0;
    const curY=Math.min(430,Math.max(64,visTop));
    cur.style.top=curY+'px';
    curLine.style.top=(curY-8)+'px';
    cur.style.left=(30+last.length*19.2)+'px';
    cur.style.opacity=String(Math.floor(t*5)%2?0.25:1);
    setFr(680*loop(t,1.9));
    scan.style.top=lerp(-120,520,loop(t,1.25))+'px';
    scan.style.opacity=String(0.75+0.25*p);
  };
}

// ---------- 3 repo_real ----------
export function repo_real(node,dur){
  node.style.background=P.cream;
  const eye=cap01(node,'step 02 · the real repository',P.burg);
  const card=mk('div','',node,{position:'absolute',left:'90px',top:'330px',
    width:'900px',height:'569px',borderRadius:'18px',overflow:'hidden',
    boxShadow:'0 40px 120px rgba(27,13,6,0.28),0 2px 0 rgba(27,13,6,0.10)',
    border:'1px solid rgba(27,13,6,0.14)',background:'#0D1117'});
  const shot=img(card,'assets/repo_top.png',{position:'absolute',left:0,top:0,width:'100%'});
  const ring=mk('div','',card,{position:'absolute',left:'0px',top:'0px',width:'120px',
    height:'120px',border:`4px solid ${P.coral}`,borderRadius:'12px',opacity:'0'});
  const label=mk('div','',node,{position:'absolute',left:'90px',top:'960px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',color:P.ink,
    whiteSpace:'nowrap'});
  label.textContent='github.com/Hmzbo/animation-skills';
  const cap=mk('div','',node,{position:'absolute',left:'90px',top:'1030px',
    width:'880px',fontSize:'28px',lineHeight:'1.5',color:P.ink,opacity:'0.6'});
  cap.textContent='6 skills · MIT · one repo';
  const sweep=mk('div','',card,{position:'absolute',top:0,bottom:0,width:'260px',
    background:'linear-gradient(100deg,transparent,rgba(255,255,255,0.22),transparent)',
    left:'-280px',pointerEvents:'none'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const u=clamp(t/Math.max(0.5,dur));
    // tilted entrance, then a continuous crop-zoom toward the ring
    const p=tiltIn(card,t,0,0.75,4,14,0.9);
    const z=1+0.18*E.inOutCubic(u);
    card.style.transform+=` scale(${z.toFixed(3)})`;
    card.style.transformOrigin=`${lerp(30,62,u)}% ${lerp(30,26,u)}%`;
    card.style.clipPath=`inset(${lerp(40,0,E.outCubic(phase(t,0,0.7)))}% 0 0 0)`;
    shot.style.transform='none'; // card is exactly the screenshot - no empty strip
    sweep.style.left=lerp(-280,920,E.inOutCubic(loop(t,0.9)))+'px';
    scramble(label,'github.com/Hmzbo/animation-skills',t,at(1)+0.2,0.7);
    label.style.transform=`translateX(${-t*6}px)`;
    const l=loop(t,2.2), lp=Math.min(1,l*1.6);
    ring.style.opacity=String(lp>0?0.9:0);
    ring.style.left=lerp(30,560,E.inOutCubic(lp))+'px';
    ring.style.top=lerp(20,120,E.inOutCubic(lp))+'px';
    cap.style.opacity=String(0.6*phase(t,at(2)+0.3,0.4));
    eye.style.opacity=String(p);
  };
}

// ---------- 4 six_skills ----------
export function six_skills(node,dur){
  node.style.background=P.paper;
  const eye=cap01(node,'step 03 · six skills',P.burg);
  const names=['manim','motion-canvas','threejs','wgpu-shaders','remotion','gsap-motion'];
  const rows=names.map((n,i)=>{
    const y=380+i*190;
    const idx=mk('div','',node,{position:'absolute',left:'90px',top:(y)+'px',
      fontFamily:'ui-monospace,Menlo,monospace',fontSize:'26px',color:P.coral});
    idx.textContent='0'+(i+1);
    const lab=mk('div','',node,{position:'absolute',left:'190px',top:(y-26)+'px',
      fontSize:'64px',fontWeight:600,letterSpacing:'-0.02em',color:P.ink,
      whiteSpace:'nowrap'});
    lab.textContent=n;
    const rule=mk('div','',wrap,{position:'absolute',left:'90px',top:(y+94)+'px',
      height:'2px',width:'0px',background:'rgba(27,13,6,0.16)'});
    return {lab,rule,idx,n,i};
  });
  const scan=mk('div','',node,{position:'absolute',left:'72px',width:'936px',
    height:'90px',background:`linear-gradient(180deg,transparent,${'rgba(232,85,31,0.12)'},transparent)`,
    top:'300px'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    rows.forEach((r,i)=>{
      const p=phase(t,at(0)+i*0.16,0.45);
      // vertical reveal, then the row keeps feeding upward at its own speed (parallax)
      const drift=-t*(3+i*1.2);
      r.lab.style.opacity=String(0.25+0.75*p);
      r.lab.style.transform=`translateY(${lerp(34,0,E.outCubic(p))+drift}px)`;
      r.idx.style.transform=`translateY(${drift*1.6}px)`;
      r.idx.style.opacity=String(0.4+0.5*p);
      r.rule.style.width=lerp(0,900,E.outCubic(p))+'px';
      r.rule.style.transform=`translateY(${drift}px)`;
    });
    scan.style.top=lerp(300,1500,loop(t,1.9))+'px';
    eye.style.opacity=String(clamp(t/0.4));
  };
}

// ---------- 5 tree_real ----------
export function tree_real(node,dur){
  node.style.background=P.burg;
  const eye=cap01(node,'step 04 · the tree','#E9C9BD');
  const win=mk('div','',node,{position:'absolute',left:'90px',top:'380px',
    width:'900px',height:'620px',borderRadius:'16px',overflow:'hidden',
    background:'#0D1117',border:'1px solid rgba(243,231,214,0.20)'});
  const inner=mk('div','',win,{position:'absolute',left:0,top:0,width:'100%'});
  const treeImg=img(inner,'assets/repo_tree.png',{position:'absolute',left:0,top:0,width:'100%'});
  const fileRows=['skills/','  oss/','    SKILL.md','    references/'];
  fileRows.forEach((f,i)=>{
    const r=mk('div','',inner,{position:'absolute',left:'28px',top:(590+i*56)+'px',
      fontFamily:'ui-monospace,Menlo,monospace',fontSize:'28px',
      color:i? '#9FB6A8':'#D8D2C4',whiteSpace:'pre'});
    r.textContent=f;
  });
  const mask=mk('div','',node,{position:'absolute',left:'90px',top:'380px',
    width:'900px',height:'620px',background:P.burg,pointerEvents:'none'});
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'1120px',
    fontSize:'96px',fontWeight:900,color:P.cream,letterSpacing:'-0.035em',
    whiteSpace:'nowrap'});
  big.textContent='REAL FILES.';
  const cap=mk('div','',node,{position:'absolute',left:'90px',top:'1260px',
    fontSize:'26px',color:'#E9C9BD',opacity:'0.8',whiteSpace:'nowrap'});
  cap.textContent='skills/oss · source-available · proprietary-free';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const p=tiltIn(win,t,0,0.5,-6,18,0.86);
    win.style.transform+=` translateY(${(-t*26).toFixed(1)}px) scale(${lerp(1,1.03,E.outCubic(clamp(t/1.9))).toFixed(3)})`;
    const m=E.inOutCubic(phase(t,0.15,Math.max(0.8,dur*0.5)));
    mask.style.clipPath=`inset(${50-m*50}% 0 ${50-m*50}% 0)`;
    mask.style.opacity=String(1-clamp(m*1.15));
    mask.style.transform=win.style.transform;
    treeImg.style.transform='none';
    inner.style.transform=`translateY(${(-t*78).toFixed(1)}px)`; // content scrolls up continuously
    scramble(big,'REAL FILES.',loop(t,1.9)*1.9,0,0.5);
    big.style.transform=`translateX(${(-t*32).toFixed(1)}px) translateY(${(-t*16).toFixed(1)}px)`;
    cap.style.opacity=String(0.8*(0.5+0.5*tri(loop(t,1.1))));
    cap.style.transform=`translateX(${(-t*20).toFixed(1)}px)`;
    eye.style.opacity=String(p);
  };
}

// ---------- 6 pipeline ----------
export function pipeline(node,dur){
  node.style.background=P.cream;
  const eye=cap01(node,'step 05 · the machine',P.burg);
  const nodes=[{x:170,y:700,label:'CODE'},{x:540,y:980,label:'FRAMES'},{x:170,y:1260,label:'MP4'}];
  const boxes=nodes.map((n,i)=>{
    const b=mk('div','',node,{position:'absolute',left:(n.x-150)+'px',top:(n.y-60)+'px',
      width:'300px',height:'120px',borderRadius:'12px',background:i==1?P.coral:P.ink,
      display:'flex',alignItems:'center',justifyContent:'center',
      color:P.cream,fontSize:'34px',fontWeight:700,letterSpacing:'0.14em'});
    b.textContent=n.label;
    return b;
  });
  const count=mk('div','',node,{position:'absolute',left:'50%',top:'1093px',
    transform:'translateX(-50%)',fontFamily:'ui-monospace,Menlo,monospace',
    fontSize:'56px',fontWeight:700,color:P.ink,letterSpacing:'0.02em'});
  const setCount=odometer(count,4);
  const l1=mk('div','',node,{position:'absolute',left:'320px',top:'880px',
    width:'0px',height:'3px',background:P.burg,transform:'rotate(25deg)',transformOrigin:'0 0'});
  const l2=mk('div','',node,{position:'absolute',left:'320px',top:'880px',
    width:'0px',height:'3px',background:P.burg,transform:'rotate(115deg)',transformOrigin:'0 0'});
  const loopLine=mk('div','',node,{position:'absolute',left:'320px',top:'1180px',
    width:'0px',height:'3px',background:P.coral});
  const flow=mk('div','',node,{position:'absolute',left:'170px',top:'700px',
    width:'18px',height:'18px',borderRadius:'50%',background:P.coral});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    boxes.forEach((b,i)=>{
      const p=phase(t,at(i),0.35);
      b.style.opacity=String((0.35+0.65*p)*(0.86+0.14*tri(loop(t+i*0.4,1.2))));
      const enter=E.outCubic(p);
      // diagonal entrance, then the whole block keeps travelling upward
      b.style.transform=`perspective(900px) rotateX(${lerp(24,0,enter).toFixed(2)}deg) rotateZ(${lerp(-6,0,enter).toFixed(2)}deg) translateY(${(lerp(60,0,enter)-t*(30+i*8)).toFixed(1)}px) scale(${(1+0.05*tri(loop(t+i*0.5,1.4))).toFixed(3)})`;
    });
    l1.style.width=lerp(0,260,E.outCubic(phase(t,at(1),0.3)))+'px';
    l2.style.width=lerp(0,360,E.outCubic(phase(t,at(1)+0.15,0.3)))+'px';
    l1.style.opacity=l2.style.opacity=String(0.5+0.5*tri(loop(t,0.9)));
    loopLine.style.width=lerp(0,340,E.outCubic(phase(t,at(2),0.4)))+'px';
    loopLine.style.transform=`translateY(${18*Math.sin(t*3)}px)`;
    setCount(1797*tri(loop(t,3.4)));
    // closed triangular circuit: the packet never dwells
    const f2=loop(t,2.2)*3;
    const k=Math.floor(f2)%3, g=f2-Math.floor(f2);
    const legs=[[170,700],[540,980],[170,1260]];
    const a=legs[k], b2=legs[(k+1)%3];
    flow.style.left=lerp(a[0],b2[0],g)+'px';
    flow.style.top=(lerp(a[1],b2[1],g)-t*7.5).toFixed(1)+'px';
    flow.style.width=flow.style.height=(26+10*tri(loop(t,0.7))).toFixed(0)+'px';
    flow.style.boxShadow=`0 0 ${(26+20*tri(loop(t,0.7))).toFixed(0)}px rgba(232,85,31,0.8)`;
    eye.style.opacity=String(clamp(t/0.4));
  };
}

// ---------- 7 terminal_real ----------
export function terminal_real(node,dur){
  node.style.background=P.ink;
  const eye=cap01(node,'step 06 · the command','#B9AFA0');
  const win=mk('div','',node,{position:'absolute',left:'56px',top:'286px',
    width:'968px',height:'980px',background:'#0B0907',borderRadius:'14px',
    border:'1px solid rgba(243,231,214,0.16)',overflow:'hidden'});
  [0,1,2].forEach(i=>mk('div','',win,{position:'absolute',
    left:(26+i*26)+'px',top:'22px',width:'12px',height:'12px',borderRadius:'50%',
    background:['#FF5F57','#FEBC2E','#28C840'][i],opacity:'0.85'}));
  const body=mk('div','',win,{position:'absolute',left:'28px',top:'60px',
    right:'24px',bottom:'16px',overflow:'hidden'});
  const txt=mk('div','',body,{position:'absolute',left:0,top:0,
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',lineHeight:'1.62',
    color:'#EDE8DC',whiteSpace:'pre'});
  const cur=mk('div','',body,{position:'absolute',left:'0px',top:'0px',
    width:'17px',height:'38px',background:P.coral});
  const railBg=mk('div','',win,{position:'absolute',right:'0px',top:'0px',width:'12px',
    bottom:'0px',background:'rgba(243,231,214,0.10)'});
  const rail=mk('div','',win,{position:'absolute',right:'0px',top:'0px',width:'12px',
    height:'0px',background:P.coral});
  const L1="$ npx skills add Hmzbo/animation-skills -l";
  const L2="\n◇  Source: https://github.com/Hmzbo/animation-skills.git\n◇  Repository cloned\n◇  Found 6 skills\n◇  Available Skills\n\n   manim\n   motion-canvas\n   threejs\n   wgpu-shaders\n   remotion\n   gsap-motion";
  const spin=mk('div','',win,{position:'absolute',right:'30px',bottom:'22px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'56px',color:P.coral});
  const glow=mk('div','',win,{position:'absolute',left:0,right:0,height:'300px',
    background:'linear-gradient(180deg,transparent,rgba(232,85,31,0.34),transparent)',
    top:'0px'});
  const capTxt=mk('div','',node,{position:'absolute',left:'56px',top:'1310px',
    width:'968px',fontSize:'30px',lineHeight:'1.5',color:P.cream,opacity:'0.85'});
  capTxt.textContent='ek hi repo… chhe skills… sab code se.';
  const CW=18; // monospace advance at 30px
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const p0=tiltIn(win,t,0,0.5,-6,20,0.84);
    // never-zero slope: continuous upward drift under a front-loaded push
    const push=E.outCubic(clamp(t/Math.max(dur,1e-3)));
    win.style.transform+=` translateY(${(-t*14).toFixed(1)}px) scale(${lerp(1,1.04,push).toFixed(3)})`;
    // live terminal: text streams fast, cursor rides the line
    const p1=typed(L1,t,0,48);
    const p2=t>at(1)?typed(L2,t-at(1),0,60):'';
    txt.textContent=p1+p2;
    const lastN=(p1+p2).length;
    const lineN=(p1+p2).split('\n').length-1;
    const colN=lastN-((p1+p2).lastIndexOf('\n')+1);
    cur.style.left=(Math.min(50,colN)*CW)+'px';
    cur.style.top=(lineN*48.6+6)+'px';
    cur.style.opacity=String(Math.floor(t*7)%2?0.9:0.15);
    const scroll=Math.max(0,lineN-11)*48.6; // output keeps scrolling up
    txt.style.transform=`translateY(${-scroll}px)`;
    rail.style.height=(980*E.outCubic(clamp(t/Math.max(dur,1e-3)))).toFixed(0)+'px';
    spin.textContent=['◇','◈','◆','◈'][Math.floor(t*6)%4];
    spin.style.transform=`rotate(${t*160}deg)`;
    glow.style.top=lerp(-300,980,loop(t,1.1))+'px';
    capTxt.style.opacity=String(0.85*phase(t,at(3),0.35));
    eye.style.opacity=String(p0);
  };
}

// ---------- 8 numbers ----------
export function numbers(node,dur){
  node.style.background=P.paper;
  const eye=cap01(node,'step 07 · the numbers',P.burg);
  const cells=[
    {v:'6',lab:'SKILLS',x:110,y:560},
    {v:'1',lab:'REPO',x:110,y:1060},
    {v:'1797',lab:'FRAMES RENDERED',x:590,y:560},
    {v:'909',lab:'STILLS ≤ 0.9s',x:590,y:1060},
  ];
  const made=cells.map(c=>{
    const n=mk('div','',node,{position:'absolute',left:c.x+'px',top:c.y+'px',
      fontFamily:'ui-monospace,Menlo,monospace',fontSize:'108px',fontWeight:700,
      color:P.ink,lineHeight:'1',whiteSpace:'nowrap'});
    const set=odometer(n,Math.max(1,c.v.length));
    const lab=mk('div','',node,{position:'absolute',left:(c.x+4)+'px',top:(c.y+150)+'px',
      fontSize:'20px',fontWeight:500,letterSpacing:'0.24em',color:P.ink,
      opacity:'0.55',whiteSpace:'nowrap'});
    lab.textContent=c.lab;
    const rule=mk('div','',node,{position:'absolute',left:c.x+'px',top:(c.y+120)+'px',
      width:'3px',height:'0px',background:P.coral});
    return {c,set,rule,n};
  });
  return (t)=>{
    made.forEach((m,i)=>{
      const p=phase(t,0.2+i*0.22,0.6);
      const cyc=0.55+0.45*tri(loop(t+i*0.7,3.2));
      m.set(+m.c.v*E.outCubic(p)*cyc);
      m.rule.style.height=(200*tri(loop(t+i*0.4,2.4)))+'px';
      // vertical parallax drift, each cell at its own speed
      m.n.style.transform=`translateY(${-t*(2+i*1.5)}px)`;
    });
    eye.style.opacity=String(clamp(t/0.4));
  };
}

// ---------- 9 render_truth ----------
export function render_truth(node,dur){
  node.style.background=P.burg;
  const eye=cap01(node,'step 08 · the render','#E9C9BD');
  const strip=mk('div','',node,{position:'absolute',left:'0',top:'500px',
    width:'2000px',height:'560px',display:'flex',gap:'24px'});
  const frames=[1,2,3,4].map(i=>img(strip,`assets/self_frame_${i}.png`,
    {width:'480px',height:'854px',borderRadius:'12px',objectFit:'cover',
     border:'1px solid rgba(243,231,214,0.25)'}));
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'1300px',
    fontSize:'88px',fontWeight:900,color:P.cream,letterSpacing:'-0.035em',
    lineHeight:'0.95',whiteSpace:'pre-line'});
  big.textContent='SAME CODE.\nREAL FRAMES.';
  return (t)=>{
    const u=clamp(t/Math.max(0.5,dur));
    strip.style.transform=`translateX(${-loop(t,5)*760}px) translateY(${lerp(40,-40,E.inOutCubic(u))}px)`;
    scramble(big,'SAME CODE.\nREAL FRAMES.',loop(t,2.2)*2.2,0,0.55);
    frames.forEach((f,i)=>{
      f.style.transform=`translateY(${-loop(t+i*0.35,3)*130}px) scale(${(1+0.02*Math.sin(t*2+i)).toFixed(4)})`;
    });
    eye.style.opacity=String(clamp(t/0.4));
  };
}

// ---------- 10 cta ----------
export function cta(node,dur){
  node.style.background=P.cream;
  const wrap=mk('div','',node,{position:'absolute',left:0,top:0,width:'100%',height:'100%'});
  const big1=mk('div','',wrap,{position:'absolute',left:'86px',top:'520px',
    fontSize:'104px',fontWeight:300,letterSpacing:'-0.028em',color:P.ink,
    whiteSpace:'nowrap'});
  big1.textContent='COMMENT';
  const big2=mk('div','',wrap,{position:'absolute',left:'86px',top:'650px',
    fontSize:'150px',fontWeight:900,letterSpacing:'-0.045em',color:P.burg,
    whiteSpace:'nowrap'});
  big2.textContent='REPO';
  const sub=mk('div','',wrap,{position:'absolute',left:'90px',top:'900px',
    whiteSpace:'nowrap'});
  sub.setAttribute('style', sub.getAttribute('style')+caption(30,Wt.book,P.ink)+'opacity:0.62;');
  sub.textContent='→ poora repo link mil jayega';
  const save=mk('div','',wrap,{position:'absolute',left:'90px',top:'1010px',
    whiteSpace:'nowrap'});
  save.setAttribute('style', save.getAttribute('style')+eyebrow(17,P.ink)+'opacity:0.5;');
  save.textContent='SAVE THIS · ONE REEL · ONE REPO';
  const rule=mk('div','',node,{position:'absolute',left:'90px',top:'1120px',
    width:'900px',height:'4px',background:P.coral,transformOrigin:'0 50%'});
  const loopTxt=mk('div','',wrap,{position:'absolute',left:'90px',bottom:'200px',
    whiteSpace:'nowrap'});
  loopTxt.setAttribute('style', loopTxt.getAttribute('style')+caption(24,Wt.book,P.ink)+'opacity:0.52;');
  loopTxt.textContent='phir wahi sawaal… ek agent, kya bana sakta hai?';
  return (t)=>{
    const p1=tiltIn(big1,t,0.02,0.6,-6,14,0.9);
    const p2=tiltIn(big2,t,0.18,0.6,-8,16,0.88);
    big1.style.opacity=String(p1);
    big2.style.opacity=String(p2);
    // the two headline lines keep drifting apart + the big word keeps growing
    // whole block pans up steadily: every edge in the frame moves
    wrap.style.transform=`translateY(${(-t*34).toFixed(1)}px)`;
    big1.style.transform+=` translateY(${-t*10}px)`;
    big2.style.transform+=` scale(${lerp(1,1.06,clamp(t/Math.max(dur,1e-3))).toFixed(3)}) translateY(${t*8}px)`;
    sub.style.opacity=String(0.6*phase(t,0.5,0.3));
    save.style.opacity=String(0.45*phase(t,0.8,0.3));
    // the rule breathes in height (up-down), never a frozen bar
    rule.style.height=(4+22*((t*0.9)%1)).toFixed(1)+'px';
    rule.style.transform=`scaleX(${0.35+0.65*((t*0.55)%1)})`;
    loopTxt.style.transform=`translateX(${-((t*220)%640)}px)`;
  };
}
