// node inscost2.js : the forced style+layout right after one insertion, against the same without it (in the running game, CPU 6x)
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_ic2" });
 await b.send("Page.enable");
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await b.send("Emulation.setCPUThrottlingRate", { rate: 6 }); await sleep(15000);
 const r = await b.evalJs(`new Promise(res=>{const sh=[...document.styleSheets].find(x=>x.ownerNode&&x.ownerNode.dataset&&x.ownerNode.dataset.styled);const own=document.createElement('style');document.head.appendChild(own);const sh2=own.sheet;const out={none:[],cls:[],kf:[],kfOwn:[],kfUnusedName:[]};let n=0;const kinds=Object.keys(out);
   const tick=()=>{requestAnimationFrame(()=>setTimeout(()=>{ // right after a frame: the styles are clean
      const k=kinds[n%5];n++;document.body.offsetTop;const t0=performance.now();
      if(k==='cls')sh.insertRule('.zq'+n+'{color:red;left:3px}',sh.cssRules.length);
      if(k==='kfOwn')sh2.insertRule('@keyframes zq'+n+'{from{opacity:1}to{opacity:.5}}',sh2.cssRules.length);
      if(k==='kf')sh.insertRule('@keyframes zq'+n+'{from{opacity:1}to{opacity:.5}}',sh.cssRules.length);
      document.body.offsetTop;out[k].push(performance.now()-t0);if(n<200)tick();else res(JSON.stringify(out))},0))};tick()})`);
 const o = JSON.parse(r); for (const k in o) { const a = o[k].sort((x, y) => x - y); console.log(k.padEnd(7), "median ms", a[a.length >> 1].toFixed(1), "p90", a[Math.floor(a.length * .9)].toFixed(1)); }
 b.close(); s.close(); process.exit(0); })();
