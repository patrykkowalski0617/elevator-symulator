const { serve, launch, sleep } = require("./cdp");
(async () => { const s = await serve(); const b = await launch({ dir: "C:/Users/patry/elevator-symulator/tools/perf/out/prof_count" });
 await b.send("Page.enable"); await b.send("Page.navigate", { url: "http://127.0.0.1:5055/?perf&skyweather=snow&skyseason=winter" }); await sleep(3000);
 const click = t => b.evalJs(`(()=>{const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)}));if(x)x.click()})()`);
 await click("Normal"); await sleep(500); await click("Start"); await sleep(1500);
 await b.evalJs(`(()=>{const p=window.__perf;p.floors(8);p.api.getSim().patienceScale=40;for(let i=0;i<3;i++)p.level('car',1);setInterval(()=>{const s=p.api.getSim();if(s.passengers.length<30){p.api.lab('guest');p.api.lab('guest')}},300)})()`);
 await sleep(20000);
 console.log(await b.evalJs(`(()=>{const all=[...document.querySelectorAll('*')];const c={total:all.length,people:document.querySelectorAll('[data-person]').length};const inP=document.querySelectorAll('[data-person] *').length;c.inPeople=inP;c.svg=document.querySelectorAll('svg *').length;c.img=document.querySelectorAll('img').length;
 let tr=0,op=0,fl=0,anim=0,wc=0,ov=0,clip=0,sh=0,bg=0,pos=0;const byTag={};
 for(const e of all){const cs=getComputedStyle(e);if(cs.transform!=='none')tr++;if(cs.opacity!=='1')op++;if(cs.filter!=='none')fl++;if(cs.animationName!=='none')anim++;if(cs.willChange!=='auto')wc++;if(cs.overflow!=='visible')ov++;if(cs.clipPath!=='none')clip++;if(cs.boxShadow!=='none')sh++;if(cs.backgroundImage!=='none')bg++;byTag[e.tagName]=(byTag[e.tagName]||0)+1}
 Object.assign(c,{transform:tr,opacityLt1:op,filter:fl,animated:anim,willChange:wc,overflowClip:ov,clipPath:clip,boxShadow:sh,bgImage:bg});c.tags=Object.entries(byTag).sort((a,b)=>b[1]-a[1]).slice(0,8);
 const per=document.querySelector('[data-person]');if(per){c.nodesPerPerson=per.querySelectorAll('*').length+1}
 return JSON.stringify(c)})()`));
 b.close(); s.close(); process.exit(0); })();
