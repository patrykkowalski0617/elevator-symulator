// node selstats.js : which CSS selectors cost the style recalcs (Chrome selector stats), stress scene, CPU 6x
const { serve, launch, sleep } = require("./cdp"); const fs = require("fs");
(async () => {
    const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_sel" });
    const events = []; b.on(d => { if (d.method === "Tracing.dataCollected") events.push(...d.params.value); });
    await b.send("Page.enable"); await b.send("Runtime.enable");
    await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + (process.env.Q || "") }); await sleep(3000);
    const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
    await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
    await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
    await b.send("Emulation.setCPUThrottlingRate", { rate: 6 }); await sleep(15000);
    await b.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-blink.debug", "blink", "devtools.timeline"], recordMode: "recordAsMuchAsPossible" }, transferMode: "ReportEvents" });
    await sleep(Number(process.env.SECS || 5) * 1000);
    const done = new Promise(r => b.on(d => d.method === "Tracing.tracingComplete" && r())); await b.send("Tracing.end"); await done;
    const st = events.filter(e => e.name === "SelectorStats");
    const agg = {};
    for (const e of st) { const t = (e.args && e.args.selector_stats && e.args.selector_stats.selector_timings) || []; for (const x of t) { const k = x.selector; const a = agg[k] || (agg[k] = { us: 0, att: 0, match: 0, fast: 0 }); a.us += x["elapsed (us)"] || 0; a.att += x.match_attempts || 0; a.match += x.match_count || 0; a.fast += x.fast_reject_count || 0; } }
    const rows = Object.entries(agg).sort((x, y) => y[1].us - x[1].us);
    const tot = rows.reduce((t, [, a]) => t + a.us, 0);
    console.log("SelectorStats events", st.length, "total selector ms", (tot / 1000).toFixed(0));
    rows.slice(0, 30).forEach(([k, a]) => console.log((a.us / 1000).toFixed(1).padStart(7), "ms", String(a.att).padStart(8), "tries", String(a.match).padStart(7), "hits ", k.slice(0, 140)));
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
