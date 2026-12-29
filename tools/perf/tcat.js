// node tcat.js <trace.json> : time on the renderer main thread by kind of work (self time of each event, nested events subtracted)
const fs = require("fs"); const ev = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const list = Array.isArray(ev) ? ev : ev.traceEvents;
const main = new Set(list.filter(e => e.ph === "M" && e.name === "thread_name" && e.args.name === "CrRendererMain").map(e => e.pid + ":" + e.tid));
const xs = list.filter(e => e.ph === "X" && main.has(e.pid + ":" + e.tid) && e.dur).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
const self = {}; const stack = [];
for (const e of xs) { while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop();
  if (stack.length) { const p = stack[stack.length - 1]; self[p.name] = (self[p.name] || 0) - e.dur; } self[e.name] = (self[e.name] || 0) + e.dur; stack.push(e); }
const span = (xs[xs.length - 1].ts - xs[0].ts) / 1000;
console.log("span", span.toFixed(0), "ms");
for (const [k, v] of Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log((v / 1000).toFixed(0).padStart(7), "ms", (100 * v / 1000 / span).toFixed(1).padStart(5) + "%", k);
