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
    await b.send("Tracing.start", { traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.invalidationTracking", "blink", "cc", "gpu", "v8"], recordMode: "recordAsMuchAsPossible" }, transferMode: "ReportEvents" });
    
    await sleep(secs * 1000);
    const done = new Promise(r => b.on(d => d.method === "Tracing.tracingComplete" && r()));
    await b.send("Tracing.end"); await done;
    // find renderer main thread of the page
    const names = events.filter(e => e.ph === "M" && e.name === "thread_name");
    const main = names.filter(e => e.args.name === "CrRendererMain").map(e => e.pid + ":" + e.tid);
    const sums = {}; const cnt = {};
    const mainEv = events.filter(e => e.ph === "X" && main.includes(e.pid + ":" + e.tid));
    const dtotal = secs * 1000 * 1000;
    for (const e of mainEv) { sums[e.name] = (sums[e.name] || 0) + (e.dur || 0); cnt[e.name] = (cnt[e.name] || 0) + 1; }
    const other = {}; // other threads busy time
    for (const e of events.filter(e => e.ph === "X" && !main.includes(e.pid + ":" + e.tid))) { const th = names.find(n => n.pid === e.pid && n.tid === e.tid); const k = (th ? th.args.name : "?") ; other[k] = (other[k] || 0) + (e.dur || 0); }
    const rows = Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, 28).map(([k, v]) => `${(v / 1000).toFixed(0).padStart(7)} ms ${(100 * v / dtotal).toFixed(0).padStart(4)}%  n=${cnt[k]}  ${k}`);
    console.log("people", "?", "main threads", main.join(","), "\nMAIN THREAD (self+nested; names overlap)\n" + rows.join("\n"));
    console.log("OTHER THREADS busy ms (slices):", JSON.stringify(Object.fromEntries(Object.entries(other).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v / 1000)]))));
    {
        const inv = events.filter(e => e.name === "StyleRecalcInvalidationTracking");
        const agg = {}; inv.forEach(e => { const d = e.args.data || {}; const k = (d.reason || "?") + " | " + (d.extraData || "") + " | <" + (d.nodeName || "") + "> " + (d.selectorPart || ""); agg[k] = (agg[k] || 0) + 1; });
        console.log("STYLE INVALIDATIONS total", inv.length, "\n" + Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + "  " + k).join("\n"));
        const ult = events.filter(e => e.name === "UpdateLayoutTree" && e.ph === "X");
        const ec = ult.map(e => (e.args && e.args.elementCount) || 0); console.log("UpdateLayoutTree calls", ult.length, "avg elementCount", Math.round(ec.reduce((a, b) => a + b, 0) / Math.max(1, ec.length)), "max", Math.max(0, ...ec));
        const lay = events.filter(e => e.name === "Layout" && e.ph === "X").map(e => (e.args && e.args.beginData && e.args.beginData.dirtyObjects) || 0); console.log("Layout calls", lay.length, "avg dirtyObjects", Math.round(lay.reduce((a, b) => a + b, 0) / Math.max(1, lay.length)));
    }
    fs.writeFileSync(`C:/Users/patry/elevator-symulator/tools/perf/out/trace_${label}.json`, JSON.stringify(events));
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
