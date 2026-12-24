// node newrules.js : which CSS rules are added while the game runs (styled-components minting classes from props)
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_nr" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + (process.env.Q || "") }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 const dump = `(()=>{const out=[];for(const sh of document.styleSheets){try{for(const x of sh.cssRules)out.push(x.cssText)}catch(e){}}return JSON.stringify(out)})()`;
 await sleep(Number(process.env.WARM || 30) * 1000);
 const a = new Set(JSON.parse(await b.evalJs(dump)));
 await sleep(Number(process.env.SECS || 60) * 1000);
 const bb = JSON.parse(await b.evalJs(dump)).filter(x => !a.has(x));
 console.log("new rules", bb.length);
 // group by the declarations with numbers blanked, so that the same component shows once
 const g = {}; bb.forEach(r => { const k = r.replace(/^[^{]*\{/, "{").replace(/-?\d+(\.\d+)?/g, "#").slice(0, 160); (g[k] = g[k] || []).push(r.split("{")[0].trim()); });
 for (const [k, sels] of Object.entries(g).sort((x, y) => y[1].length - x[1].length).slice(0, 25)) {
   const sel = sels.find(x => x.startsWith(".")) || sels[0];
   const where = sel && sel.startsWith(".") ? await b.evalJs(`(()=>{const c=${JSON.stringify(sel)}.slice(1).split(/[:\s.]/)[0];const e=document.querySelector('.'+c);if(!e)return 'gone';let p=e,path=[];for(let i=0;i<4&&p;i++){path.push(p.tagName+(p.dataset&&p.dataset.person?'[person]':'')+(p.dataset&&p.dataset.look?'['+p.dataset.look+']':'')+'.'+String(p.className.baseVal!==undefined?p.className.baseVal:p.className).split(' ').slice(0,2).join('.'));p=p.parentElement}return path.join(' < ')})()`) : "";
   console.log(sels.length, k.slice(0, 110), "\n    ", sel, "@", where); }
 b.close(); s.close(); process.exit(0); })();
