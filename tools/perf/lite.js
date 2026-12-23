const { serve, launch, sleep } = require("./cdp"); const fs = require("fs");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_lite", size: "1280,800" });
 await b.send("Page.enable"); await b.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.T || 4) });
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf&skyweather=snow&skyseason=winter" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<30){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 for (let i = 0; i < 4; i++) { await sleep(8000); console.log(i, "lite attr:", await b.evalJs(`document.documentElement.getAttribute('data-lite')`), "anims", await b.evalJs(`document.getAnimations().length`)); }
 await b.send("Emulation.setCPUThrottlingRate", { rate: 1 }); await sleep(1500);
 const r = await b.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync("out/lite.png", Buffer.from(r.data, "base64"));
 b.close(); s.close(); process.exit(0); })();
