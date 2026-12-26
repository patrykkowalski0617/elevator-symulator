// node skyinv.js [hour] : every element of the sky with a filter, a will-change or a running animation (what the graphics chip has to draw), with its size
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_skyinv" });
 await b.send("Page.enable"); await b.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 851, deviceScaleFactor: 2.75, mobile: true });
 await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf&skyhour=" + (process.argv[2] || "22") + (process.env.Q || "") }); await sleep(5000);
 console.log(await b.evalJs(`(()=>{const out=[];const root=document.querySelector('[data-probe=sky]');const all=[root,...root.querySelectorAll('*')];
 for(const e of all){const cs=getComputedStyle(e);const anim=e.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||'waapi').join('+');
 if(cs.filter!=='none'||cs.willChange!=='auto'||anim||cs.position==='fixed'){const r=e.getBoundingClientRect();out.push([e.tagName.toLowerCase(),Math.round(r.width)+'x'+Math.round(r.height),'f='+cs.filter.slice(0,30),'wc='+cs.willChange,'a='+anim,'op='+cs.opacity,'depth='+(()=>{let d=0,p=e;while(p&&p!==root){d++;p=p.parentElement}return d})()].join(' '))}}
 return out.join('\\n')})()`));
 b.close(); s.close(); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
