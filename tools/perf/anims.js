const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_an" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(25000);
 console.log(await b.evalJs(`(()=>{const m={};document.getAnimations().forEach(a=>{const n=a.animationName||a.constructor.name;let props=new Set();try{a.effect.getKeyframes().forEach(k=>Object.keys(k).forEach(p=>{if(!['offset','easing','composite','computedOffset'].includes(p))props.add(p)}))}catch(e){}const comp=[...props].every(p=>p==='transform'||p==='opacity');const k=n+' ['+[...props].join(',')+']'+(comp?'':' NONCOMPOSITED');m[k]=(m[k]||0)+1});return JSON.stringify(Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,30),null,0)})()`));
 b.close(); s.close(); process.exit(0); })();
