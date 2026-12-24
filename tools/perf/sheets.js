// node sheets.js : which style sheets grow while the game runs (and samples of their new rules)
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_sh" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 if (!process.env.CALM) await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 const snap = `(()=>JSON.stringify([...document.styleSheets].map((sh,i)=>{let r=[];try{r=[...sh.cssRules].map(x=>x.cssText)}catch(e){}const o=sh.ownerNode;return {i,owner:o?o.tagName+(o.dataset?JSON.stringify(o.dataset):''):'',href:sh.href,rules:r}})))()`;
 await sleep(20000); const a = JSON.parse(await b.evalJs(snap)); await sleep(40000); const c = JSON.parse(await b.evalJs(snap));
 console.log("sheets", a.length, "->", c.length);
 c.forEach(sh => { const old = a.find(x => x.owner === sh.owner && x.i === sh.i); const prev = new Set(old ? old.rules : []); const nw = sh.rules.filter(r => !prev.has(r));
   console.log(sh.i, sh.owner.slice(0, 80), sh.href || "", "rules", old ? old.rules.length : 0, "->", sh.rules.length, "new", nw.length); nw.slice(0, Number(process.env.SHOW || 4)).forEach(r => console.log("     ", r.slice(0, 180))); });
 b.close(); s.close(); process.exit(0); })();
