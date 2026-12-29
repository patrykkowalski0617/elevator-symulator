// node trace.js <throttle> <warmupS> <traceS> <query> <label>  (env STRESS, CSS, XMASOFF as in measure.js)
const { serve, launch, sleep } = require("./cdp"); const fs = require("fs");
const [throttle, warm, secs, query, label] = [Number(process.argv[2] || 1), Number(process.argv[3] || 25), Number(process.argv[4] || 8), process.argv[5] || "?perf", process.argv[6] || "tr"];
(async () => {
    const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_" + label });
    const events = []; b.on(d => { if (d.method === "Tracing.dataCollected") events.push(...d.params.value); });
    await b.send("Page.enable"); await b.send("Runtime.enable");
    if (process.env.XMASOFF) await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("lift-xmas-off","1")` });
    if (throttle > 1) await b.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    // MOBILE=1: the screen of the Redmi Note 9 (393 x 851 CSS px, 2.75 device pixels per CSS px)
    if (process.env.MOBILE) await b.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 851, deviceScaleFactor: 2.75, mobile: true });
    await b.send("Page.navigate", { url: "http://127.0.0.1:5055/" + query }); await sleep(3000);
    const click = txt => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(txt)}));if(x){x.click();return true}return false})()`);
    await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
    if (process.env.STRESS) { const [fl, cs, ms] = process.env.STRESS.split(",").map(Number);
        await b.evalJs(`(()=>{const p=window.__perf;p.floors(${fl});p.api.getSim().patienceScale=40;for(let i=0;i<${cs};i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},${ms})})()`); }
    if (process.env.CSS) await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent=${JSON.stringify(process.env.CSS)};document.head.appendChild(e)})()`);
    await sleep(warm * 1000);
    await b.send("Tracing.start", { traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink", "cc", "gpu", "v8"], recordMode: "recordAsMuchAsPossible" }, transferMode: "ReportEvents" });
    
    await sleep(secs * 1000);
    const done = new Promise(r => b.on(d => d.method === "Tracing.tracingComplete" && r()));
    await b.send("Tracing.end"); await done;
    const main = events.filter(e => e.ph === "M" && e.name === "thread_name" && e.args.name === "CrRendererMain").map(e => e.pid + ":" + e.tid);
    const paints = events.filter(e => e.name === "Paint" && e.ph === "X" && main.includes(e.pid + ":" + e.tid));
    const by = {}; for (const e of paints) { const d = (e.args && e.args.data) || {}; const k = d.nodeId || 0; by[k] = by[k] || { n: 0, ms: 0 }; by[k].n++; by[k].ms += e.dur / 1000; }
    const frames = events.filter(e => e.name === "Layerize" && main.includes(e.pid + ":" + e.tid)).length;
    console.log("frames(layerize)", frames, "paints", paints.length);
    await b.send("DOM.enable"); await b.send("DOM.getDocument", { depth: -1 });
    for (const [k, v] of Object.entries(by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 25)) {
        let d = "?"; try { const rn = await b.send("DOM.resolveNode", { backendNodeId: Number(k) }); const rr = await b.send("Runtime.callFunctionOn", { objectId: rn.object.objectId, functionDeclaration: "function(){const e=this.nodeType===1?this:this.parentElement;const p=e&&e.closest&&e.closest('[data-probe]');const r=e.getBoundingClientRect();return (p?'['+p.dataset.probe+'] ':'')+Math.round(r.width)+'x'+Math.round(r.height)+' '}", returnByValue: true }); d = rr.result.value; } catch (e) { d = ""; } try { const r = await b.send("DOM.describeNode", { backendNodeId: Number(k) }); const n = r.node; const at = {}; for (let i = 0; i < (n.attributes || []).length; i += 2) at[n.attributes[i]] = n.attributes[i + 1]; d = d + n.nodeName + "." + ((at.class || "").split(" ").find(c => c.includes("__")) || (at.class || "").split(" ").slice(-1)[0]) + (at["data-ls"] ? "[ls=" + at["data-ls"] + "]" : "") + (at["aria-label"] ? "[" + at["aria-label"] + "]" : ""); } catch (e) { d = d + "gone"; }
        console.log(String(v.n).padStart(5), v.ms.toFixed(0).padStart(6) + " ms", k, d);
    }
    b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
