import React, { useEffect, useRef, useState } from "react";
import { Btn } from "../ui";
import { PAGE } from "../../layers";
import { OVERRUN, lobbyPeople } from "../../game/overrun";

// The frame meter for a real phone: add ?fps to the address. A small label in the corner shows, for the last 5 seconds, the frames a second,
// the longest frame and the share of frames that took longer than 33 ms (a picture that visibly jerks). It writes its text straight into the
// page once a second, so that it costs next to nothing and does not change what it measures.
export const wantsFpsMeter = (): boolean => typeof window !== "undefined" && /[?&]fps\b/.test(window.location.search);
// ?perf&fps=auto: the whole test runs by itself (see AUTO below)
const wantsAuto = (): boolean => typeof window !== "undefined" && /[?&]fps=auto\b/.test(window.location.search) && /[?&]perf\b/.test(window.location.search);

const WINDOW_MS = 5000;

// The probe (only with ?fps): the button beside the label takes one part of the picture away (or stops one kind of work) at a time, so that on the
// phone itself one can see which part costs the frames. The game goes on as it was; only the looks change, until the button comes back to "wszystko".
// The parts are marked in the page with data-probe (Landscape: the sky and the weather, Xmas: the decorations).
const PROBES: [string, string][] = [
    ["wszystko", ""],
    ["bez nieba", "[data-probe=sky]{display:none!important}"],
    ["bez rozmycia", "[data-probe=sky],[data-probe=sky] *{filter:none!important}"],
    ["bez pogody", "[data-probe=weather]{display:none!important}"],
    // the parts of the sky one by one: the hills (marked data-probe=hills; "bez rozmycia" leaves them, their blur is a mask picture now), the clouds
    // (blurred boxes), the sun or the moon (the disc of a round gradient), the gradient of the sky (its first box: one flat color instead)
    ["bez wzgórz", "[data-probe=hills]{display:none!important}"],
    ["bez chmur", "[data-probe=sky] i[style*=blur]{display:none!important}"],
    ["bez słońca", "[data-probe=sky] div[style*='radial-gradient(circle']{display:none!important}"],
    ["niebo 1 kolor", "[data-probe=sky]>div:first-child{background:#3a4660!important}"],
    ["bez ozdób", "[data-probe=xmas]{display:none!important}"],
    ["bez animacji", "*,*::before,*::after{animation-play-state:paused!important}"],
    ["bez cieni", "*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}"],
    ["bez ludzików", "[data-ls]{visibility:hidden!important}"],
    ["emoji bez filtra", "img.emo{filter:none!important}"]
];

// The automatic test (?perf&fps=auto, after Start): it makes the crowd itself, as the measuring scripts of tools/perf do (top floor 7, four cars,
// guests until there are 50 but never so many in the ground lobby that the day is lost, patience so long that nobody leaves), waits for the crowd, then measures every probe for a few seconds and leaves
// a table on the screen (one screenshot is the whole report).
const AUTO = { crowdMs: 20000, settleMs: 1500, measureMs: 5000, people: 50 };
// two fewer than the strictest limit of an overrun lobby (all the guests of the lab come in on the ground floor)
const SAFE_LOBBY = Math.min(...Object.values(OVERRUN).map(l => l.people)) - 2;

interface Row {
    name: string;
    fps: number;
    slow: number;
    worst: number;
    /** "wszystko" measured just before this part */
    base?: number;
}

export const FpsMeter: React.FC = () => {
    const box = useRef<HTMLDivElement>(null);
    const [probe, setProbe] = useState(0);
    const [status, setStatus] = useState(wantsAuto() ? "test: naciśnij Start" : "");
    const [rows, setRows] = useState<Row[]>([]);
    const gapsRef = useRef<{ at: number; ms: number }[]>([]);
    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        let shown = last;
        const gaps = gapsRef.current;
        const loop = (now: number) => {
            gaps.push({ at: now, ms: now - last });
            last = now;
            while (gaps.length && gaps[0].at < now - Math.max(WINDOW_MS, AUTO.measureMs + 500)) {
                gaps.shift();
            }
            if (now - shown > 1000 && box.current) {
                shown = now;
                const recent = gaps.filter(g => g.at >= now - WINDOW_MS);
                const span = Math.max(1, now - (recent[0] ? recent[0].at : now));
                const fps = (recent.length * 1000) / span;
                const worst = recent.reduce((m, g) => Math.max(m, g.ms), 0);
                const slow = recent.filter(g => g.ms > 33.4).length / Math.max(1, recent.length);
                box.current.textContent = `${fps.toFixed(0)} fps · max ${worst.toFixed(0)} ms · slow ${(slow * 100).toFixed(0)}%`;
                box.current.style.background = slow > 0.05 || worst > 100 ? "rgba(170, 20, 20, 0.85)" : "rgba(0, 0, 0, 0.7)";
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, []);

    // the automatic test
    useEffect(() => {
        if (!wantsAuto()) {
            return;
        }
        let dead = false;
        let feed = 0;
        const wait = (ms: number) => new Promise(r => window.setTimeout(r, ms));
        const run = async () => {
            // the game is on: the lab's levers are there and the clock runs
            for (;;) {
                const perf = (window as any).__perf;
                if (dead) {
                    return;
                }
                if (perf && perf.api.getSim().time > 1000) {
                    break;
                }
                await wait(500);
            }
            const perf = (window as any).__perf;
            perf.floors(8);
            await wait(500);
            for (let i = 0; i < 3; i++) {
                perf.level("car", 1);
                await wait(300);
            }
            feed = window.setInterval(() => {
                const sim = perf.api.getSim();
                sim.patienceScale = 40;
                // never as many in the lobby as would lose the day (game/overrun.ts): the test must not end the round
                if (sim.passengers.length < AUTO.people && lobbyPeople(sim, 0) < SAFE_LOBBY) {
                    perf.api.lab("guest");
                    perf.api.lab("guest");
                }
            }, 300);
            const done: Row[] = [];
            for (let s = AUTO.crowdMs / 1000; s > 0; s--) {
                if (dead) {
                    return;
                }
                setStatus(`test: tłok się zbiera… ${s} s`);
                await wait(1000);
            }
            // each part is measured right after "wszystko" (the crowd changes during the test: a part compared with the whole of the same moment)
            const measure = async (i: number, label: string): Promise<Row | null> => {
                if (dead) {
                    return null;
                }
                setProbe(i);
                setStatus(`${label}: ${PROBES[i][0]}`);
                await wait(AUTO.settleMs + AUTO.measureMs);
                const now = performance.now();
                const g = gapsRef.current.filter(x => x.at >= now - AUTO.measureMs);
                const span = Math.max(1, now - (g[0] ? g[0].at : now));
                return {
                    name: PROBES[i][0],
                    fps: (g.length * 1000) / span,
                    slow: g.filter(x => x.ms > 33.4).length / Math.max(1, g.length),
                    worst: g.reduce((m, x) => Math.max(m, x.ms), 0)
                };
            };
            const bases: Row[] = [];
            for (let i = 1; i < PROBES.length; i++) {
                const label = `test ${i}/${PROBES.length - 1}`;
                const base = await measure(0, label);
                const row = await measure(i, label);
                if (!base || !row) {
                    return;
                }
                bases.push(base);
                const avg = (k: "fps" | "slow" | "worst") => bases.reduce((m, r) => m + r[k], 0) / bases.length;
                done[0] = { name: "wszystko (śr.)", fps: avg("fps"), slow: avg("slow"), worst: Math.max(...bases.map(r => r.worst)) };
                done.push({ ...row, base: base.fps });
                setRows([...done]);
            }
            setProbe(0);
            setStatus(`test skończony · ${perf.api.getSim().passengers.length} osób · zrób zrzut ekranu`);
        };
        run();
        return () => {
            dead = true;
            window.clearInterval(feed);
        };
    }, []);

    return (
        <div style={{ position: "fixed", left: 4, bottom: 4, zIndex: PAGE.meter, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
            {PROBES[probe][1] ? <style>{PROBES[probe][1]}</style> : null}
            {status || rows.length ? (
                <div style={{ padding: "4px 8px", borderRadius: 4, font: "12px/1.5 monospace", color: "#fff", background: "rgba(0, 0, 0, 0.85)", pointerEvents: "none", whiteSpace: "pre" }}>
                    {[status, ...rows.map(r => `${r.name.padEnd(16)} ${r.fps.toFixed(0).padStart(3)}${r.base === undefined ? "     " : " /" + r.base.toFixed(0).padStart(3)} fps  slow ${(r.slow * 100).toFixed(0).padStart(3)}%  max ${r.worst.toFixed(0)} ms`)].join("\n")}
                </div>
            ) : null}
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <div
                    ref={box}
                    style={{
                        padding: "2px 6px",
                        borderRadius: 4,
                        font: "11px/1.4 monospace",
                        color: "#fff",
                        background: "rgba(0, 0, 0, 0.7)",
                        pointerEvents: "none"
                    }}
                >
                    …
                </div>
                <Btn small onClick={() => setProbe(p => (p + 1) % PROBES.length)} title="test: co zabiera klatki">
                    {PROBES[probe][0]}
                </Btn>
            </div>
        </div>
    );
};
