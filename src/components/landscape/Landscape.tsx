import React, { useContext, useMemo } from "react";
import styled, { keyframes } from "styled-components";
import { ShaftContext } from "../../context";
import { hourAt } from "../../game/clock";

/**
 * The landscape behind the building: a soft, blurred sky with the sun or the moon, drifting clouds and layers of hills.
 * It follows the clock of the game (sim.clockH) and is meant to be pretty, not to be read: nothing in it has a hard edge.
 * Day: blue sky and white clouds. Night: a deep blue with a warm glow on the horizon, a silver moon and a few sleepy stars.
 */

type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

interface Key {
    h: number;
    top: string;
    mid: string;
    bot: string;
    /** three layers of hills, far to near */
    far: string;
    hill: string;
    near: string;
    cloud: string;
    /** how much of the clouds is seen (0..1) */
    cloudA: number;
    stars: number;
}

// the colours of the hours (the game clock: 0..24); the last key repeats the first one so the day wraps round smoothly
const KEYS: Key[] = [
    { h: 0, top: "#1b2650", mid: "#2d4373", bot: "#8a6b70", far: "#3b5078", hill: "#2f4363", near: "#222f4d", cloud: "#6f7fa0", cloudA: 0.42, stars: 1 },
    { h: 4.5, top: "#243060", mid: "#4a5c8c", bot: "#cf8a72", far: "#56688c", hill: "#3f4f70", near: "#2b3957", cloud: "#9aa0b8", cloudA: 0.5, stars: 0.7 },
    { h: 6.3, top: "#5878b8", mid: "#e2a28f", bot: "#ffc890", far: "#c39aa0", hill: "#9a8088", near: "#6b5a68", cloud: "#ffc9a8", cloudA: 0.75, stars: 0 },
    { h: 9, top: "#4a8cd4", mid: "#8cbdea", bot: "#d7e8f2", far: "#a2bfd3", hill: "#82a995", near: "#648d70", cloud: "#ffffff", cloudA: 0.88, stars: 0 },
    { h: 12.5, top: "#3d84d6", mid: "#7db8ec", bot: "#cfe6f6", far: "#9cbbd2", hill: "#7ea88f", near: "#5f8c6c", cloud: "#ffffff", cloudA: 0.9, stars: 0 },
    { h: 16, top: "#4688d0", mid: "#94c0e6", bot: "#f0e6cf", far: "#aebfcc", hill: "#88a78e", near: "#66896a", cloud: "#fffaf0", cloudA: 0.88, stars: 0 },
    { h: 18, top: "#4a5a9e", mid: "#df917f", bot: "#ffb870", far: "#b8909e", hill: "#8b6b7c", near: "#5f4a5e", cloud: "#ffc2a0", cloudA: 0.8, stars: 0 },
    { h: 19.6, top: "#28336a", mid: "#52618f", bot: "#d88a66", far: "#66688e", hill: "#4a5476", near: "#34405f", cloud: "#c0948f", cloudA: 0.6, stars: 0.5 },
    { h: 21.5, top: "#1b2650", mid: "#2d4373", bot: "#8a6b70", far: "#3b5078", hill: "#2f4363", near: "#222f4d", cloud: "#6f7fa0", cloudA: 0.42, stars: 1 },
    { h: 24, top: "#1b2650", mid: "#2d4373", bot: "#8a6b70", far: "#3b5078", hill: "#2f4363", near: "#222f4d", cloud: "#6f7fa0", cloudA: 0.42, stars: 1 }
];

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1): string => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const paletteAt = (hour: number) => {
    const h = ((hour % 24) + 24) % 24;
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) {
        i++;
    }
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const t = smooth((h - a.h) / (b.h - a.h));
    const c = (k: "top" | "mid" | "bot" | "far" | "hill" | "near" | "cloud") => mix(hex(a[k]), hex(b[k]), t);
    return {
        top: c("top"),
        mid: c("mid"),
        bot: c("bot"),
        far: c("far"),
        hill: c("hill"),
        near: c("near"),
        cloud: c("cloud"),
        cloudA: a.cloudA + (b.cloudA - a.cloudA) * t,
        stars: a.stars + (b.stars - a.stars) * t
    };
};

/** the sun climbs from 6 to 18, the moon from 18 to 6: 0 at the horizon on the left, 1 at the horizon on the right */
const arc = (hour: number) => {
    const h = ((hour % 24) + 24) % 24;
    const sun = h >= 6 && h < 18;
    const t = sun ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12);
    const alt = Math.sin(Math.PI * t);
    return { sun, x: 12 + t * 76, y: 60 - alt * 46, alt, fade: Math.min(1, Math.sqrt(alt) * 1.6) };
};

const drift = keyframes`
    from { transform: translate3d(-60vw, 0, 0); }
    to { transform: translate3d(135vw, 0, 0); }
`;
const breathe = keyframes`
    0%, 100% { transform: scale(1, 1); }
    50% { transform: scale(1.12, 0.92); }
`;
const twinkle = keyframes`
    0%, 100% { opacity: 0.35; }
    50% { opacity: 1; }
`;

const Root = styled.div`
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    pointer-events: none;
`;
const Sky = styled.div`
    position: absolute;
    inset: 0;
`;
const Orb = styled.div`
    position: absolute;
    width: 110vmin;
    height: 110vmin;
    margin: -55vmin 0 0 -55vmin;
    transition: left 0.8s linear, top 0.8s linear, opacity 0.8s linear;
    filter: blur(5px);
`;
const Star = styled.i`
    position: absolute;
    display: block;
    border-radius: 50%;
    background: #f4f1ee;
    animation: ${twinkle} 6s ease-in-out infinite;
`;
const Cloud = styled.div`
    position: absolute;
    left: 0;
    will-change: transform;
    animation: ${drift} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        transform: translate3d(30vw, 0, 0);
    }
`;
const CloudBody = styled.div`
    width: 100%;
    height: 100%;
    animation: ${breathe} ease-in-out infinite alternate;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Hills = styled.svg`
    position: absolute;
    left: -3%;
    width: 106%;
    bottom: -2%;
    overflow: visible;
`;

// ---- clouds: each one a few overlapping soft blobs, blurred. Far ones are small, high, slow and faint; near ones big and quicker.
interface CloudSpec {
    top: number; // % of the height
    w: number; // vw
    h: number; // vh
    secs: number;
    at: number; // 0..1: how far along the drift it starts
    blur: number;
    k: number; // strength
    blobs: Array<[number, number, number, number]>; // x%, y%, rx%, ry%
}
const CLOUDS: CloudSpec[] = [
    { top: 6, w: 34, h: 15, secs: 520, at: 0.12, blur: 22, k: 0.55, blobs: [[22, 60, 22, 34], [48, 42, 28, 44], [74, 60, 24, 34]] },
    { top: 16, w: 42, h: 18, secs: 430, at: 0.55, blur: 24, k: 0.5, blobs: [[18, 58, 20, 32], [40, 40, 24, 42], [64, 52, 26, 38], [84, 64, 16, 26]] },
    { top: 3, w: 26, h: 11, secs: 600, at: 0.8, blur: 18, k: 0.45, blobs: [[30, 56, 28, 40], [64, 50, 30, 40]] },
    { top: 27, w: 48, h: 20, secs: 340, at: 0.3, blur: 20, k: 0.7, blobs: [[16, 62, 18, 30], [36, 44, 22, 42], [58, 36, 24, 46], [80, 58, 20, 32]] },
    { top: 12, w: 38, h: 16, secs: 380, at: 0.92, blur: 20, k: 0.6, blobs: [[24, 58, 24, 36], [52, 44, 26, 44], [78, 60, 20, 30]] },
    { top: 35, w: 56, h: 22, secs: 280, at: 0.68, blur: 18, k: 0.8, blobs: [[14, 64, 16, 28], [34, 46, 22, 42], [56, 40, 24, 44], [78, 56, 22, 36]] },
    { top: 22, w: 30, h: 13, secs: 470, at: 0.4, blur: 20, k: 0.5, blobs: [[28, 58, 26, 38], [62, 48, 28, 40]] }
];

const STARS = Array.from({ length: 110 }, (_, i) => {
    // a fixed pseudo random scatter (the same every time)
    const r = (n: number) => {
        const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
        return x - Math.floor(x);
    };
    return { x: r(1) * 100, y: r(2) * 50, s: 1 + Math.floor(r(3) * 2.2) * 0.5, d: r(4) * 6, o: 0.5 + r(5) * 0.5 };
});

const HILL_FAR = "M0,150 C120,96 250,128 380,104 S620,70 760,112 S940,96 1000,84 L1000,300 L0,300 Z";
const HILL_MID = "M0,196 C140,150 260,206 420,168 S690,138 820,176 S960,168 1000,160 L1000,300 L0,300 Z";
const HILL_NEAR = "M0,240 C160,214 300,258 470,232 S760,206 880,236 S970,238 1000,232 L1000,300 L0,300 Z";

const LandscapeView: React.FC<{ hour: number }> = React.memo(({ hour }) => {
    const p = useMemo(() => paletteAt(hour), [hour]);
    const o = arc(hour);
    // the clouds are tinted in coarser steps than the sky (they are blurred layers: repainting them is the dearest thing here)
    const cp = useMemo(() => paletteAt(Math.round(hour * 4) / 4), [Math.round(hour * 4)]); // eslint-disable-line react-hooks/exhaustive-deps

    const sunCol: RGB = mix([255, 150, 80], [255, 246, 214], Math.min(1, o.alt * 1.5));
    const moonCol: RGB = [212, 224, 244]; // silver, a little cool: not yellow, whatever the warm horizon behind it does
    const orb = o.sun ? sunCol : moonCol;
    const glowA = o.sun ? 0.5 : 0.2;
    const coreR = o.sun ? 1.8 : 2.2; // % of the orb box
    const orbBg = !o.sun
        ? // the moon: a clear silver disc with a thin cold halo
          `radial-gradient(circle, ${css([250, 252, 255], 1)} 0, ${css([232, 237, 248], 1)} 2.1%, ${css([196, 206, 226], 1)} 2.3%, ${css(orb, 0.3)} 2.9%, ${css(orb, 0.11)} 6%, ${css(orb, 0.03)} 15%, ${css(orb, 0)} 30%)`
        : `radial-gradient(circle, ${css([255, 255, 240], 0.98)} 0, ${css(orb, 0.85)} ${coreR}%, ${css(orb, glowA)} ${coreR * 2.6}%, ${css(orb, glowA * 0.4)} ${coreR * 7}%, ${css(orb, glowA * 0.12)} 30%, ${css(orb, 0)} 50%)`;

    return (
        <Root aria-hidden="true">
            <Sky style={{ background: `linear-gradient(180deg, ${css(p.top)} 0%, ${css(p.mid)} 52%, ${css(p.bot)} 82%)` }} />
            {p.stars > 0.02 ? (
                <div style={{ position: "absolute", inset: 0, opacity: p.stars * 0.85 }}>
                    {STARS.map((s, i) => (
                        <Star key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o, animationDelay: `-${s.d}s`, animationDuration: `${5 + s.d}s` }} />
                    ))}
                </div>
            ) : null}
            <Orb style={{ filter: o.sun ? undefined : "blur(0.6px)", left: `${o.x}vw`, top: `${o.y}vh`, opacity: o.fade, background: orbBg }} />
            <div style={{ position: "absolute", inset: 0 }}>
                {CLOUDS.map((c, i) => (
                    <Cloud
                        key={i}
                        style={{
                            top: `${c.top}%`,
                            width: `${c.w}vw`,
                            height: `${c.h}vh`,
                            animationDuration: `${c.secs}s`,
                            animationDelay: `-${c.at * c.secs}s`,
                            opacity: Math.min(1, cp.cloudA * (0.55 + c.k * 0.6)),
                            filter: `blur(${c.blur}px)`
                        }}
                    >
                        <CloudBody
                            style={{
                                animationDuration: `${50 + i * 13}s`,
                                background: c.blobs
                                    .map(([x, y, rx, ry]) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, ${css(cp.cloud, 0.95)} 0, ${css(cp.cloud, 0.55)} 55%, ${css(cp.cloud, 0)} 100%)`)
                                    .join(", ")
                            }}
                        />
                    </Cloud>
                ))}
            </div>
            {/* the hills: blurred, the farther the blurrier and the hazier */}
            <Hills viewBox="0 0 1000 300" preserveAspectRatio="none" style={{ height: "46vh" }}>
                <defs>
                    <filter id="ls-b1" x="-5%" y="-30%" width="110%" height="160%">
                        <feGaussianBlur stdDeviation="9" />
                    </filter>
                    <filter id="ls-b2" x="-5%" y="-30%" width="110%" height="160%">
                        <feGaussianBlur stdDeviation="5" />
                    </filter>
                    <filter id="ls-b3" x="-5%" y="-30%" width="110%" height="160%">
                        <feGaussianBlur stdDeviation="2.5" />
                    </filter>
                </defs>
                <path d={HILL_FAR} fill={css(p.far)} filter="url(#ls-b1)" />
                <path d={HILL_MID} fill={css(p.hill)} filter="url(#ls-b2)" />
                <path d={HILL_NEAR} fill={css(p.near)} filter="url(#ls-b3)" />
            </Hills>
        </Root>
    );
});

const Landscape: React.FC = () => {
    const { sim } = useContext(ShaftContext);
    // no clock yet (the menu): the hour the game starts at, so pressing play does not make the sky jump. Quantized, so it repaints about twice a second at most
    // ?skyhour=19.5 in the address shows the landscape at that hour (to look at it)
    const forced = parseFloat(new URLSearchParams(window.location.search).get("skyhour") || "");
    const h = !isNaN(forced) ? forced : sim.clockH < 0 ? hourAt(0) : Math.round(sim.clockH * 20) / 20;
    return <LandscapeView hour={h} />;
};

export default Landscape;
