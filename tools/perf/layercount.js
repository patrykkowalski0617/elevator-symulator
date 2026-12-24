// node layercount.js : how many composited layers the stress scene has (from a trace snapshot of the compositor's layer tree)
const { serve, launch, sleep } = require("./cdp");
(async () => {
    const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_lc" });
    const events = []; b.on(d => { if (d.method === "Tracing.dataCollected") events.push(...d.params.value); });
    await b.send("Page.enable"); await b.send("Runtime.enable");
    await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + (process.env.Q || "") }); await sleep(3000);
    const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
    await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
    if (process.env.CSS) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(process.env.CSS)};document.head.appendChild(e)})()`);
    await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
    await sleep(20000);
    await b.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-devtools.timeline.layers", "cc", "devtools.timeline"], recordMode: "recordAsMuchAsPossible" }, transferMode: "ReportEvents" });
    await sleep(3000);
    const done = new Promise(r => b.on(d => d.method === "Tracing.tracingComplete" && r())); await b.send("Tracing.end"); await done;
    const snaps = events.filter(e => e.ph === "O" && e.args && e.args.snapshot && /LayerTreeHostImpl/.test(e.name));
    const count = (n, acc) => { if (!n) return acc; acc.n++; if (n.draws_content || n.drawsContent) acc.draw++; (n.children || []).forEach(c => count(c, acc)); return acc; };
    let best = null;
    for (const e of snaps) { const t = e.args.snapshot.active_tree || e.args.snapshot.activeTree; if (!t) continue; const layers = t.layers || []; const acc = { n: 0, draw: 0 }; layers.forEach(l => count(l, acc)); if (!best || acc.n > best.n) best = acc; }
    console.log("snapshots", snaps.length, "layers", best ? best.n : "?", "drawing", best ? best.draw : "?", "people", await b.evalJs("window.__perf.api.getSim().passengers.length"));
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
