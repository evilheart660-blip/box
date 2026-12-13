// smoke.mjs — builds and ticks every scene against a tiny DOM stub.
// Catches ReferenceError / TypeError in the per-frame closure BEFORE a render.
function mkEl(tag){
  const el={
    tagName:String(tag||'div').toUpperCase(), children:[], _attrs:{},
    textContent:'', style:{}, dataset:{}, className:'',
    classList:{ add(){}, remove(){}, toggle(){}, contains(){return false;} },
    setAttribute(k,v){ this._attrs[k]=String(v); },
    getAttribute(k){ return k in this._attrs ? this._attrs[k] : null; },
    appendChild(c){ this.children.push(c); return c; },
    querySelectorAll(){ return []; },
    get scrollWidth(){ return 0; }, get scrollHeight(){ return 0; },
  };
  // style must behave like a CSSStyleDeclaration for Object.assign + property sets
  el.style = new Proxy({}, {set(o,k,v){ o[k]=v; return true;}, get(o,k){ return o[k]===undefined?'':o[k]; }});
  return el;
}
globalThis.document={
  createElement:mkEl,
  createElementNS:(ns,tag)=>mkEl(tag),
  getElementById:()=>mkEl('div'),
  querySelectorAll:()=>[],
};
const {default:TL}=await import('./timeline.json',{with:{type:'json'}}).catch(async()=>({default:null}));
let timeline=TL;
if(!timeline){
  const fs=await import('node:fs');
  timeline=JSON.parse(fs.readFileSync('./timeline.json','utf8')).t1;
} else if(timeline.t1){ timeline=timeline.t1; }

const S=await import('./scenes_t1x.js');
let fails=0;
for(const sc of timeline.scenes){
  const build=S[sc.concept];
  if(!build){ console.log('MISSING_BUILD',sc.concept); fails++; continue; }
  const node=mkEl('div');
  let upd;
  try{ upd=build(node,sc.dur); }
  catch(e){ console.log('BUILD_FAIL',sc.concept,String(e)); fails++; continue; }
  if(typeof upd!=='function'){ console.log('NO_UPDATER',sc.concept); fails++; continue; }
  const frames=Math.round(sc.dur*30);
  try{
    for(let f=0; f<=frames; f++){ upd(Math.min(sc.dur, f/30), sc.dur); }
  }catch(e){ console.log('TICK_FAIL',sc.concept,'at frame',fails,String(e)); fails++; continue; }
  // element count as a cheap density signal
  let n=0; const walk=e=>{ n++; (e.children||[]).forEach(walk); }; walk(node);
  console.log('OK  ',sc.concept.padEnd(14),'dur',sc.dur.toFixed(2),'el',String(n).padStart(4));
}
console.log(fails?('SMOKE_FAIL '+fails):'SMOKE_PASS');
