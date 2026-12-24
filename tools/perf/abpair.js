// node abpair.js <rounds> <scenario> <dirA> <dirB> [throttle=6] [secs=25]
// A and B run AT THE SAME TIME, in two headless Chromes, the same scenario: whatever else the machine is doing hits both alike, so their ratio
// can be trusted even when the absolute numbers cannot. The sides swap every round. Prints per round and the median ratio B/A.
// env CSSA / CSSB: a style injected into A / B (to test an idea on the same build).
const { serve, launch, sleep } = require("./cdp");
const [R, SC, DA, DB] = [Number(process.argv[2] || 3), process.argv[3] || "stress", process.argv[4], process.argv[5]];
const T = Number(process.argv[6] || 6), SECS = Number(process.argv[7] || 25), WARM = Number(process.env.WARM || 12);
const SETUP = {
    calm: "",
    stress: "p.floors(8);for(let i=0;i<3;i++)p.level('car',1);",
    winter: "p.floors(8);for(let i=0;i<3;i++)p.level('car',1);"
};
const Q = { calm: "", stress: "", winter: "&skyweather=snow&skyseason=winter" };
const REC = `(() => { window.__f = []; let last = performance.now(); const loop = n => { window.__f.push(n - last); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); })()`;
const one = async (port, http, label, css) => {
    let b = null;
    for (let k = 0; k < 4 && !b; k++) { try { b = await launch({ port: port + k * 3, dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_pair_" + label + k }); } catch (e) { await sleep(3000); } }
    await b.send("Page.enable"); await b.send("Runtime.enable"); await b.send("Performance.enable");
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: REC });
    await b.send("Page.navigate", { url: `http://127.0.0.1:${http}/?perf${Q[SC]}` }); await sleep(3000);
    const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x){x.click();return true}return false})()`);
    await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
    await b.evalJs(`(()=>{const p=window.__perf;if(!p)return;p.api.getSim().patienceScale=40;${SETUP[SC]}${SC === "calm" ? "" : "setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300);"}})()`);
    if (css) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(css)};document.head.appendChild(e)})()`);
    if (T > 1) await b.send("Emulation.setCPUThrottlingRate", { rate: T });
    return b;
};
const M = r => Object.fromEntries(r.metrics.map(x => [x.name, x.value]));
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
(async () => {
    const sa = await serve(5055, DA), sb = await serve(5056, DB);
    const ratios = { fps: [], p95: [], msPerFrame: [] };
    for (let r = 0; r < R; r++) {
        const swap = r % 2 === 1;
        const [ba, bb] = await Promise.all([one(swap ? 9343 : 9333, 5055, "A", process.env.CSSA), one(swap ? 9333 : 9343, 5056, "B", process.env.CSSB)]);
        await sleep(WARM * 1000);
        const start = async b => { await b.evalJs("window.__f.splice(0)"); return M(await b.send("Performance.getMetrics")); };
        const [a0, b0] = await Promise.all([start(ba), start(bb)]);
        await sleep(SECS * 1000);
        const stop = async (b, m0) => {
            const d = JSON.parse(await b.evalJs(`JSON.stringify({f:window.__f.splice(0),people:window.__perf?window.__perf.api.getSim().passengers.length:-1})`));
            const m1 = M(await b.send("Performance.getMetrics")); const dt = m1.Timestamp - m0.Timestamp;
            const f = [...d.f].sort((x, y) => x - y);
            return { fps: d.f.length / dt, p95: f[Math.floor(f.length * 0.95)] || 0, msPerFrame: (1000 * (m1.ThreadTime - m0.ThreadTime)) / Math.max(1, d.f.length), people: d.people,
                style: (100 * (m1.RecalcStyleDuration - m0.RecalcStyleDuration)) / dt, script: (100 * (m1.ScriptDuration - m0.ScriptDuration)) / dt };
        };
        const [ra, rb] = await Promise.all([stop(ba, a0), stop(bb, b0)]);
        ba.close(); bb.close(); await sleep(2500);
        const fmt = x => `fps ${x.fps.toFixed(1)} p95 ${x.p95.toFixed(0)} ms/frame ${x.msPerFrame.toFixed(1)} style ${x.style.toFixed(0)}% script ${x.script.toFixed(0)}% people ${x.people}`;
        console.log(`round ${r + 1}  A: ${fmt(ra)}  |  B: ${fmt(rb)}`);
        ratios.fps.push(rb.fps / ra.fps); ratios.p95.push(rb.p95 / ra.p95); ratios.msPerFrame.push(rb.msPerFrame / ra.msPerFrame);
    }
    console.log(`MEDIAN B/A  fps x${med(ratios.fps).toFixed(2)}  p95 x${med(ratios.p95).toFixed(2)}  main-thread ms per frame x${med(ratios.msPerFrame).toFixed(2)}`);
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
