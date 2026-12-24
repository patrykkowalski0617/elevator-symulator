const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_rc" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 if (process.env.STRESS) await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 for (let i = 0; i < 8; i++) { await sleep(15000);
  console.log(await b.evalJs(`(()=>{let r=0,kf=0;for(const sh of document.styleSheets){try{for(const x of sh.cssRules){r++;if(x.type===7)kf++}}catch(e){}}const cls=new Set();document.querySelectorAll('[class]').forEach(e=>String(e.className.baseVal!==undefined?e.className.baseVal:e.className).split(' ').forEach(c=>cls.add(c)));return JSON.stringify({t:${(i+1)*15},rules:r,keyframes:kf,liveClasses:cls.size,nodes:document.getElementsByTagName('*').length,anims:document.getAnimations().length,people:window.__perf.api.getSim().passengers.length})})()`)); }
 b.close(); s.close(); process.exit(0); })();
