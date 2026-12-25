// node ident.js cls1,cls2 : in the crowd, describes the elements with these classes (count, chain of parent classes, animation)
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_ident" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<4;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<60){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(8000);
 const r = await b.evalJs(`(()=>{const out=[];for(const c of ${JSON.stringify(process.argv[2].split(","))}){const els=document.getElementsByClassName(c);const e=els[0];if(!e){out.push(c+': none');continue}let ch=[];let p=e;for(let i=0;i<6&&p;i++){ch.push(p.tagName.toLowerCase()+'.'+String(p.className&&p.className.baseVal!==undefined?p.className.baseVal:p.className).split(' ').join('.')+(p.getAttribute&&p.getAttribute('aria-label')?'['+p.getAttribute('aria-label')+']':''));p=p.parentElement}
 const cs=getComputedStyle(e);out.push(c+' x'+els.length+' anim='+cs.animationName+' '+cs.animationDuration+' wc='+cs.willChange+'\\n   '+ch.join(' < ')+'\\n   '+e.outerHTML.slice(0,200))}return out.join('\\n')})()`);
 console.log(r); b.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
