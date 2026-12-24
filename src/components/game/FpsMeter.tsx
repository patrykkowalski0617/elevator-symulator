import React, { useEffect, useRef } from "react";

// The frame meter for a real phone: add ?fps to the address. A small label in the corner shows, for the last 5 seconds, the frames a second,
// the longest frame and the share of frames that took longer than 33 ms (a picture that visibly jerks). It writes its text straight into the
// page once a second, so that it costs next to nothing and does not change what it measures.
export const wantsFpsMeter = (): boolean => typeof window !== "undefined" && /[?&]fps\b/.test(window.location.search);

const WINDOW_MS = 5000;

export const FpsMeter: React.FC = () => {
    const box = useRef<HTMLDivElement>(null);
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
        <div
            ref={box}
            style={{
                position: "fixed",
                left: 4,
                bottom: 4,
                zIndex: 100000,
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
    );
};
