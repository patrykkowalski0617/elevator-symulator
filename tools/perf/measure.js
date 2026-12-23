// usage: node measure.js <throttle> <seconds> [query] [label]
const { serve, launch, sleep } = require("./cdp");
const fs = require("fs");
const throttle = Number(process.argv[2] || 1), secs = Number(process.argv[3] || 120), query = process.argv[4] || "", label = process.argv[5] || ("t" + throttle);
const REC = `(() => {
  window.__f = []; window.__lt = []; let last = performance.now();
  const loop = n => { window.__f.push(n - last); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(e.duration))).observe({ entryTypes: ["longtask"] }); } catch (e) {}
})()`;
const stat = a => { if (!a.length) return {}; const s = [...a].sort((x, y) => x - y); const q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: a.length, p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), p99: +q(.99).toFixed(1), max: +s[s.length - 1].toFixed(0), over33: a.filter(x => x > 33).length, over100: a.filter(x => x > 100).length }; };
(async () => {
    const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_" + label });
    await b.send("Page.enable"); await b.send("Runtime.enable"); await b.send("Performance.enable"); await b.send("Profiler.enable");
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: REC });
    if (process.env.XMASOFF) await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("lift-xmas-off","1")` });
    if (throttle > 1) await b.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await b.send("Page.navigate", { url: "http://127.0.0.1:5055/" + query });
    await sleep(3000);
    const click = txt => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(txt)}));if(x){x.click();return true}return false})()`);
    console.log("normal", await click("Normal")); await sleep(500);
    console.log("start", await click("Start")); await sleep(1500);
    console.log("buttons after start", await b.evalJs(`JSON.stringify([...document.querySelectorAll('button')].map(x=>x.textContent.trim().slice(0,25)))`));
    for (const t of ["Play", "Start", "Begin", "Go"]) { if (await click(t)) { console.log("clicked", t); break; } }
    if (process.env.STRESS) {
        const [fl, cs, ms] = process.env.STRESS.split(",").map(Number);
        console.log("stress", await b.evalJs(`(()=>{const p=window.__perf;if(!p)return 'no hook';p.floors(${fl});p.api.getSim().patienceScale=40;for(let i=0;i<${cs};i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},${ms});return 'ok'})()`));
    }
    const profile = async tag => {
        await b.send("Profiler.setSamplingInterval", { interval: 500 }); await b.send("Profiler.start"); await sleep(10000);
        const { profile: pr } = await b.send("Profiler.stop");
        const self = new Map(); const byId = new Map(pr.nodes.map(n => [n.id, n]));
        const dts = pr.timeDeltas; pr.samples.forEach((id, i) => { const cf = byId.get(id).callFrame; const k = (cf.functionName || "(anon)") + " " + cf.url.split("/").pop() + ":" + cf.lineNumber; self.set(k, (self.get(k) || 0) + (dts[i] || 0)); });
        const total = [...self.values()].reduce((x, y) => x + y, 0);
        const top = [...self.entries()].sort((x, y) => y[1] - x[1]).slice(0, 30).map(([k, v]) => (100 * v / total).toFixed(1) + "% " + k);
        console.log("TOP SELF TIME " + tag + " (10 s):\n" + top.join("\n"));
        fs.writeFileSync(`C:/Users/patry/elevator-symulator/tools/perf/out/prof_${label}_${tag}.cpuprofile`, JSON.stringify(pr));
    };
    if (process.env.CSS) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(process.env.CSS)};document.head.appendChild(e)})()`);
    if (!process.env.NOPROF) await profile("start");
    const rows = []; const t0 = Date.now(); let prev = await b.send("Performance.getMetrics");
    const m = r => Object.fromEntries(r.metrics.map(x => [x.name, x.value]));
    while ((Date.now() - t0) / 1000 < secs) {
        await sleep(10000);
        const f = await b.evalJs(`(()=>{const f=window.__f.splice(0);const l=window.__lt.splice(0);return JSON.stringify({f,l,nodes:document.getElementsByTagName('*').length,over:document.body.innerText.includes('Game over'),say:document.querySelectorAll('[data-say]').length,anims:document.getAnimations().length,heap:performance.memory?performance.memory.usedJSHeapSize/1048576|0:0,people:window.__perf?window.__perf.api.getSim().passengers.length:-1,cars:window.__perf?window.__perf.api.getSim().cars.length:-1,floors:window.__perf?window.__perf.api.getSim().floors:-1})})()`).then(JSON.parse);
        const cur = await b.send("Performance.getMetrics"); const a = m(prev), c = m(cur); prev = cur;
        const dt = c.Timestamp - a.Timestamp;
        const row = { t: Math.round((Date.now() - t0) / 1000), frame: stat(f.f), longtasks: f.l.length, nodes: f.nodes, say: f.say, anims: f.anims, heapMB: f.heap, over: f.over, people: f.people, cars: f.cars, floors: f.floors,
            scriptPct: +(100 * (c.ScriptDuration - a.ScriptDuration) / dt).toFixed(0), layoutPct: +(100 * (c.LayoutDuration - a.LayoutDuration) / dt).toFixed(0), stylePct: +(100 * (c.RecalcStyleDuration - a.RecalcStyleDuration) / dt).toFixed(0), taskPct: +(100 * (c.TaskDuration - a.TaskDuration) / dt).toFixed(0), cpuPct: +(100 * (c.ThreadTime - a.ThreadTime) / dt).toFixed(1), layouts_s: +((c.LayoutCount - a.LayoutCount) / dt).toFixed(0), recalcs_s: +((c.RecalcStyleCount - a.RecalcStyleCount) / dt).toFixed(0) };
        rows.push(row); console.log(JSON.stringify(row));
    }
    if (!process.env.NOPROF) await profile("end");
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
