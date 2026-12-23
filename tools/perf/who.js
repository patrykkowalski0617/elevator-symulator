const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_who" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" + (process.env.Q || "") }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(4000);
 console.log(await b.evalJs(`(()=>{const out=[];const seen={};document.getAnimations().forEach(a=>{const t=a.effect&&a.effect.target;if(!t)return;const k=(t.tagName+'.'+t.className).slice(0,60)+' '+(a.animationName||a.transitionProperty||'');if(seen[k]){seen[k].n++;return}const r=t.getBoundingClientRect();let p=t,path=[];for(let i=0;i<4&&p;i++){path.push(p.tagName+'.'+String(p.className).split(' ')[0]);p=p.parentElement}seen[k]={n:1,k,w:Math.round(r.width),h:Math.round(r.height),path:path.join('<'),ps:a.playState}});return JSON.stringify(Object.values(seen).sort((a,b)=>b.n-a.n).slice(0,14))})()`));
 b.close(); s.close(); process.exit(0); })();
