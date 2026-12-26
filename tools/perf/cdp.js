// minimal CDP driver: static server for build/, headless Chrome, helpers
const http = require("http"), fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = process.env.BUILD || "C:/Users/patry/elevator-symulator/build";
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".ico": "image/x-icon" };
exports.serve = (port = 5055, root = ROOT) => new Promise(res => {
    const s = http.createServer((q, r) => {
        let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
        const f = path.join(root, p);
        if (q.method === "POST") { r.end("ok"); return; }
        fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; r.end(); } else { r.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream"); r.end(d); } });
    }).listen(port, () => res(s));
});
exports.launch = async (opts = {}) => {
    const port = opts.port || Number(process.env.CDP_PORT) || 9333; // CDP_PORT: another session may hold 9333
    const args = ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + (opts.dir || "C:/Users/patry/elevator-symulator/tools/perf/out/prof"), "--no-first-run", "--mute-audio", "--disable-gpu-vsync", "--autoplay-policy=no-user-gesture-required", "--window-size=" + (opts.size || "1280,800"), ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(" ") : []), "about:blank"];
    const proc = cp.spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", args, { stdio: "ignore" });
    let list;
    for (let i = 0; i < 150; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (list && list.length) break; } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
    // the other programs of this machine (editors, other builds) take the processor too: the Chrome of a measurement gets a higher priority, so
    // that the numbers of two runs can be compared (PRIO=1; measured: it makes the throttled page much slower, so it is off by default)
    if (process.env.PRIO === "1") {
        try {
            const ps = `$all = Get-CimInstance Win32_Process -Filter \\"Name='chrome.exe'\\"; $b = $all | Where-Object { $_.CommandLine -match 'remote-debugging-port=${port}' } | Select-Object -First 1; ` +
                `$all | Where-Object { $_.ProcessId -eq $b.ProcessId -or $_.ParentProcessId -eq $b.ProcessId } | ForEach-Object { (Get-Process -Id $_.ProcessId).PriorityClass = 'High' }`;
            cp.execSync(`powershell -NoProfile -Command "${ps}"`, { stdio: "ignore" });
        } catch (e) {}
    }
    const page = list.find(t => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => (ws.onopen = r));
    let id = 0; const wait = new Map(); const handlers = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const { ok, ko } = wait.get(d.id); wait.delete(d.id); d.error ? ko(new Error(JSON.stringify(d.error))) : ok(d.result); } else handlers.forEach(h => h(d)); };
    const send = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; wait.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params })); });
    const evalJs = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails)); return r.result.value; };
    return { send, evalJs, on: h => handlers.push(h), close: () => { try { ws.close(); } catch (e) {} try { cp.execSync("taskkill /PID " + proc.pid + " /T /F", { stdio: "ignore" }); } catch (e) {} } };
};
exports.sleep = ms => new Promise(r => setTimeout(r, ms));

