const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_rules" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<40){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 for (let i = 0; i < 6; i++) { await sleep(10000);
  console.log(await b.evalJs(`(()=>{let n=0;const per={};for(const sh of document.styleSheets){try{n+=sh.cssRules.length}catch(e){}}return 'rules '+n+' styleTags '+document.querySelectorAll('style').length+' nodes '+document.getElementsByTagName('*').length+' heapMB '+(performance.memory.usedJSHeapSize/1048576|0)+' t '+(performance.now()/1000|0)})()`)); }
 b.close(); s.close(); process.exit(0); })();
