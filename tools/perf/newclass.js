// node newclass.js (BUILD=out/build_named: a MACRO=1 build) : which styled components mint new classes while the game runs
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_nc" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + (process.env.Q || "") }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 if (!process.env.CALM) await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(Number(process.env.WARM || 30) * 1000);
 await b.evalJs(`(()=>{const seen=new Set();const cnt=window.__nc={};
   const note=e=>{const c=e.getAttribute&&e.getAttribute('class');if(!c)return;const parts=c.split(' ');const name=parts.find(x=>x.includes('-sc-'));if(!name)return;for(const x of parts){if(x===name||x.includes('-sc-'))continue;if(!seen.has(x)){seen.add(x);if(window.__ready){const k=name.replace(/-sc-.*/,'');cnt[k]=(cnt[k]||0)+1}}}};
   document.querySelectorAll('[class]').forEach(note);window.__ready=1;
   new MutationObserver(ms=>ms.forEach(m=>{if(m.type==='attributes')note(m.target);else m.addedNodes.forEach(n=>{if(n.nodeType===1){note(n);n.querySelectorAll&&n.querySelectorAll('[class]').forEach(note)}})})).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})})()`);
 await sleep(Number(process.env.SECS || 60) * 1000);
 console.log(await b.evalJs(`JSON.stringify(Object.entries(window.__nc).sort((a,b)=>b[1]-a[1]).slice(0,40))`));
 b.close(); s.close(); process.exit(0); })();
