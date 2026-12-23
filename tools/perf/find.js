const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_find" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf&skyweather=snow&skyseason=winter" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<30){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(15000);
 for (const sel of (process.env.SEL || "").split(",")) console.log(sel, await b.evalJs(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})];const e=els[0];if(!e)return 'none';const r=e.getBoundingClientRect();let p=e,path=[];for(let i=0;i<5&&p;i++){path.push(p.tagName+'.'+String(p.className).replace(/\\s+/g,'.'));p=p.parentElement}const cs=getComputedStyle(e);return JSON.stringify({n:els.length,w:r.width,h:r.height,x:r.left,y:r.top,path,anim:cs.animationName,trans:cs.transitionProperty,bg:cs.backgroundImage.slice(0,60),html:e.outerHTML.slice(0,200),style:e.getAttribute('style')})})()`));
 b.close(); s.close(); process.exit(0); })();
