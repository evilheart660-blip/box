// scenes_t3b.js — Trend 3 scenes 5-9: og_roll, bend, underline_rise, dolly_out, collapse.
import {W,H,C,E,clamp,seg,lerp,spring,mk,typed} from './engine.js';

const MONO="ui-monospace,SFMono-Regular,Menlo,monospace";
const FONT="'Inter',sans-serif";

function word(parent,txt,opts={}){
  const {size=190,weight=900,color='#111111',top='50%',left='50%',ls='-0.045em',
         family=FONT}=opts;
  const wrap=mk('div','',parent,{position:'absolute',left,top,
    transform:'translate(-50%,-50%)',display:'flex',whiteSpace:'nowrap',
    fontFamily:family,fontSize:size+'px',fontWeight:String(weight),color,
    letterSpacing:ls,lineHeight:'1',willChange:'transform'});
  const letters=[...txt].map(ch=>{
    const s=mk('span','',wrap,{display:'inline-block',willChange:'transform',
      transformOrigin:'50% 100%'});
    s.textContent=ch===' '?'\u00A0':ch;
    return s;
  });
  return {wrap,letters};
}

// ---------- og_roll — the O leaves FORM and completes FRAME ----------
export function og_roll(node,dur){
  node.style.background=C.paper;
  const A=word(node,'FORM',{size:210,top:'34%'});
  const OI=1;
  // ghost of FRAME, dim, to show the destination
  const ghost=mk('div','',node,{position:'absolute',left:'50%',top:'34%',
    transform:'translate(-50%,-50%)',whiteSpace:'nowrap',fontFamily:FONT,
    fontSize:'210px',fontWeight:'900',letterSpacing:'-0.045em',lineHeight:'1',
    color:'rgba(17,17,17,0.13)',opacity:'0'});
  ghost.textContent='FRAME';
  // the travelling O — a real ring, spins while it rolls
  const ring=mk('div','',node,{position:'absolute',width:'146px',height:'146px',
    borderRadius:'50%',boxSizing:'border-box',border:'24px solid #111111',
    willChange:'transform',opacity:'0',zIndex:'5'});
  const trail=mk('div','',node,{position:'absolute',width:'146px',height:'146px',
    borderRadius:'50%',boxSizing:'border-box',border:'24px solid #111111',
    opacity:'0',zIndex:'4'});
  const caption=mk('div','mono',node,{position:'absolute',left:'0',right:'0',
    top:'62%',textAlign:'center',fontFamily:MONO,fontSize:'26px',color:'#5A5A5A',
    letterSpacing:'0.24em',opacity:'0'});
  caption.textContent='ONE LETTER = NEW MEANING';
  return (t)=>{
    // 1) FORM present; O detaches from its slot
    A.letters.forEach((s,i)=>{
      if(i===OI){ s.style.opacity=String(1-seg(t,0.25,0.45)); return; }
      const spread=seg(t,0.5,1.15);
      s.style.transform=`translateX(${lerp(0,i>OI?46:-46,E.outCubic(spread))}px)`;
      s.style.opacity=String(1-seg(t,1.15,1.5)*0.55);
    });
    ghost.style.opacity=String(seg(t,0.95,1.35));
    // 2) the O rolls on a curved path with spin, landing into FRAME's O slot
    const roll=seg(t,0.32,1.42);
    const ease=E.inOutCubic(roll);
    // start = FORM's O position, end = FRAME's O position (same slot, lower line)
    const sx=W*0.5-205, sy=H*0.34-130;
    const ex=W*0.5-330, ey=H*0.34-130+186;
    // arc: lift up and over
    const nx=lerp(sx,ex,ease), bounce=Math.sin(ease*Math.PI)*230;
    const ny=lerp(sy,ey,roll)+ -bounce*0.0 + (E.inQuad(roll)*-90) + ease*90;
    ring.style.opacity=String(seg(t,0.28,0.42)*(1-seg(t,1.55,1.85)));
    ring.style.transform=`translate(${nx}px,${lerp(sy,ey,E.inOutQuad(roll))}px) rotate(${roll*420}deg)`;
    // 3) ghost resolves into solid FRAME as the O lands
    const land=seg(t,1.30,1.62);
    if(land>0){
      ghost.style.color=`rgba(17,17,17,${lerp(0.13,1,land)})`;
      ghost.style.transform=`translate(-50%,-50%) scale(${lerp(1,1,E.outBack(clamp(land)))})`;
    }
    // 4) the rolling ring settles into the F of FRAME — becomes part of the word
    const snap=spring(t,1.58,0.10,0.5);
    ring.style.transform+=` scale(${1+snap*0.14})`;
    caption.style.opacity=String(seg(t,1.5,1.9));
    // 5) small underline sweep at the end
    const sweep=seg(t,2.0,2.45);
    if(sweep>0){
      ghost.style.opacity=String(1-sweep*0.35);
    }
  };
}

// ---------- bend — letters bend around an invisible attractor ----------
export function bend(node,dur){
  node.style.background=C.paper;
  const A=word(node,'TENSION',{size:150,top:'46%'});
  const dot=mk('div','',node,{position:'absolute',width:'18px',height:'18px',
    borderRadius:'50%',background:C.green,opacity:'0',zIndex:'6',
    boxShadow:`0 0 34px ${C.green}`,willChange:'transform'});
  const guide=mk('div','',node,{position:'absolute',left:'0',top:'46%',width:'100%',
    height:'1px',background:'rgba(17,17,17,0.12)',opacity:'0'});
  return (t)=>{
    // attractor sweeps left -> right through the word
    const s=E.inOutCubic(seg(t,0.15,1.9));
    const ax=lerp(-120, W+120, s);
    const ay=H*0.46;
    dot.style.opacity=String(seg(t,0.1,0.3)*(1-seg(t,1.9,2.1)));
    dot.style.transform=`translate(${ax-9}px,${ay-9}px)`;
    guide.style.opacity=String(seg(t,0.1,0.35)*0.9);
    // each letter bends toward the attractor, then snaps back as it exits
    const n=A.letters.length;
    A.letters.forEach((el,i)=>{
      const u=(i+0.5)/n;
      const lx=W*0.5-((n-1)/2-i)*142;   // approx letter x
      const dist=Math.abs(lx-ax);
      const pull=Math.max(0, 1 - dist/380);        // proximity
      const stretch=pull*46;
      const lean=Math.max(0,1-dist/300)*22*(lx<ax?1:-1);
      const settle=spring(t,1.9+i*0.012,0.05,0.35);
      el.style.transform=`translateY(${-stretch*0.5}px) translateX(${lean}px)
        scaleY(${1+stretch/240}) skewX(${lean*0.35}deg) skewY(${settle*4}deg)`;
      el.style.transformOrigin='50% 100%';
      // colour heats up near the attractor
      const heat=Math.max(0,1-dist/300);
      el.style.color = heat>0.55 ? C.green : '#111111';
    });
    // after exit: everything cold again
    if(t>1.95){
      A.letters.forEach(el=>{ el.style.color='#111111'; });
    }
  };
}

// ---------- underline_rise — a green rule becomes the platform ----------
export function underline_rise(node,dur){
  node.style.background=C.paper;
  const A=word(node,'TENSION',{size:150,top:'40%'});
  const rule=mk('div','',node,{position:'absolute',left:'50%',top:'48%',
    height:'2px',width:'0px',background:C.green,transform:'translateX(-50%)',
    willChange:'transform,height'});
  const platform=mk('div','',node,{position:'absolute',left:'0',top:'48%',
    width:'100%',height:'0px',background:'#111111',willChange:'height'});
  // reverse order: platform must sit BEHIND the text
  node.insertBefore(platform, A.wrap);
  const cap=mk('div','mono',node,{position:'absolute',left:'0',right:'0',top:'70%',
    textAlign:'center',fontFamily:MONO,fontSize:'25px',color:'#5A5A5A',
    letterSpacing:'0.26em',opacity:'0'});
  cap.textContent='BASELINE BECOMES STRUCTURE';
  return (t)=>{
    // 1) draw the green rule under the word
    const draw=E.outCubic(seg(t,0.05,0.62));
    rule.style.width=lerp(0, W*0.62, draw)+'px';
    rule.style.opacity=String(1-seg(t,1.05,1.5));
    // 2) the rule thickens into a bar, then the bar becomes a full platform
    const rise=E.inOutCubic(seg(t,0.62,1.25));
    rule.style.height=lerp(2,30,rise)+'px';
    rule.style.top=lerp(0.48*H, 0.48*H, rise)+'px';
    const grow=seg(t,1.15,1.9);
    platform.style.height=lerp(0,26,E.outCubic(grow))+'px';
    platform.style.top=lerp(0.48*H,0.48*H,grow)+'px';
    // 3) the word rides the bar upward, baseline locked to the new structure
    const lift=seg(t,1.2,1.8);
    A.wrap.style.transform=`translate(-50%,-50%) translateY(${lerp(0,-14,E.outCubic(lift))}px)`;
    A.letters.forEach((el,i)=>{
      const p=spring(t,1.3+i*0.02,0.03,0.4);
      el.style.transform=`translateY(${p*4}px)`;
    });
    cap.style.opacity=String(seg(t,1.55,1.95));
    cap.style.transform=`translateY(${lerp(14,0,E.outCubic(seg(t,1.55,1.95)))}px)`;
  };
}

// ---------- dolly_out — camera inside a letter's canyon, pulls out ----------
export function dolly_out(node,dur){
  node.style.background=C.paper;
  // A big A drawn as two thick strokes + crossbar, in black; we start inside its counter
  const wrap=mk('div','',node,{position:'absolute',inset:'0',willChange:'transform',
    transformOrigin:'50% 46%'});
  const A=mk('div','',wrap,{position:'absolute',left:'50%',top:'46%',
    transform:'translate(-50%,-50%)',fontFamily:FONT,fontSize:'620px',
    fontWeight:'900',color:'#111111',lineHeight:'0.86',letterSpacing:'-0.05em'});
  A.textContent='A';
  const shaftL=mk('div','',wrap,{position:'absolute',left:'0',top:'0',
    width:'46%',height:'100%',background:'rgba(17,17,17,0.06)'});
  const phrase=mk('div','',node,{position:'absolute',left:'0',right:'0',top:'76%',
    textAlign:'center',fontFamily:MONO,fontSize:'26px',color:'#5A5A5A',
    letterSpacing:'0.28em',opacity:'0'});
  phrase.textContent='THE COUNTER IS A CANYON';
  const bar=mk('div','',node,{position:'absolute',left:'50%',bottom:'12%',
    width:'0px',height:'5px',background:C.green,transform:'translateX(-50%)'});
  return (t)=>{
    // dolly out: huge glyph -> readable phrase
    const z=E.inOutCubic(seg(t,0.05,2.1));
    wrap.style.transform=`scale(${lerp(3.6,0.52,z)}) translateY(${lerp(120,0,z)}px) rotate(${lerp(6,0,z)}deg)`;
    A.style.opacity=String(1-seg(t,0.6,1.5)*0.0); // stays
    shaftL.style.opacity=String(lerp(1,0,seg(t,0.3,1.0)));
    phrase.style.opacity=String(seg(t,1.35,1.85));
    // final green bar + label
    const u=E.outExpo(seg(t,1.7,2.35));
    bar.style.width=lerp(0,520,u)+'px';
  };
}

// ---------- collapse — letters lose support and fall, one word stays ----------
export function collapse(node,dur){
  node.style.background=C.paper;
  const A=word(node,'TENSION',{size:150,top:'40%'});
  const cta=mk('div','',node,{position:'absolute',left:'50%',top:'62%',
    transform:'translate(-50%,-50%)',whiteSpace:'nowrap',fontFamily:FONT,
    fontSize:'120px',fontWeight:'900',letterSpacing:'-0.04em',color:'#111111',
    opacity:'0'});
  cta.textContent='COMMENT';
  const word2=mk('div','',node,{position:'absolute',left:'50%',top:'62%',
    transform:'translate(-50%,-50%)',whiteSpace:'nowrap',fontFamily:FONT,
    fontSize:'120px',fontWeight:'900',letterSpacing:'-0.04em',color:C.green,
    opacity:'0'});
  word2.textContent='TYPE';
  const code=mk('div','mono',node,{position:'absolute',left:'0',right:'0',top:'74%',
    textAlign:'center',fontFamily:MONO,fontSize:'24px',color:'#5A5A5A',
    letterSpacing:'0.24em',opacity:'0'});
  code.textContent='CODE IN THE FIRST COMMENT';
  const base=mk('div','',node,{position:'absolute',left:'50%',top:'42%',
    height:'3px',width:'0px',background:'rgba(17,17,17,0.25)',transform:'translateX(-50%)'});
  return (t)=>{
    // letters fall away one by one with rotation
    const n=A.letters.length;
    A.letters.forEach((el,i)=>{
      const t0=0.10+i*0.055;
      const p=E.inQuad(seg(t,t0,t0+0.55));
      const dir=(i%2?1:-1);
      el.style.transform=`translateY(${p*900}px) rotate(${dir*p*70}deg)
                          scale(${1-p*0.25})`;
      el.style.opacity=String(1-p*0.9);
      // first letters drop first, cleanest
    });
    // the support line they stood on
    base.style.width=lerp(0,W*0.6,E.outCubic(seg(t,0.05,0.4)))+'px';
    base.style.opacity=String(1-seg(t,0.7,1.0));
    // CTA rises into the empty space
    const up=E.outBack(clamp(seg(t,0.95,1.55)));
    cta.style.opacity=String(seg(t,0.9,1.25));
    cta.style.transform=`translate(-50%,-50%) translateY(${lerp(80,0,up)}px)`;
    word2.style.opacity=String(seg(t,1.3,1.6));
    word2.style.transform=`translate(-50%,-50%) translateX(${lerp(-40,0,seg(t,1.3,1.65))}px)`;
    code.style.opacity=String(seg(t,1.6,1.95));
  };
}
