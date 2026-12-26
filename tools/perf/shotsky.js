// node shotsky.js <out.png> : only the sky (everything else hidden), a screenshot of the game a few seconds after the start, every animation paused at once (to compare two builds)
const { serve, launch, sleep } = require("./cdp"); const fs = require("fs");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_shotsky" });
 await b.send("Page.enable");
 await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();document.addEventListener("DOMContentLoaded",()=>{const e=document.createElement("style");e.setAttribute("data-shot","");e.textContent="*,*::before,*::after{animation-play-state:paused!important;transition:none!important} #root *{visibility:hidden!important} #root [data-probe=sky],#root [data-probe=sky] *{visibility:visible!important}";document.head.appendChild(e)})` });
 await b.send("Emulation.setDeviceMetricsOverride", { width: Number(process.env.W || 1200), height: Number(process.env.H || 800), deviceScaleFactor: 1, mobile: false });
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/" + (process.env.Q || "") }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 if (process.env.START) { await b.evalJs(`document.querySelectorAll('style[data-shot]').forEach(e=>e.remove())`); await click("Normal"); await sleep(300); await click("Start"); await sleep(Number(process.env.START) * 1000); await b.evalJs(`(()=>{const e=document.createElement("style");e.textContent="*,*::before,*::after{animation-play-state:paused!important;transition:none!important} #root *{visibility:hidden!important} #root [data-probe=sky],#root [data-probe=sky] *{visibility:visible!important}";document.head.appendChild(e)})()`); await sleep(500); }
 const { data } = await b.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(process.argv[2], Buffer.from(data, "base64"));
 b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
