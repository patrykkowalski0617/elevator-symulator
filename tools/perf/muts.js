// node muts.js : in the crowd (STRESS), what the page changes in the DOM in 5 s (attribute / style property / child list / text), by element
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_muts" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 const [fl, cs, ms] = (process.env.STRESS || "8,4,300").split(",").map(Number);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(${fl});p.api.getSim().patienceScale=40;for(let i=0;i<${cs};i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},${ms})})()`);
 await sleep(Number(process.env.WARM || 20) * 1000);
 await b.evalJs(`(()=>{const out=window.__muts={};const desc=e=>{if(!e||!e.tagName)return'#text';const c=(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)||'';const p=e.parentElement;const pc=p?String((p.className&&p.className.baseVal!==undefined?p.className.baseVal:p.className)||'').split(' ').slice(-1)[0]:'';return pc+'>'+e.tagName.toLowerCase()+'.'+String(c).split(' ').slice(-1)[0]};
 const add=k=>out[k]=(out[k]||0)+1;
 new MutationObserver(list=>{for(const m of list){if(m.type==='attributes'){if(m.attributeName==='style'){const now=m.target.getAttribute('style')||'';const old=m.oldValue||'';const pr=s=>Object.fromEntries(s.split(';').map(x=>x.split(':')).filter(x=>x[0]&&x[0].trim()).map(x=>[x[0].trim(),x.slice(1).join(':').trim()]));const a=pr(old),c=pr(now);const ch=[...new Set([...Object.keys(a),...Object.keys(c)])].filter(k=>a[k]!==c[k]);add('style{'+ch.join(',')+'} '+desc(m.target))}else add('@'+m.attributeName+' '+desc(m.target))}else if(m.type==='childList')add('children '+desc(m.target));else add('text '+desc(m.target.parentElement))}}).observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,childList:true,characterData:true})})()`);
 await sleep(5000);
 const r = JSON.parse(await b.evalJs(`JSON.stringify(Object.entries(window.__muts).sort((a,b)=>b[1]-a[1]).slice(0,45))`));
 for (const [k, v] of r) console.log(String(v).padStart(5), k);
 b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
