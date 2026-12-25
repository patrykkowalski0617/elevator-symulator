import React, { useEffect, useRef, useState } from "react";
import { Btn } from "../ui";

// The frame meter for a real phone: add ?fps to the address. A small label in the corner shows, for the last 5 seconds, the frames a second,
// the longest frame and the share of frames that took longer than 33 ms (a picture that visibly jerks). It writes its text straight into the
// page once a second, so that it costs next to nothing and does not change what it measures.
export const wantsFpsMeter = (): boolean => typeof window !== "undefined" && /[?&]fps\b/.test(window.location.search);

const WINDOW_MS = 5000;

// The probe (only with ?fps): the button beside the label takes one part of the picture away (or stops one kind of work) at a time, so that on the
// phone itself one can see which part costs the frames. The game goes on as it was; only the looks change, until the button comes back to "wszystko".
// The parts are marked in the page with data-probe (Landscape: the sky and the weather, Xmas: the decorations).
const PROBES: [string, string][] = [
    ["wszystko", ""],
    ["bez nieba", "[data-probe=sky]{display:none!important}"],
    ["bez rozmycia", "[data-probe=sky],[data-probe=sky] *{filter:none!important}"],
    ["bez pogody", "[data-probe=weather]{display:none!important}"],
    ["bez ozdób", "[data-probe=xmas]{display:none!important}"],
    ["bez animacji", "*,*::before,*::after{animation-play-state:paused!important}"],
    ["bez cieni", "*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}"],
    ["bez ludzików", "[data-ls]{visibility:hidden!important}"],
    ["emoji bez filtra", "img.emo{filter:none!important}"]
];

export const FpsMeter: React.FC = () => {
    const box = useRef<HTMLDivElement>(null);
    const [probe, setProbe] = useState(0);
    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        let shown = last;
        const gaps: { at: number; ms: number }[] = [];
        const loop = (now: number) => {
            gaps.push({ at: now, ms: now - last });
            last = now;
            while (gaps.length && gaps[0].at < now - WINDOW_MS) {
                gaps.shift();
            }
            if (now - shown > 1000 && box.current) {
                shown = now;
                const span = Math.max(1, now - gaps[0].at);
                const fps = (gaps.length * 1000) / span;
                const worst = gaps.reduce((m, g) => Math.max(m, g.ms), 0);
                const slow = gaps.filter(g => g.ms > 33.4).length / Math.max(1, gaps.length);
                box.current.textContent = `${fps.toFixed(0)} fps · max ${worst.toFixed(0)} ms · slow ${(slow * 100).toFixed(0)}%`;
                box.current.style.background = slow > 0.05 || worst > 100 ? "rgba(170, 20, 20, 0.85)" : "rgba(0, 0, 0, 0.7)";
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, []);
    return (
        <div style={{ position: "fixed", left: 4, bottom: 4, zIndex: 100000, display: "flex", gap: 4, alignItems: "center" }}>
            {PROBES[probe][1] ? <style>{PROBES[probe][1]}</style> : null}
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
    );
};
