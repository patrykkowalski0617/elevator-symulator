// node insprobe.js : every CSS rule inserted while the game runs, and whether any element wears its class 50 ms later (and which component)
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_ip" });
 await b.send("Page.enable");
 await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const orig=CSSStyleSheet.prototype.insertRule;window.__ins={used:{},unused:{},n:0};
  CSSStyleSheet.prototype.insertRule=function(r,i){const res=orig.call(this,r,i);if(window.__on){window.__ins.n++;const m=/^\\.([\\w-]+)/.exec(r);if(m){const c=m[1];setTimeout(()=>{const e=document.querySelector('.'+CSS.escape(c));const k=e?(String(e.getAttribute('class')).split(' ').find(x=>x.includes('-sc-'))||('? '+e.tagName+' '+e.getAttribute('class')+' '+JSON.stringify(e.dataset).slice(0,60)+' <'+(e.parentElementconst k=e?String(e.getAttribute('class')).split(' ').find(x=>x.includes('-sc-'))||'?'const k=e?String(e.getAttribute('class')).split(' ').find(x=>x.includes('-sc-'))||'?'e.parentElement.getAttribute('class')))):':'(none) '+r.slice(0,90);const n=k.replace(/-sc-.*/,'');const t=e?window.__ins.used:window.__ins.unused;t[n]=(t[n]||0)+1},50)}}return res}})()` });
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 if (!process.env.CALM) await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(20000); await b.evalJs("window.__on=1"); await sleep(Number(process.env.SECS || 40) * 1000);
 const r = JSON.parse(await b.evalJs("JSON.stringify(window.__ins)"));
 console.log("inserted", r.n); const srt = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 25);
 console.log("USED", JSON.stringify(srt(r.used))); console.log("UNUSED"); srt(r.unused).forEach(x => console.log(x[1], x[0]));
 b.close(); s.close(); process.exit(0); })();
