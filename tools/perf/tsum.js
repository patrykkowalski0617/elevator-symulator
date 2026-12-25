// node tsum.js <trace.json> : frames and busy time per thread (top-level union), per frame, plus a few main-thread phases
const ev = require(require("path").resolve(process.argv[2]));
const names = ev.filter(e => e.ph === "M" && e.name === "thread_name");
const ids = n => names.filter(e => e.args.name === n).map(e => e.pid + ":" + e.tid);
const main = ids("CrRendererMain");
const frames = ev.filter(e => e.name === "Layerize" && main.includes(e.pid + ":" + e.tid)).length || 1;
const bmf = ev.filter(e => e.name === "ProxyMain::BeginMainFrame" && main.includes(e.pid + ":" + e.tid)).length;
const out = { frames: bmf };
for (const tn of ["CrRendererMain", "CrGpuMain", "Compositor", "VizCompositorThread", "ThreadPoolForegroundWorker"]) {
    const I = ids(tn); const xs = ev.filter(e => e.ph === "X" && I.includes(e.pid + ":" + e.tid)).sort((a, b) => a.ts - b.ts);
    let end = 0, busy = 0; for (const e of xs) { const f = e.ts + (e.dur || 0); if (f <= end) continue; busy += f - Math.max(e.ts, end); end = f; }
    out[tn.replace("ThreadPoolForegroundWorker", "Workers")] = Math.round(busy / 1000);
}
const sum = n => Math.round(ev.filter(e => e.name === n && e.ph === "X").reduce((a, e) => a + (e.dur || 0), 0) / 1000);
for (const n of ["RendererRasterWorker", "RasterDecoderImpl::DoEndRasterCHROMIUM", "SkiaOutputSurfaceImplOnGpu::FinishPaintCurrentFrame", "Layerize", "Paint", "UpdateLayoutTree", "FireAnimationFrame"]) out[n.split("::")[0].slice(0, 22)] = sum(n);
console.log(JSON.stringify(out));
