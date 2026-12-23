# Performance study (headless Chrome over CDP)

Build first: `NODE_OPTIONS=--openssl-legacy-provider CI= npx react-scripts build`. Then, from this folder (Node 22):

- `node measure.js <cpuThrottle> <seconds> "?perf" <label>`: frame times (p50/p95), long tasks, DOM nodes, heap, script/style/layout share, every 10 s.
- `node trace.js 1 25 8 "?perf" <label>`: Chrome trace of the main thread (where the frame goes: scripts, style, paint, layerize).
- `node cpu.js 1 25 10 "?perf" <label>` then `node resolve.js out/cpu_<label>.cpuprofile`: CPU profile mapped to the source files.
- Env: `STRESS=8,3,300` (floors, cars, ms between guests; also makes patience huge so the run does not end), `BUILD=<dir>` (another build to compare),
  `XMASOFF=1`, `CSS="..."` (inject a style to test an idea), `NOPROF=1`. `rr.sh` retries a flaky Chrome start. The chrome is muted (`--mute-audio`).
- `?perf` in the address gives `window.__perf` (the lab's levers; see Game.tsx).
