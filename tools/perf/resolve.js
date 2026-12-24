// node resolve.js file.cpuprofile  -> self time by original source function (via source maps), plus inclusive for src files
const fs = require("fs"); const { SourceMapConsumer } = require("C:/Users/patry/elevator-symulator/node_modules/source-map");
const B = (process.env.BUILD || "C:/Users/patry/elevator-symulator/build") + "/static/js/";
const pr = JSON.parse(fs.readFileSync(process.argv[2]));
const maps = {};
const getMap = f => maps[f] || (maps[f] = fs.existsSync(B + f + ".map") ? new SourceMapConsumer(JSON.parse(fs.readFileSync(B + f + ".map"))) : null);
const byId = new Map(pr.nodes.map(n => [n.id, n])); const parent = new Map();
pr.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
const key = n => {
    const cf = n.callFrame, f = cf.url.split("/").pop(); const m = f && getMap(f);
    if (m) { const o = m.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber }); if (o.source) return (o.name || cf.functionName || "(anon)") + "  " + o.source.replace(/^.*\/src\//, "src/").replace(/^webpack:\/\/\//, "").replace(/.*node_modules\//, "nm/") + ":" + o.line; }
    return (cf.functionName || "(root)") + " " + f;
};
const self = new Map(), incl = new Map(); let total = 0;
pr.samples.forEach((id, i) => { const dt = pr.timeDeltas[i] || 0; total += dt; const n = byId.get(id); const k = key(n); self.set(k, (self.get(k) || 0) + dt);
    const seen = new Set(); let cur = id; while (cur) { const kk = key(byId.get(cur)); if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + dt); } cur = parent.get(cur); } });
const show = (m, t, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => (100 * v / total).toFixed(1).padStart(5) + "% " + k).join("\n");
console.log("total ms", (total / 1000) | 0, "\nSELF\n" + show(self, "", 22) + "\nINCLUSIVE (src only)\n" + [...incl.entries()].filter(([k]) => /\.tsx?:/.test(k) && !/nm\//.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => (100 * v / total).toFixed(1).padStart(5) + "% " + k).join("\n"));
