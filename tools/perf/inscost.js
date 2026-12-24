// node inscost.js : what one CSS insertion costs in the running game (stress, CPU 6x): frames with 0 or 2 insertions a second of each kind
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_ic" });
 await b.send("Page.enable"); await b.send("Performance.enable");
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await b.send("Emulation.setCPUThrottlingRate", { rate: 6 }); await sleep(15000);
 const M = r => Object.fromEntries(r.metrics.map(x => [x.name, x.value]));
 for (const kind of ["none", "class", "keyframes", "media", "none", "class", "keyframes", "media"]) {
   await b.evalJs(`(()=>{clearInterval(window.__it);let n=0;const sh=[...document.styleSheets].find(x=>x.ownerNode&&x.ownerNode.dataset&&x.ownerNode.dataset.styled);
     window.__it=setInterval(()=>{n++;const k=${JSON.stringify(kind)};if(k==='class')sh.insertRule('.zz'+n+'{color:red}',sh.cssRules.length);if(k==='keyframes')sh.insertRule('@keyframes zz'+n+'{from{opacity:1}to{opacity:.5}}',sh.cssRules.length);if(k==='media')sh.insertRule('@media (prefers-reduced-motion: reduce){.zz'+n+'{color:red}}',sh.cssRules.length)},500);
     window.__f=[];let last=performance.now();window.__stop=false;const loop=t=>{window.__f.push(t-last);last=t;if(!window.__stop)requestAnimationFrame(loop)};requestAnimationFrame(loop)})()`);
   const a = M(await b.send("Performance.getMetrics")); await sleep(12000); const c = M(await b.send("Performance.getMetrics"));
   const f = JSON.parse(await b.evalJs(`(()=>{window.__stop=true;return JSON.stringify(window.__f)})()`)); const dt = c.Timestamp - a.Timestamp;
   const srt = [...f].sort((x, y) => x - y);
   console.log(kind.padEnd(10), "fps", (f.length / dt).toFixed(1), "p95", srt[Math.floor(srt.length * .95)].toFixed(0), "style%", (100 * (c.RecalcStyleDuration - a.RecalcStyleDuration) / dt).toFixed(0), "recalcs/s", ((c.RecalcStyleCount - a.RecalcStyleCount) / dt).toFixed(0));
 }
 b.close(); s.close(); process.exit(0); })();
