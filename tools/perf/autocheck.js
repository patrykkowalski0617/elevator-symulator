// node autocheck.js : runs the automatic phone test (?perf&fps=auto) headless and prints its table
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_auto" });
 await b.send("Page.enable"); if (process.env.T) await b.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.T) });
 if (process.env.MOBILE) await b.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 851, deviceScaleFactor: 2.75, mobile: true });
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf&fps=auto" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start");
 for (let i = 0; i < 16; i++) { await sleep(8000); const t = await b.evalJs(`[...document.querySelectorAll('div')].map(d=>d.textContent).find(x=>x.startsWith('test'))||''`); console.log(t.split("test")[1] ? "test" + t.slice(4, 200).split("\n")[0] : t.slice(0, 80)); if (t.includes("skończony")) { console.log(await b.evalJs(`[...document.querySelectorAll('div')].find(d=>d.textContent.startsWith('test skończony')).innerText`)); break; } }
 b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
