// scenes_t1x.js - Reel 1 REBUILT from scratch.
// Editorial warmth palette (cream / coral / burgundy / ink), real proof assets,
// reference text machines (scramble, wordRoll, odometer, glide), continuous
// motion with no bounce. Every scene has its own visual concept.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed,scramble,wordRoll,odometer,glide} from './engine.js';
import {slots,phase} from './beats.js';

const P={cream:'#F3E7D6', paper:'#FBF6EC', coral:'#E8551F', burg:'#6B1E2E',
         ink:'#1B0D06', sage:'#7A8B6F', gold:'#C9A227'};
const DEV="'NotoDeva',sans-serif";

function img(parent,src,style){
  const im=mk('img','',parent,style); im.src=src; return im;
}
function cap01(node,txt){ // small tracked label
  const d=mk('div','',node,{position:'absolute',left:'90px',top:'150px',
    fontSize:'17px',fontWeight:500,letterSpacing:'0.30em',textTransform:'uppercase',
    whiteSpace:'nowrap'});
  d.textContent=txt; return d;
}

// ---------- 1 hook - "एक एजेंट" decodes, a word-roll names the studio ----------
export function hook(node,dur){
  node.style.background=P.cream;
  const eye=cap01(node,'episode 01 · proof');
  eye.style.color=P.burg;
  const line=mk('div','',node,{position:'absolute',left:'90px',top:'430px',
    width:'900px',height:'3px',background:P.coral});
  const dev=mk('div','',node,{position:'absolute',left:'86px',top:'500px',
    fontSize:'168px',fontWeight:700,fontFamily:DEV,lineHeight:'1.05',
    color:P.ink,whiteSpace:'nowrap'});
  const roll=mk('div','',node,{position:'absolute',left:'90px',top:'860px',
    fontSize:'96px',fontWeight:900,letterSpacing:'-0.04em',color:P.burg,
    whiteSpace:'nowrap'});
  const pool=['AGENT','STUDIO','SIX SKILLS','CODE','VIDEO'];
  const foot=mk('div','',node,{position:'absolute',left:'90px',bottom:'220px',
    fontSize:'26px',fontWeight:400,color:P.ink,opacity:'0.55',whiteSpace:'nowrap'});
  foot.textContent='manim · motion-canvas · threejs · wgpu · remotion · gsap';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    scramble(dev,'एक एजेंट',t,0,0.55);
    line.style.width=lerp(0,900,E.outCubic(phase(t,0.1,0.5)))+'px';
    wordRoll(roll,'VIDEO',pool,t,0.25,0.12);
    roll.style.transform=`translateY(${lerp(26,0,E.outCubic(phase(t,0.25,0.4)))}px)`;
    foot.style.opacity=String(0.55*phase(t,at(2),0.4));
  };
}

// ---------- 2 code_first - the agent writes code, a real mono block types ----------
export function code_first(node,dur){
  node.style.background=P.burg;
  // huge ghost word drifting behind everything - the frame is never empty
  const ghost=mk('div','',node,{position:'absolute',left:'-60px',top:'980px',
    fontSize:'430px',fontWeight:900,letterSpacing:'-0.06em',color:'rgba(243,231,214,0.10)',
    whiteSpace:'nowrap',fontFamily:'ui-monospace,Menlo,monospace'});
  ghost.textContent='CODE';
  const eye=cap01(node,'step 01 · code first');
  eye.style.color='#E9C9BD';
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'300px',
    fontSize:'150px',fontWeight:900,letterSpacing:'-0.05em',color:P.cream,
    lineHeight:'0.9',whiteSpace:'nowrap'});
  big.textContent='CODE.';
  const panel=mk('div','',node,{position:'absolute',left:'90px',top:'640px',
    width:'900px',height:'520px',background:P.ink,borderRadius:'14px',
    border:'1px solid rgba(243,231,214,0.18)',overflow:'hidden'});
  const dots=[0,1,2].map(i=>mk('div','',panel,{position:'absolute',
    left:(26+i*26)+'px',top:'22px',width:'12px',height:'12px',borderRadius:'50%',
    background:['#FF5F57','#FEBC2E','#28C840'][i],opacity:'0.85'}));
  const txt=mk('div','',panel,{position:'absolute',left:'30px',top:'64px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'27px',lineHeight:'1.7',
    color:'#C9E4C5',whiteSpace:'pre'});
  const CODE="await agent.write({\n  scene: 'hook',\n  frames: 30 * 56,\n  fps: 30\n});";
  const cur=mk('div','',panel,{position:'absolute',left:'30px',top:'64px',
    width:'14px',height:'34px',background:P.coral});
  // a scan glow crosses the panel for the whole scene - the panel never rests
  const scan=mk('div','',panel,{position:'absolute',left:'0',right:'0',height:'120px',
    background:`linear-gradient(180deg,transparent,${'rgba(232,85,31,0.10)'},transparent)`,
    top:'0px'});
  const fr=mk('div','',node,{position:'absolute',right:'90px',bottom:'300px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',color:'#E9C9BD',
    letterSpacing:'0.06em'});
  const setFr=odometer(fr,4);
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    ghost.style.transform=`translateX(${lerp(0,-420,clamp(t/Math.max(0.6,dur)))}px) translateY(${lerp(60,0,clamp(t/Math.max(0.6,dur)))}px)`;
    txt.textContent=typed(CODE,t,0.2,15);
    const nl=(txt.textContent.match(/\n/g)||[]).length;
    const last=(txt.textContent.split('\n').pop()||'');
    cur.style.top=(64+nl*46)+'px';
    cur.style.left=(30+last.length*15.3)+'px';
    cur.style.opacity=String(Math.floor(t*4)%2?0.2:1);
    const fp=clamp((t-at(1))/Math.max(0.4,dur-at(1)));
    setFr(680*E.outCubic(fp));
    fr.style.opacity=String(0.75*phase(t,at(1),0.25));
    scan.style.top=lerp(-120,520,E.inOutCubic(clamp(t/Math.max(0.6,dur))))+'px';
    panel.style.transform=`translateY(${lerp(12,-12,clamp(t/Math.max(0.6,dur)))}px)`;
  };
}

// ---------- 3 repo_real - the real GitHub screenshot, parallax card ----------
export function repo_real(node,dur){
  node.style.background=P.cream;
  const eye=cap01(node,'step 02 · the real repository');
  eye.style.color=P.burg;
  const card=mk('div','',node,{position:'absolute',left:'90px',top:'330px',
    width:'900px',height:'1100px',borderRadius:'18px',overflow:'hidden',
    boxShadow:'0 40px 120px rgba(27,13,6,0.28),0 2px 0 rgba(27,13,6,0.10)',
    border:'1px solid rgba(27,13,6,0.14)',background:'#0D1117'});
  img(card,'assets/repo_top.png',{position:'absolute',left:0,top:0,width:'100%'});
  const ring=mk('div','',card,{position:'absolute',left:'0px',top:'0px',width:'120px',
    height:'120px',border:`4px solid ${P.coral}`,borderRadius:'12px',opacity:'0'});
  const label=mk('div','',node,{position:'absolute',left:'90px',top:'1480px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',color:P.ink,
    whiteSpace:'nowrap'});
  label.textContent='github.com/Hmzbo/animation-skills';
  const cap=mk('div','',node,{position:'absolute',left:'90px',top:'1550px',
    width:'880px',fontSize:'28px',lineHeight:'1.5',color:P.ink,opacity:'0.6'});
  cap.textContent='6 skills · MIT · one repo';
  // specular sweep across the card - continuous, not a one-shot
  const sweep=mk('div','',card,{position:'absolute',top:0,bottom:0,width:'260px',
    background:'linear-gradient(100deg,transparent,rgba(255,255,255,0.22),transparent)',
    left:'-280px',pointerEvents:'none'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const u=clamp(t/Math.max(0.5,dur));
    card.style.transform=`rotate(${lerp(-1.4,0,E.inOutCubic(u))}deg) translateY(${lerp(30,0,E.outCubic(u))}px) scale(${1+0.035*u})`;
    card.style.clipPath=`inset(${lerp(46,0,E.outCubic(phase(t,0,0.7)))}% 0 0 0)`;
    sweep.style.left=lerp(-280,920,E.inOutCubic(clamp((t*1.6)%1)))+'px';
    scramble(label,'github.com/Hmzbo/animation-skills',t,at(1)+0.2,0.7);
    const rp=phase(t,at(2)-0.6,Math.max(0.5,dur-at(2)+0.6));
    ring.style.opacity=String(rp>0?1:0);
    ring.style.left=lerp(30,560,E.inOutCubic(rp))+'px';
    ring.style.top=lerp(20,120,E.inOutCubic(rp))+'px';
    cap.style.opacity=String(0.6*phase(t,at(2)+0.3,0.4));
  };
}

// ---------- 4 six_skills - six rows roll in, a scan bar sweeps ----------
export function six_skills(node,dur){
  node.style.background=P.paper;
  const eye=cap01(node,'step 03 · six skills');
  eye.style.color=P.burg;
  const names=['manim','motion-canvas','threejs','wgpu-shaders','remotion','gsap-motion'];
  const rows=names.map((n,i)=>{
    const y=380+i*190;
    const idx=mk('div','',node,{position:'absolute',left:'90px',top:(y)+'px',
      fontFamily:'ui-monospace,Menlo,monospace',fontSize:'26px',color:P.coral});
    idx.textContent='0'+(i+1);
    const lab=mk('div','',node,{position:'absolute',left:'190px',top:(y-26)+'px',
      fontSize:'64px',fontWeight:600,letterSpacing:'-0.02em',color:P.ink,
      whiteSpace:'nowrap'});
    const rule=mk('div','',node,{position:'absolute',left:'90px',top:(y+94)+'px',
      height:'2px',width:'0px',background:'rgba(27,13,6,0.16)'});
    return {lab,rule,idx,n};
  });
  const scan=mk('div','',node,{position:'absolute',left:'72px',width:'936px',
    height:'90px',background:`linear-gradient(180deg,transparent,${'rgba(232,85,31,0.10)'},transparent)`,
    top:'300px'});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    rows.forEach((r,i)=>{
      const p=phase(t,at(0)+i*0.16,0.45);
      r.lab.style.opacity=String(p);
      r.lab.style.transform=`translateY(${lerp(30,0,E.outCubic(p))}px)`;
      r.rule.style.width=lerp(0,900,E.outCubic(p))+'px';
      r.idx.style.opacity=String(p*0.9);
    });
    const su=phase(t,at(0),Math.max(0.8,dur-at(0)-0.3));
    scan.style.top=lerp(300,1500,E.inOutCubic(su))+'px';
  };
}

// ---------- 5 tree_real - real file tree screenshot, mask reveal ----------
export function tree_real(node,dur){
  node.style.background=P.burg;
  const eye=cap01(node,'step 04 · the tree');
  eye.style.color='#E9C9BD';
  const win=mk('div','',node,{position:'absolute',left:'90px',top:'380px',
    width:'900px',height:'1050px',borderRadius:'16px',overflow:'hidden',
    background:'#0D1117',border:'1px solid rgba(243,231,214,0.20)'});
  img(win,'assets/repo_tree.png',{position:'absolute',left:0,top:0,width:'100%'});
  const mask=mk('div','',node,{position:'absolute',left:'90px',top:'380px',
    width:'900px',height:'1050px',background:P.burg,pointerEvents:'none'});
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'1520px',
    fontSize:'110px',fontWeight:900,color:P.cream,letterSpacing:'-0.04em',
    whiteSpace:'nowrap'});
  big.textContent='REAL FILES.';
  const cap=mk('div','',node,{position:'absolute',left:'90px',top:'1650px',
    fontSize:'26px',color:'#E9C9BD',opacity:'0.8',whiteSpace:'nowrap'});
  cap.textContent='skills/oss · source-available · proprietary-free';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const p=E.inOutCubic(phase(t,0.15,Math.max(0.8,dur*0.5)));
    mask.style.clipPath=`inset(${50-p*50}% 0 ${50-p*50}% 0)`;
    mask.style.opacity=String(1-clamp(p*1.15));
    scramble(big,'REAL FILES.',t,at(2),0.5);
    cap.style.opacity=String(0.8*phase(t,at(2)+0.2,0.35));
  };
}

// ---------- 6 pipeline - CODE → FRAMES → MP4, odometer counts frames ----------
export function pipeline(node,dur){
  node.style.background=P.cream;
  const eye=cap01(node,'step 05 · the machine');
  eye.style.color=P.burg;
  const nodes=[
    {x:170,y:700,label:'CODE'},
    {x:540,y:980,label:'FRAMES'},
    {x:170,y:1260,label:'MP4'},
  ];
  const boxes=nodes.map((n,i)=>{
    const b=mk('div','',node,{position:'absolute',left:(n.x-150)+'px',top:(n.y-60)+'px',
      width:'300px',height:'120px',borderRadius:'12px',background:i==1?P.coral:P.ink,
      display:'flex',alignItems:'center',justifyContent:'center',
      color:i==1?P.cream:P.cream,fontSize:'34px',fontWeight:700,letterSpacing:'0.14em'});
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
  const loop=mk('div','',node,{position:'absolute',left:'320px',top:'1180px',
    width:'0px',height:'3px',background:P.coral});
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    boxes.forEach((b,i)=>{
      const p=phase(t,at(i),0.35);
      b.style.opacity=String(p);
      b.style.transform=`scale(${lerp(0.86,1,E.outCubic(p))})`;
    });
    l1.style.width=lerp(0,260,E.outCubic(phase(t,at(1),0.3)))+'px';
    l2.style.width=lerp(0,360,E.outCubic(phase(t,at(1)+0.15,0.3)))+'px';
    loop.style.width=lerp(0,340,E.outCubic(phase(t,at(2),0.4)))+'px';
    const fp=clamp((t-at(1))/Math.max(0.4,dur-at(1)));
    setCount(1797*E.outCubic(fp));
  };
}

// ---------- 7 terminal_real - a real terminal session ----------
export function terminal_real(node,dur){
  node.style.background=P.ink;
  const eye=cap01(node,'step 06 · the command');
  eye.style.color='#B9AFA0';
  const win=mk('div','',node,{position:'absolute',left:'90px',top:'320px',
    width:'900px',height:'640px',background:'#0B0907',borderRadius:'14px',
    border:'1px solid rgba(243,231,214,0.16)',overflow:'hidden'});
  const dots=[0,1,2].map(i=>mk('div','',win,{position:'absolute',
    left:(26+i*26)+'px',top:'22px',width:'12px',height:'12px',borderRadius:'50%',
    background:['#FF5F57','#FEBC2E','#28C840'][i],opacity:'0.85'}));
  const txt=mk('div','',win,{position:'absolute',left:'28px',top:'60px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'25px',lineHeight:'1.62',
    color:'#D8D2C4',whiteSpace:'pre'});
  const L1="$ npx skills add Hmzbo/animation-skills -l";
  const L2="\n◇  Source: https://github.com/Hmzbo/animation-skills.git\n◇  Repository cloned\n◇  Found 6 skills\n◇  Available Skills\n\n   manim\n   motion-canvas\n   threejs\n   wgpu-shaders\n   remotion\n   gsap-motion";
  const capTxt=mk('div','',node,{position:'absolute',left:'90px',top:'1040px',
    width:'900px',fontSize:'30px',lineHeight:'1.5',color:P.cream,opacity:'0.85'});
  capTxt.textContent='ek hi repo… chhe skills… sab code se.';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const p1=typed(L1,t,at(0),40);
    const p2=t>at(1)?typed(L2,t,at(1),55):'';
    txt.textContent=p1+p2;
    capTxt.style.opacity=String(0.85*phase(t,at(3),0.35));
  };
}

// ---------- 8 numbers - only verified figures, odometers ----------
export function numbers(node,dur){
  node.style.background=P.paper;
  const eye=cap01(node,'step 07 · the numbers');
  eye.style.color=P.burg;
  const cells=[
    {v:'6',suf:'',lab:'SKILLS',x:110,y:560},
    {v:'1',suf:'',lab:'REPO',x:110,y:1060},
    {v:'1797',suf:'',lab:'FRAMES RENDERED',x:590,y:560},
    {v:'909',suf:'',lab:'STILLS ≤ 0.9s',x:590,y:1060},
  ];
  const made=cells.map(c=>{
    const n=mk('div','',node,{position:'absolute',left:c.x+'px',top:c.y+'px',
      fontFamily:'ui-monospace,Menlo,monospace',fontSize:'120px',fontWeight:700,
      color:P.ink,lineHeight:'1',whiteSpace:'nowrap'});
    const set=odometer(n,Math.max(1,c.v.length));
    const lab=mk('div','',node,{position:'absolute',left:(c.x+4)+'px',top:(c.y+150)+'px',
      fontSize:'20px',fontWeight:500,letterSpacing:'0.24em',color:P.ink,
      opacity:'0.55',whiteSpace:'nowrap'});
    lab.textContent=c.lab;
    const rule=mk('div','',node,{position:'absolute',left:c.x+'px',top:(c.y+120)+'px',
      height:'3px',width:'0px',background:P.coral});
    return {c,set,rule};
  });
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    made.forEach((m,i)=>{
      const p=phase(t,at(Math.min(i,3))*0.6+i*0.22,0.6);
      m.set(+m.c.v*E.outCubic(p));
      m.rule.style.width=lerp(0,260,E.outCubic(p))+'px';
    });
  };
}

// ---------- 9 render_truth - real frames from the render itself ----------
export function render_truth(node,dur){
  node.style.background=P.burg;
  const eye=cap01(node,'step 08 · the render');
  eye.style.color='#E9C9BD';
  const strip=mk('div','',node,{position:'absolute',left:'0',top:'500px',
    width:'2000px',height:'560px',display:'flex',gap:'24px'});
  const frames=[1,2,3,4].map(i=>img(strip,`assets/self_frame_${i}.png`,
    {width:'480px',height:'854px',borderRadius:'12px',objectFit:'cover',
     border:'1px solid rgba(243,231,214,0.25)'}));
  const big=mk('div','',node,{position:'absolute',left:'86px',top:'1300px',
    fontSize:'100px',fontWeight:900,color:P.cream,letterSpacing:'-0.04em',
    lineHeight:'0.95',whiteSpace:'pre-line'});
  big.textContent='SAME CODE.\nREAL FRAMES.';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    const u=clamp(t/Math.max(0.5,dur));
    strip.style.transform=`translateX(${lerp(0,-560,E.inOutCubic(u))}px)`;
    scramble(big,'SAME CODE.\nREAL FRAMES.',t,at(1),0.6);
    frames.forEach((f,i)=>{ f.style.transform=`translateY(${lerp(40,0,E.outCubic(phase(t,0.1+i*0.14,0.5)))}px)`; });
  };
}

// ---------- 10 cta - comment trigger + loop back to the hook ----------
export function cta(node,dur){
  node.style.background=P.cream;
  const big1=mk('div','',node,{position:'absolute',left:'86px',top:'520px',
    fontSize:'118px',fontWeight:300,letterSpacing:'-0.03em',color:P.ink,
    whiteSpace:'nowrap'});
  big1.textContent='COMMENT';
  const big2=mk('div','',node,{position:'absolute',left:'86px',top:'650px',
    fontSize:'176px',fontWeight:900,letterSpacing:'-0.05em',color:P.burg,
    whiteSpace:'nowrap'});
  big2.textContent='REPO';
  const sub=mk('div','',node,{position:'absolute',left:'90px',top:'900px',
    fontFamily:'ui-monospace,Menlo,monospace',fontSize:'30px',color:P.ink,
    opacity:'0.6',whiteSpace:'nowrap'});
  sub.textContent='→ poora repo link mil jayega';
  const save=mk('div','',node,{position:'absolute',left:'90px',top:'1010px',
    fontSize:'17px',fontWeight:500,letterSpacing:'0.30em',color:P.ink,
    opacity:'0.45',whiteSpace:'nowrap'});
  save.textContent='SAVE THIS · ONE REEL · ONE REPO';
  const rule=mk('div','',node,{position:'absolute',left:'90px',top:'1120px',
    height:'4px',width:'0px',background:P.coral});
  const loop=mk('div','',node,{position:'absolute',left:'90px',bottom:'200px',
    fontSize:'24px',color:P.ink,opacity:'0',whiteSpace:'nowrap'});
  loop.textContent='phir wahi sawaal… ek agent, kya bana sakta hai?';
  return (t)=>{
    const S=slots(dur), at=k=>S[Math.min(k,S.length-1)];
    big1.style.opacity=String(phase(t,0.05,0.3));
    big2.style.opacity=String(phase(t,0.2,0.35));
    big2.style.transform=`translateY(${lerp(30,0,E.outCubic(phase(t,0.2,0.35)))}px)`;
    sub.style.opacity=String(0.6*phase(t,at(1),0.3));
    save.style.opacity=String(0.45*phase(t,at(2),0.3));
    rule.style.width=glide(t,at(2)+0.1,Math.max(0.3,dur-at(2)-0.1),0,520)+'px';
    loop.style.opacity=String(0.5*phase(t,at(3),0.4));
  };
}
