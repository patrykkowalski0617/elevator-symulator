// node gardencheck.js : the gardener walks (element.animate), his can tilts, and everything stops while the game is frozen
const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_gc" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(6);for(let f=0;f<6;f++)for(const side of ['left','right'])window.dispatchEvent(new CustomEvent('lift-scene',{detail:{id:'plant',floor:f,side}}))})()`);
 const look = () => b.evalJs(`(()=>{const m=document.querySelector('[data-scene=gardener]');if(!m)return 'no gardener';const a=m.getAnimations();const cs=getComputedStyle(m);const all=[...m.querySelectorAll('*')].flatMap(e=>e.getAnimations().filter(x=>!x.animationName).map(x=>x.playState));return JSON.stringify({left:cs.left,bottom:cs.bottom,op:cs.opacity,own:a.map(x=>x.playState+':'+Math.round(x.currentTime)),inner:all})})()`);
 for (let i = 0; i < 3; i++) { console.log("walk", await look()); await sleep(1500); }
 await b.evalJs(`document.documentElement.setAttribute('data-frozen','')`); await sleep(300);
 console.log("frozen", await look()); await sleep(1500); console.log("frozen", await look());
 await b.evalJs(`document.documentElement.removeAttribute('data-frozen')`); await sleep(1200); console.log("again", await look());
 await b.send("Page.captureScreenshot").then(r => require("fs").writeFileSync("C:/Users/patry/elevator-symulator/tools/perf/out/garden.png", Buffer.from(r.data, "base64")));
 b.close(); s.close(); process.exit(0); })();
