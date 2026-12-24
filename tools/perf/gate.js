// node gate.js [throttle=6] [scenarios=calm,stress,winter] [measureS=30]   env BUILD=<dir> (default: the shared build/), LABEL, WARM (s, default 15)
// The performance gate: every scenario in a fresh headless Chrome with the CPU slowed down (6x ~ a Redmi Note 9), frames measured after a warm-up.
// Prints one line per scenario and PASS / FAIL against the budget. Exit code 1 on FAIL.
const { serve, launch, sleep } = require("./cdp");
const throttle = Number(process.argv[2] || 6), scen = (process.argv[3] || "calm,stress,winter").split(","), secs = Number(process.argv[4] || 30);
const WARM = Number(process.env.WARM || 15), LABEL = process.env.LABEL || "gate";
// the budget on the throttled CPU
const BUDGET = { fps: 50, p95: 33, slowPct: 5, rulesPerMin: 2 };
const SETUP = {
    calm: { q: "", js: "" },
    stress: { q: "", js: "p.floors(8);for(let i=0;i<3;i++)p.level('car',1);" },
    winter: { q: "&skyweather=snow&skyseason=winter", js: "p.floors(8);for(let i=0;i<3;i++)p.level('car',1);" }
};
const REC = `(() => { window.__f = []; window.__lt = []; let last = performance.now();
  const loop = n => { window.__f.push(n - last); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(e.duration))).observe({ entryTypes: ["longtask"] }); } catch (e) {} })()`;
const RULES = `(()=>{let r=0;for(const sh of document.styleSheets){try{r+=sh.cssRules.length}catch(e){}}return r})()`;
(async () => {
    const s = await serve(); let fail = false; const out = [];
    for (const name of scen) {
        const sc = SETUP[name]; let b = null;
        for (let k = 0; k < 4 && !b; k++) { try { b = await launch({ port: 9333 + 2 * out.length + k * 7, dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_" + LABEL + "_" + name + k }); } catch (e) { await sleep(3000); } }
        try {
            await b.send("Page.enable"); await b.send("Runtime.enable"); await b.send("Performance.enable");
            await b.send("Page.addScriptToEvaluateOnNewDocument", { source: REC });
            await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + sc.q }); await sleep(3000);
            const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x){x.click();return true}return false})()`);
            await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
            // guests keep coming so that a scenario stays as full as the game allows; patience is huge so that the run does not end
            await b.evalJs(`(()=>{const p=window.__perf;if(!p)return;p.api.getSim().patienceScale=40;${sc.js}${name === "calm" ? "" : "setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300);"}})()`);
            // CSS="...": a style injected to test an idea (what would it save to drop this?)
            if (process.env.CSS) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(process.env.CSS)};document.head.appendChild(e)})()`);
            if (throttle > 1) await b.send("Emulation.setCPUThrottlingRate", { rate: throttle });
            await sleep(WARM * 1000);
            await b.evalJs(`(()=>{window.__f.splice(0);window.__lt.splice(0)})()`);
            const r0 = await b.evalJs(RULES); const m0 = await b.send("Performance.getMetrics");
            await sleep(secs * 1000);
            const d = JSON.parse(await b.evalJs(`(()=>{const p=window.__perf;const s=p?p.api.getSim():null;return JSON.stringify({f:window.__f.splice(0),lt:window.__lt.splice(0),people:s?s.passengers.length:-1,cars:s?s.cars.length:-1,nodes:document.getElementsByTagName('*').length,anims:document.getAnimations().length})})()`));
            const r1 = await b.evalJs(RULES); const m1 = await b.send("Performance.getMetrics");
            const M = r => Object.fromEntries(r.metrics.map(x => [x.name, x.value])); const a = M(m0), c = M(m1); const dt = c.Timestamp - a.Timestamp;
            const f = [...d.f].sort((x, y) => x - y); const q = p => f[Math.min(f.length - 1, Math.floor(p * f.length))] || 0;
            const row = { scenario: name, fps: +(d.f.length / dt).toFixed(1), p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), p99: +q(.99).toFixed(1),
                slowPct: +(100 * d.f.filter(x => x > 33.4).length / Math.max(1, d.f.length)).toFixed(1), longtasks: d.lt.length, rulesPerMin: +((r1 - r0) * 60 / dt).toFixed(1),
                script: +(100 * (c.ScriptDuration - a.ScriptDuration) / dt).toFixed(0), style: +(100 * (c.RecalcStyleDuration - a.RecalcStyleDuration) / dt).toFixed(0),
                layout: +(100 * (c.LayoutDuration - a.LayoutDuration) / dt).toFixed(0), task: +(100 * (c.TaskDuration - a.TaskDuration) / dt).toFixed(0),
                // the main thread's own CPU time (ms a second): what the page costs, whatever else the machine is doing (the frame rate is not)
                cpuMs: +(1000 * (c.ThreadTime - a.ThreadTime) / dt).toFixed(0),
                msPerFrame: +((1000 * (c.ThreadTime - a.ThreadTime)) / Math.max(1, d.f.length)).toFixed(1),
                people: d.people, cars: d.cars, nodes: d.nodes, anims: d.anims };
            const bad = [row.fps < BUDGET.fps && "fps", row.p95 > BUDGET.p95 && "p95", row.slowPct > BUDGET.slowPct && "slow", row.rulesPerMin > BUDGET.rulesPerMin && "rules"].filter(Boolean);
            row.verdict = bad.length ? "FAIL(" + bad.join(",") + ")" : "PASS"; if (bad.length) fail = true;
            out.push(row); console.log(JSON.stringify(row));
        } finally { b.close(); await sleep(2500); }
    }
    console.log(fail ? "GATE FAIL" : "GATE PASS", "throttle", throttle, "budget", JSON.stringify(BUDGET));
    s.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
