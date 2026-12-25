// node census.js : in the crowd (STRESS), lists running animations by the properties they animate and the element that runs them, and the DOM size
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_census" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 const [fl, cs, ms] = (process.env.STRESS || "8,4,300").split(",").map(Number);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(${fl});p.api.getSim().patienceScale=40;for(let i=0;i<${cs};i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},${ms})})()`);
 await sleep(Number(process.env.WARM || 25) * 1000);
 const r = await b.evalJs(`(()=>{const out={};const desc=e=>{if(!e)return'?';const c=(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)||'';return e.tagName.toLowerCase()+'.'+String(c).split(' ').slice(-1)[0]+(e.dataset&&e.dataset.ls?'[ls='+e.dataset.ls+']':'')};
 for(const a of document.getAnimations()){if(a.playState!=='running')continue;let props=new Set();try{for(const k of a.effect.getKeyframes())for(const p of Object.keys(k))if(!['offset','easing','composite','computedOffset'].includes(p))props.add(p)}catch(e){}
 const key=[...props].sort().join(',')+' | '+(a.animationName||a.constructor.name)+' | '+desc(a.effect.target);out[key]=(out[key]||0)+1}
 return JSON.stringify({n:document.getAnimations().length,dom:document.getElementsByTagName('*').length,people:window.__perf.api.getSim().passengers.length,rows:Object.entries(out).sort((a,b)=>b[1]-a[1])})})()`);
 const j = JSON.parse(r); console.log("anims", j.n, "dom", j.dom, "people", j.people); for (const [k, v] of j.rows) console.log(String(v).padStart(4), k);
 b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
