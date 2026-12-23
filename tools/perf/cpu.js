// node trace.js <throttle> <warmupS> <traceS> <query> <label>  (env STRESS, CSS, XMASOFF as in measure.js)
const { serve, launch, sleep } = require("./cdp"); const fs = require("fs");
const [throttle, warm, secs, query, label] = [Number(process.argv[2] || 1), Number(process.argv[3] || 25), Number(process.argv[4] || 8), process.argv[5] || "?perf", process.argv[6] || "tr"];
(async () => {
    const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_" + label });
    const events = []; b.on(d => { if (d.method === "Tracing.dataCollected") events.push(...d.params.value); });
    await b.send("Page.enable"); await b.send("Runtime.enable");
    if (process.env.XMASOFF) await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("lift-xmas-off","1")` });
    if (throttle > 1) await b.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await b.send("Page.navigate", { url: "http://127.0.0.1:5055/" + query }); await sleep(3000);
    const click = txt => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(txt)}));if(x){x.click();return true}return false})()`);
    await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
    if (process.env.STRESS) { const [fl, cs, ms] = process.env.STRESS.split(",").map(Number);
        await b.evalJs(`(()=>{const p=window.__perf;p.floors(${fl});p.api.getSim().patienceScale=40;for(let i=0;i<${cs};i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},${ms})})()`); }
    if (process.env.CSS) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(process.env.CSS)};document.head.appendChild(e)})()`);
    await sleep(warm * 1000);
    await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 300 }); await b.send("Profiler.start");
    const people = await b.evalJs("window.__perf.api.getSim().passengers.length");
    await sleep(secs * 1000);
    const { profile } = await b.send("Profiler.stop");
    console.log("people", people);
    fs.writeFileSync(`C:/Users/patry/elevator-symulator/tools/perf/out/cpu_${label}.cpuprofile`, JSON.stringify(profile));
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
