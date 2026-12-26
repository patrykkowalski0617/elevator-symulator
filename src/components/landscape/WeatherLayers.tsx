import React, { useMemo } from "react";
import styled, { css as scss } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { FX_KEYS, Fx, SeasonId, roll } from "../../game/weather";
import { isBedtime } from "../../game/bedtime";

/**
 * What falls and blows across the landscape: rain, snow, fog, lightning, the wind with what it carries, the sparkles of frost.
 * Every layer is drawn only when its weather is (and fades with it, so the sky changes slowly from one weather to the next);
 * all of it is soft and out of focus, like the rest of the landscape. Sizes are in the units the landscape sets (--vw, --vh, --bz),
 * so the same layers fit the whole window behind the tower and the small sky in the catalog.
 */

const svgUrl = (svg: string): string => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;

/** a tile of streaks of rain: straight lines that do not cross the edge of the tile, so that the tile can repeat and fall without a seam */
const rainTile = (w: number, h: number, n: number, len: number, width: number, col: string, seed: number, blur: number): string => {
    let lines = "";
    for (let i = 0; i < n; i++) {
        const x = 8 + roll(seed, i, 1) * (w - 16);
        const y = 4 + roll(seed, i, 2) * (h - len - 8);
        lines += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + len * (0.7 + roll(seed, i, 3) * 0.3)).toFixed(1)}" />`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><filter id="b" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="${blur}" /></filter></defs><g filter="url(#b)" stroke="${col}" stroke-width="${width}" stroke-linecap="round" fill="none">${lines}</g></svg>`;
};

/** a tile of flakes (round, soft): the circles stay inside the tile */
const snowTile = (size: number, n: number, rMin: number, rMax: number, seed: number, blur: number): string => {
    let dots = "";
    for (let i = 0; i < n; i++) {
        const r = rMin + roll(seed, i, 3) * (rMax - rMin);
        const x = r + 4 + roll(seed, i, 1) * (size - 2 * r - 8);
        const y = r + 4 + roll(seed, i, 2) * (size - 2 * r - 8);
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill-opacity="${(0.55 + roll(seed, i, 4) * 0.45).toFixed(2)}" />`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}" /></filter></defs><g filter="url(#b)" fill="#ffffff">${dots}</g></svg>`;
};

// the tiles are made once
const RAIN = [
    { w: 170, h: 210, n: 7, len: 26, width: 1, secs: 0.8, a: 0.4, blur: 0.3 },
    { w: 230, h: 280, n: 7, len: 44, width: 1.4, secs: 0.58, a: 0.55, blur: 0.5 },
    { w: 320, h: 380, n: 6, len: 74, width: 2, secs: 0.42, a: 0.5, blur: 1.1 },
    // a downpour (monsoon and storm): thick, fast streaks
    { w: 150, h: 240, n: 12, len: 54, width: 1.6, secs: 0.36, a: 0.62, blur: 0.6 },
    // the sheets of a storm: long, dense, quick
    { w: 120, h: 300, n: 16, len: 96, width: 1.2, secs: 0.3, a: 0.5, blur: 0.5 }
].map((l, i) => ({ ...l, bg: svgUrl(rainTile(l.w, l.h, l.n, l.len, l.width, "rgb(232,230,238)", 31 + i, l.blur)) }));
const SNOW = [
    { size: 220, n: 16, rMin: 1.1, rMax: 1.8, secs: 15, a: 0.8, blur: 0.4, sway: 5 },
    { size: 320, n: 12, rMin: 1.8, rMax: 2.8, secs: 10, a: 0.9, blur: 0.6, sway: 7 },
    { size: 440, n: 8, rMin: 3, rMax: 4.6, secs: 6.5, a: 0.85, blur: 1.6, sway: 9 }
].map((l, i) => ({ ...l, bg: svgUrl(snowTile(l.size, l.n, l.rMin, l.rMax, 71 + i, l.blur)) }));

const fall = keyframes`
    from { transform: translate3d(0, calc(-1 * var(--th)), 0); }
    to { transform: translate3d(0, 0, 0); }
`;
const sway = keyframes`
    from { transform: translate3d(calc(var(--sw) * -1), 0, 0); }
    to { transform: translate3d(var(--sw), 0, 0); }
`;
// a stroke: a quick flash, a dip, a second one, and the sky fades back (a second in all; two peaks at most, never more than three flashes in a second)
export const strikeFlash = keyframes`
    0% { opacity: 0; }
    4% { opacity: 0.85; }
    11% { opacity: 0.22; }
    17% { opacity: 0.7; }
    34% { opacity: 0.14; }
    100% { opacity: 0; }
`;
const blow = keyframes`
    from { transform: translate3d(calc(-8 * var(--vw)), var(--y0), 0) rotate(0deg); }
    to { transform: translate3d(calc(108 * var(--vw)), var(--y1), 0) rotate(var(--spin)); }
`;
const orbit = keyframes`
    from { transform: rotate(0deg) translateX(var(--r)) rotate(0deg); }
    to { transform: rotate(360deg) translateX(var(--r)) rotate(-360deg); }
`;
const gust = keyframes`
    from { transform: translate3d(calc(-45 * var(--vw)), 0, 0); }
    to { transform: translate3d(calc(120 * var(--vw)), 0, 0); }
`;
const mist = keyframes`
    from { transform: translate3d(calc(-30 * var(--vw)), 0, 0); }
    to { transform: translate3d(calc(30 * var(--vw)), 0, 0); }
`;
const glint = keyframes`
    0%, 100% { opacity: 0.1; transform: scale(0.6); }
    50% { opacity: 1; transform: scale(1.15); }
`;
const shimmer = keyframes`
    0%, 100% { transform: translate3d(0, 0, 0) skewX(0deg); }
    50% { transform: translate3d(calc(2px * var(--bz)), 0, 0) skewX(0.35deg); }
`;
/** the hills tremble in the hot air (a few pixels, slowly) */
export const heatTremble = scss`
    animation: ${shimmer} 2.6s ease-in-out infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const Layer = styled.div`
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    contain: layout paint;
`;
/** a field of something that falls: wider than the window, so that slanting it (the wind) leaves no bare corner */
const Slant = styled.div`
    position: absolute;
    top: 0;
    bottom: 0;
    overflow: hidden;
`;
/** the field that falls, slanted by this many degrees: padded on both sides only as much as the slant needs (a field wider than that is memory for nothing) */
const slanted = (deg: number): React.CSSProperties => {
    const pad = Math.ceil(50 * Math.tan((Math.abs(deg) * Math.PI) / 180) + 2);
    return { left: `calc(${-pad} * var(--vh))`, right: `calc(${-pad} * var(--vh))`, transform: `skewX(${deg}deg)` };
};
const Sway = styled.div`
    position: absolute;
    inset: 0;
    animation: ${sway} 4.5s ease-in-out infinite alternate;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Falling = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: calc(100% + var(--th));
    background-repeat: repeat;
    will-change: transform;
    animation: ${fall} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Strike = styled.div`
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
    animation: ${strikeFlash} 1.05s linear forwards;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        display: none;
    }
`;
const Bit = styled.i`
    position: absolute;
    left: 0;
    display: block;
    will-change: transform;
    animation: ${blow} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        display: none;
    }
`;
/** the center of a whirlwind: crosses the sky slowly; the leaves orbit inside it (flattened, so that the circle is seen from the side) */
const Swirl = styled.div`
    position: absolute;
    left: 0;
    width: 0;
    height: 0;
    will-change: transform;
    animation: ${gust} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        display: none;
    }
`;
const Spin = styled.i`
    position: absolute;
    left: 0;
    top: 0;
    display: block;
    will-change: transform;
    animation: ${orbit} linear infinite;
`;
const Wisp = styled.div`
    position: absolute;
    left: 0;
    will-change: transform;
    animation: ${gust} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        display: none;
    }
`;
const Mist = styled.div`
    position: absolute;
    left: 0;
    will-change: transform;
    animation: ${mist} ease-in-out infinite alternate;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Glint = styled.i`
    position: absolute;
    display: block;
    border-radius: 50%;
    background: radial-gradient(circle, #fff 0, rgba(215, 235, 255, 0.9) 35%, rgba(215, 235, 255, 0) 70%);
    animation: ${glint} 3s ease-in-out infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        opacity: 0.6;
    }
`;

/** what the wind carries, by season: [colors, width, height, border radius] (the sand of a dust storm whatever the season) */
const CARGO: { [k in SeasonId | "sand"]: { cols: string[]; w: number; h: number; r: string; v: number } } = {
    spring: { cols: ["#ffd9e6", "#ffc4d8", "#ffffff", "#f7b6cf"], w: 7, h: 5, r: "60% 40% 60% 40%", v: 1 }, // blossom petals
    summer: { cols: ["#ffffff", "#f4f1e6"], w: 3, h: 3, r: "50%", v: 1.3 }, // seeds and fluff
    autumn: { cols: ["#d9531c", "#f0961e", "#b9391a", "#e8bd2c", "#c46a1c"], w: 11, h: 7, r: "100% 0 100% 0", v: 1 }, // leaves
    winter: { cols: ["#ffffff", "#e9f2ff"], w: 3, h: 3, r: "50%", v: 1.3 }, // flurries
    wet: { cols: ["#5ea05a", "#3f8a4a", "#7cb85f"], w: 11, h: 6, r: "100% 0 100% 0", v: 1 }, // green leaves
    dry: { cols: ["#d8b27a", "#c79a5c"], w: 2, h: 2, r: "50%", v: 2 }, // grains of sand
    sand: { cols: ["#d8b27a", "#c79a5c", "#e0c08e"], w: 2, h: 2, r: "50%", v: 2 }
};
const BITS = Array.from({ length: 44 }, (_, i) => ({
    y0: 8 + roll(5, i, 1) * 84, // % of the height
    dy: (roll(5, i, 2) - 0.35) * 22,
    secs: 11 + roll(5, i, 3) * 11, // a leaf crosses the sky in 10 to 25 seconds: unhurried
    depth: roll(5, i, 8), // 0 near (big, very soft, faint), 1 far (small, sharper)
    at: roll(5, i, 4),
    spin: 360 + Math.round(roll(5, i, 5) * 720),
    k: roll(5, i, 6),
    c: roll(5, i, 7)
}));
// a whirlwind: a few leaves orbiting a point that itself drifts across the sky; each leaf has its own radius, speed and phase
const SWIRL = Array.from({ length: 14 }, (_, i) => ({
    r: 2.2 + roll(6, i, 1) * 5.5, // vmin
    secs: 2.8 + roll(6, i, 2) * 2.6,
    at: roll(6, i, 3),
    lift: (roll(6, i, 4) - 0.5) * 7, // vh above or below the middle
    k: roll(6, i, 5),
    c: roll(6, i, 6)
}));
const SWIRLS = [
    { y: 58, secs: 34, at: 0.1 },
    { y: 40, secs: 46, at: 0.6 }
];
const WISPS = [
    { top: 14, w: 46, h: 2.2, secs: 7, at: 0.1, a: 0.5 },
    { top: 31, w: 60, h: 2.6, secs: 9, at: 0.55, a: 0.42 },
    { top: 47, w: 40, h: 2, secs: 6, at: 0.8, a: 0.4 },
    { top: 62, w: 54, h: 2.4, secs: 8, at: 0.35, a: 0.35 }
];
const MISTS = [
    { top: 38, h: 26, secs: 70, at: 0.2, a: 0.55 },
    { top: 54, h: 30, secs: 95, at: 0.7, a: 0.6 },
    { top: 66, h: 28, secs: 120, at: 0.45, a: 0.7 }
];
const GLINTS = Array.from({ length: 34 }, (_, i) => ({ x: roll(9, i, 1) * 100, y: 56 + roll(9, i, 2) * 40, s: 3 + roll(9, i, 3) * 5, d: roll(9, i, 4) * 3, secs: 2.2 + roll(9, i, 5) * 2.5 }));

const css = (c: number[], a = 1): string => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;

// a fork of lightning: one zigzag with a branch, white with a pale blue glow
const BOLT = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", top: 0, height: "62%", width: "9%" }}>
        <path d="M58,0 L40,26 L54,28 L30,58 L46,60 L18,100 L38,56 L24,54 L44,24 L32,22 Z" fill="rgba(190, 210, 255, 0.55)" stroke="rgba(190, 210, 255, 0.5)" strokeWidth="9" strokeLinejoin="round" />
        <path d="M58,0 L40,26 L54,28 L30,58 L46,60 L18,100 L38,56 L24,54 L44,24 L32,22 Z" fill="#ffffff" />
        <path d="M44,40 L62,56 L54,58 L72,80" stroke="#ffffff" strokeWidth="2.2" fill="none" />
    </svg>
);

/** the flash of a stroke of lightning over the whole picture (the sky, the hills and the ground): the sky is lit from the place of the stroke, the clouds glow, and a fork is seen on some of them */
export const StrikeLayer: React.FC<{ strike: { n: number; x: number; fork: boolean } | null }> = ({ strike }) =>
    strike ? (
        <Strike
            key={strike.n}
            style={{
                background: `radial-gradient(ellipse 120% 90% at ${strike.x}% 14%, rgba(255, 255, 255, 0.95) 0, rgba(226, 232, 255, 0.82) 38%, rgba(196, 208, 255, 0.62) 100%)`
            }}
        >
            {strike.fork ? <div style={{ position: "absolute", left: `${strike.x - 4}%`, top: 0, width: "100%", height: "100%" }}>{BOLT}</div> : null}
        </Strike>
    ) : null;

interface Props {
    fx: Fx;
    season: SeasonId;
    /** 0 (night) .. 1 (day): snow and mist are not as white in the dark */
    lum: number;
    fogCol: number[];
    /** a light version for a phone or a weak machine: fewer layers, fewer things in the air */
    lite: boolean;
    /** which way the wind blows (1: to the right, -1: to the left): everything that falls or flies leans and goes that way */
    dir: 1 | -1;
}

/** the layers that go in front of the hills */
export const WeatherFront: React.FC<Props> = React.memo(({ fx, season, lum, fogCol, lite, dir }) => {
    const wind = fx.wind;
    const slant = dir * (6 + wind * 26);
    const cargo = fx.dust > 0.35 ? CARGO.sand : CARGO[season];
    const nBits = fx.wind > 0.15 ? Math.round((lite ? 6 : 10) + (lite ? 10 : 30) * fx.wind) : 0;
    // in a strong wind some of them are caught in a whirl (bigger things only: leaves and petals; not for sand and flurries, which are too small to be seen turning)
    const whirl = fx.wind >= 0.6 && cargo.w >= 7 ? (lite ? 1 : 2) : 0;
    const bright = 0.55 + 0.45 * lum;
    // the sun peeks through a shower, by day: a rainbow (not in a steady rain, and never in the dark)
    const rainbow = lum > 0.6 && !isBedtime() ? Math.round(Math.min(1, fx.rain / 0.3) * Math.max(0, 1 - fx.rain * 1.4) * 0.9 * 20) / 20 : 0;
    return (
        <>
            {fx.fog > 0.02 ? (
                <Layer style={{ opacity: fx.fog }}>
                    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${css(fogCol, 0.92)} 0%, ${css(fogCol, 0.62)} 42%, ${css(fogCol, 0.3)} 75%, ${css(fogCol, 0.22)} 100%)` }} />
                    {MISTS.slice(0, lite ? 2 : 3).map((m, i) => (
                        <Mist
                            key={i}
                            style={{
                                top: `${m.top}%`,
                                width: "100%",
                                height: `${m.h}%`,
                                opacity: m.a,
                                animationDuration: `${m.secs}s`,
                                animationDelay: `-${m.at * m.secs}s`,
                                background: `radial-gradient(ellipse 60% 50% at 50% 50%, ${css(fogCol, 0.95)} 0, ${css(fogCol, 0)} 100%)`
                            }}
                        />
                    ))}
                </Layer>
            ) : null}
            {fx.haze > 0.02 ? (
                <Layer style={{ opacity: fx.haze, background: `linear-gradient(to top, rgba(255, 232, 186, ${0.5 * (0.4 + 0.6 * lum)}) 0%, rgba(255, 240, 210, ${0.3 * (0.4 + 0.6 * lum)}) 50%, rgba(255, 250, 235, ${0.2 * lum}) 100%)` }} />
            ) : null}
            {fx.dust > 0.02 ? (
                <Layer style={{ opacity: fx.dust, background: `linear-gradient(to top, rgba(205, 158, 98, ${0.62 * (0.35 + 0.65 * lum)}) 0%, rgba(214, 170, 112, ${0.46 * (0.35 + 0.65 * lum)}) 55%, rgba(222, 184, 130, ${0.4 * (0.35 + 0.65 * lum)}) 100%)` }} />
            ) : null}
            {fx.cold > 0.02 ? (
                <Layer style={{ opacity: fx.cold, background: `linear-gradient(to bottom, rgba(170, 205, 255, ${0.16 * (0.5 + 0.5 * lum)}) 0%, rgba(190, 215, 255, 0) 55%, rgba(225, 238, 255, ${0.3 * (0.5 + 0.5 * lum)}) 100%), radial-gradient(ellipse 85% 85% at 50% 50%, rgba(255,255,255,0) 55%, rgba(215, 232, 255, ${0.3 * (0.5 + 0.5 * lum)}) 100%)` }}>
                    {GLINTS.slice(0, lite ? 12 : 34).map((g, i) => (
                        <Glint key={i} style={{ left: `${g.x}%`, top: `${g.y}%`, width: `calc(${g.s}px * var(--bz))`, height: `calc(${g.s}px * var(--bz))`, animationDelay: `-${g.d}s`, animationDuration: `${g.secs}s` }} />
                    ))}
                </Layer>
            ) : null}
            {rainbow > 0.03 ? (
                <Layer style={{ opacity: rainbow }}>
                    <div
                        style={{
                            position: "absolute",
                            left: "34%",
                            bottom: "26%",
                            width: "62%",
                            height: "52%",
                            background:
                                "radial-gradient(ellipse 50% 100% at 50% 100%, transparent 0, transparent 80%, rgba(255,105,105,0.55) 82%, rgba(255,170,90,0.55) 84.5%, rgba(255,230,110,0.55) 87%, rgba(120,220,140,0.5) 89.5%, rgba(110,190,255,0.55) 92%, rgba(160,140,255,0.5) 94.5%, transparent 97%)"
                        }}
                    />
                </Layer>
            ) : null}
            {fx.rain > 0.02 ? (
                <Layer style={{ opacity: Math.min(1, fx.rain * 1.15) * (0.5 + 0.5 * bright) }}>
                    <Slant style={slanted(slant)}>
                        {RAIN.map((l, i) =>
                            // the lighter the rain, the fewer of the layers: a drizzle is only the thin far one and the middle
                            (i === 2 && fx.rain < 0.55) || (i === 3 && fx.rain < 0.85) || (i === 4 && (fx.bolt < 0.5 || lite)) || (lite && i === 0) ? null : (
                                <Falling
                                    key={i}
                                    style={{
                                        ["--th" as any]: `calc(${l.h}px * var(--bz))`,
                                        backgroundImage: l.bg,
                                        backgroundSize: `calc(${l.w}px * var(--bz)) calc(${l.h}px * var(--bz))`,
                                        animationDuration: `${l.secs * (1.25 - 0.35 * fx.rain)}s`,
                                        opacity: l.a * (i === 1 ? 0.6 + 0.4 * fx.rain : 1)
                                    }}
                                />
                            )
                        )}
                    </Slant>
                </Layer>
            ) : null}
            {fx.snow > 0.02 ? (
                <Layer style={{ opacity: Math.min(1, fx.snow * 1.2) * bright }}>
                    <Slant style={slanted(dir * (2 + wind * 30))}>
                        {SNOW.map((l, i) => lite && i === 0 ? null : (
                            <Sway key={i} style={{ ["--sw" as any]: `calc(${l.sway * (1 - wind * 0.6)}px * var(--bz) * 3)`, animationDuration: `${3.5 + i * 1.7}s` }}>
                                <Falling
                                    style={{
                                        ["--th" as any]: `calc(${l.size}px * var(--bz))`,
                                        backgroundImage: l.bg,
                                        backgroundSize: `calc(${l.size}px * var(--bz)) calc(${l.size}px * var(--bz))`,
                                        animationDuration: `${l.secs * (1 - 0.5 * wind)}s`,
                                        opacity: l.a * (i === 0 ? 1 : 0.35 + 0.65 * fx.snow)
                                    }}
                                />
                            </Sway>
                        ))}
                    </Slant>
                </Layer>
            ) : null}
            {nBits > 0 ? (
                <Layer style={{ opacity: Math.min(1, fx.wind * 1.3) * (0.4 + 0.6 * bright), transform: dir < 0 ? "scaleX(-1)" : undefined }}>
                    {WISPS.slice(0, lite ? 2 : 4).map((w, i) => (
                        <Wisp
                            key={i}
                            style={{
                                top: `${w.top}%`,
                                width: `calc(${w.w} * var(--vw))`,
                                height: `calc(${w.h} * var(--vh))`,
                                animationDuration: `${w.secs}s`,
                                animationDelay: `-${w.at * w.secs}s`,
                                opacity: w.a,
                                background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,255,255,0.9) 0, rgba(255,255,255,0) 100%)"
                            }}
                        />
                    ))}
                    {SWIRLS.slice(0, whirl).map((w, wi) => (
                        <Swirl key={wi} style={{ top: `${w.y}%`, animationDuration: `${w.secs}s`, animationDelay: `-${w.at * w.secs}s`, opacity: Math.min(1, (fx.wind - 0.5) * 2.2) }}>
                            <div style={{ position: "absolute", left: 0, top: 0, transform: "scaleY(0.45)" }}>
                                {SWIRL.slice(0, lite ? 7 : 14).map((l, i) => (
                                    <Spin
                                        key={i}
                                        style={{
                                            ["--r" as any]: `calc(${l.r} * var(--vmin))`,
                                            marginTop: `calc(${l.lift} * var(--vh))`,
                                            width: `calc(${cargo.w * (0.9 + l.k * 0.7)}px * var(--bz))`,
                                            height: `calc(${cargo.h * (0.9 + l.k * 0.7)}px * var(--bz))`,
                                            borderRadius: cargo.r,
                                            background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${cargo.cols[Math.floor(l.c * cargo.cols.length)]} 0, ${cargo.cols[Math.floor(l.c * cargo.cols.length)]} 45%, transparent 100%)`,
                                            animationDuration: `${l.secs}s`,
                                            animationDelay: `-${(l.at + wi * 0.37) * l.secs}s`
                                        }}
                                    />
                                ))}
                            </div>
                        </Swirl>
                    ))}
                    {BITS.slice(0, nBits).map((b, i) => (
                        <Bit
                            key={i}
                            style={{
                                top: `${b.y0}%`,
                                // the near ones are big, very soft and faint; the far ones small and sharper (the soft edge is a gradient: no filter to draw)
                                width: `calc(${cargo.w * (0.8 + b.k * 0.6) * (1.9 - b.depth * 0.9)}px * var(--bz))`,
                                height: `calc(${cargo.h * (0.8 + b.k * 0.6) * (1.9 - b.depth * 0.9)}px * var(--bz))`,
                                borderRadius: cargo.r,
                                opacity: 0.45 + 0.5 * b.depth,
                                background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${cargo.cols[Math.floor(b.c * cargo.cols.length)]} 0, ${cargo.cols[Math.floor(b.c * cargo.cols.length)]} ${Math.round(25 + b.depth * 40)}%, transparent 100%)`,
                                animationDuration: `${(b.secs * (1.25 - 0.4 * fx.wind)) / cargo.v}s`,
                                animationDelay: `-${b.at * b.secs}s`,
                                ["--y0" as any]: "0px",
                                ["--y1" as any]: `calc(${b.dy} * var(--vh))`,
                                ["--spin" as any]: `${b.spin}deg`
                            }}
                        />
                    ))}
                </Layer>
            ) : null}
        </>
    );
}, (a, b) => a.season === b.season && a.lum === b.lum && a.lite === b.lite && a.dir === b.dir && a.fogCol.join() === b.fogCol.join() && FX_KEYS.every(k => a.fx[k] === b.fx[k]));

/** an overcast lid over the sky (above the sun, under the clouds): a gradient from a ceiling of cloud (`col`) down to nothing at the horizon (`low`: its color there) */
export const Deck: React.FC<{ deck: number; col: number[]; low: number[] }> = ({ deck, col, low }) => {
    const a = Math.min(0.97, deck);
    const bg = useMemo(
        () => `linear-gradient(180deg, ${css(col, a)} 0%, ${css(col, a * 0.88)} 45%, ${css(low, a * 0.5)} 78%, ${css(low, a * 0.12)} 100%)`,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [a, Math.round(col[0] / 3), Math.round(col[1] / 3), Math.round(col[2] / 3), Math.round(low[0] / 3), Math.round(low[1] / 3), Math.round(low[2] / 3)]
    );
    return <Layer style={{ background: bg }} />;
};
