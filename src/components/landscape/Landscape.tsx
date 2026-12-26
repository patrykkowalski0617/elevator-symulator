import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { BuildingContext, GameApiContext, ShaftSlowContext } from "../../context";
import BuildingContextProvider from "../../context/BuildingContext";
import ShaftContextProvider from "../../context/ShaftContext";
import { NoXmas } from "../xmas/Xmas";
import { BuildingView } from "../building/Building";
import { DESK_BW, DESK_TOP } from "../../layout";
import { maxFloorPx } from "../building/BuildingStyled";
import { hourAt } from "../../game/clock";
import { Fx, Resolved, SeasonId, skyHour, snowCover } from "../../game/weather";
import { Strike, emitStrike, nextStrike, publishWeather, rollWeatherSeed, useWeather, useWeatherSettings } from "../../game/weatherStore";
import { Deck, StrikeLayer, WeatherFront, heatTremble } from "./WeatherLayers";
import { thunder } from "../../game/sound";
import { PAGE, PREVIEW } from "../../layers";

/**
 * The landscape behind the building: a soft, blurred sky with the sun or the moon, drifting clouds and layers of hills.
 * It follows the clock of the game (sim.clockH) and is meant to be pretty, not to be read: nothing in it has a hard edge.
 * Day: blue sky and white clouds. Night: a deep blue with a warm glow on the horizon, a silver moon and a few sleepy stars.
 * The season colors the hills (fresh green, deep green, red and gold, snow, lush, ochre) and the weather changes the sky (see game/weather.ts):
 * the clear, sunny sky of the summer is the base that everything else is a change of.
 * Sizes are not in vw and vh but in --vw, --vh and --vmin (and the blur in --bz): in the window they are 1vw, 1vh, 1vmin and 1, and the small
 * sky of the catalog sets them for its own box, so that the same landscape fits both.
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

// the colors of the hours (the game clock: 0..24); the last key repeats the first one so the day wraps round smoothly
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
const arc = (hour: number, peak = 1) => {
    const h = ((hour % 24) + 24) % 24;
    const sun = h >= 6 && h < 18;
    const t = sun ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12);
    const alt = Math.sin(Math.PI * t) * peak;
    return { sun, x: 12 + t * 76, y: 60 - alt * 46, alt, fade: Math.min(1, Math.sqrt(alt) * 1.6) };
};

const drift = keyframes`
    from { transform: translate3d(calc(-60 * var(--vw)), 0, 0); }
    to { transform: translate3d(calc(135 * var(--vw)), 0, 0); }
`;
const breathe = keyframes`
    0%, 100% { transform: scale(1, 1); }
    50% { transform: scale(1.12, 0.92); }
`;
const twinkle = keyframes`
    0%, 100% { opacity: 0.35; }
    50% { opacity: 1; }
`;

const Root = styled.div.attrs({ "data-probe": "sky" })`
    position: fixed;
    inset: 0;
    z-index: ${PAGE.landscape};
    overflow: hidden;
    pointer-events: none;
`;
const Sky = styled.div`
    position: absolute;
    inset: 0;
`;
const Orb = styled.div`
    position: absolute;
    width: calc(110 * var(--vmin));
    height: calc(110 * var(--vmin));
    margin: calc(-55 * var(--vmin)) 0 0 calc(-55 * var(--vmin));
    /* the sun and the moon glide on a layer of their own (left / top would paint the big blurred disc again on every frame of the glide) */
    left: 0;
    top: 0;
    will-change: transform, opacity;
    transition: transform 0.8s linear, opacity 0.8s linear;
`;
/* the disc itself, blurred: the blur is on this inner box, not on the gliding layer, so that the browser draws it once into the layer's picture
   (a blur on the layer itself is drawn again by the graphics chip on every frame of the screen) */
const OrbDisc = styled.div`
    position: absolute;
    inset: 0;
    filter: blur(calc(5px * var(--bz)));
`;
/**
 * The stars twinkle in a few groups, not one by one: a hundred separate animations cost the browser a style update each, every frame
 * (measured: about half of the main thread at night), while a group is one layer whose opacity the compositor animates.
 */
const STAR_GROUPS = 3;
const StarGroup = styled.div`
    /* the stars are in the upper half of the sky: a layer of that size only (a full-screen layer for each group is a lot to blend every frame) */
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 50%;
    will-change: opacity;
    animation: ${twinkle} 6s ease-in-out infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Star = styled.i`
    position: absolute;
    display: block;
    border-radius: 50%;
    background: #f4f1ee;
`;
const Cloud = styled.div`
    position: absolute;
    left: 0;
    will-change: transform;
    animation: ${drift} linear infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        transform: translate3d(calc(30 * var(--vw)), 0, 0);
    }
`;
const CloudBody = styled.div`
    width: 100%;
    height: 100%;
    animation: ${breathe} ease-in-out infinite alternate;
    /* the blobs, blurred: the blur sits on this inner box (drawn once into the picture of the breathing layer), not on the drifting layer
       (where the graphics chip would blur the cloud again on every frame) */
    & > i {
        display: block;
        width: 100%;
        height: 100%;
    }
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;
const Hills = styled.div<{ trembling: boolean }>`
    position: absolute;
    left: -3%;
    width: 106%;
    bottom: -2%;
    ${p => (p.trembling ? heatTremble : "")}
`;
/* one hill: a plain colour seen through its blurred shape. The blur is in the mask picture, which never changes, so the browser draws it once and keeps it;
   only the colour changes with the hour (a blurred SVG path was blurred again at every repaint of the sky: on an old phone that was most of the cost of
   the whole sky). A colour through a blurred shape is the same picture as a blurred shape of that colour. */
const Hill = styled.i<{ $mask: string }>`
    position: absolute;
    inset: 0;
    -webkit-mask-image: ${p => p.$mask};
    mask-image: ${p => p.$mask};
    -webkit-mask-size: 100% 100%;
    mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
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
/** the blurred shape of a hill as a mask picture (the farther the blurrier) */
const hillMask = (d: string, blur: number): string =>
    `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 300" preserveAspectRatio="none"><filter id="b" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="${blur}"/></filter><path d="${d}" filter="url(#b)"/></svg>`
    )}")`;
const HILL_MASKS = [hillMask(HILL_FAR, 9), hillMask(HILL_MID, 5), hillMask(HILL_NEAR, 2.5)];

// ---- the weather and the season on the colors -----------------------------------------------------------------------------

const luma = (c: RGB): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const clamp = (c: RGB): RGB => [Math.min(255, Math.max(0, c[0])), Math.min(255, Math.max(0, c[1])), Math.min(255, Math.max(0, c[2]))];
/** nothing in the sky goes gray: a cloudy sky turns pearly (lighter, a little cool and lilac), never a dull neutral */
const grayOf = (c: RGB, k: number): RGB => {
    const l = luma(c);
    return mix(c, clamp([l * 0.96 + 26 * Math.min(1, l / 150), l * 1.0 + 30 * Math.min(1, l / 150), l * 1.1 + 40 * Math.min(1, l / 150)]), k);
};
/** a color toward a tint, keeping its own light (the night stays dark whatever the tint is) */
const toward = (c: RGB, tint: RGB, k: number): RGB => {
    if (k <= 0) {
        return c;
    }
    const f = Math.min(1.5, luma(c) / Math.max(1, luma(tint)));
    return mix(c, clamp([tint[0] * f, tint[1] * f, tint[2] * f]), k);
};
/** the rain is not gray: a warm blue sky overhead that turns to honey at the horizon, as if the sun were just behind the clouds (a thunderstorm keeps more of its indigo) */
const RAIN_TOP: RGB = [104, 132, 216];
const RAIN_MID: RGB = [158, 158, 214];
const RAIN_LOW: RGB = [255, 208, 140];
const warmth = (f: Fx): number => Math.min(1, f.rain * 1.4) * (1 - 0.5 * Math.min(1, f.bolt));
/** the colors of the sky under this weather; `rainTint`: what this part of the picture is tinted with in the rain, and how much */
const skyUnder = (c: RGB, f: Fx, rainTint: RGB = RAIN_MID, k = 0.3): RGB => {
    let o = grayOf(c, f.gray * (1 - 0.6 * warmth(f)));
    o = toward(o, rainTint, warmth(f) * k);
    // the dark of a storm is indigo, not black
    o = mix(o, [o[0] * 0.66, o[1] * 0.68, o[2] * 0.86], f.dark);
    o = toward(o, [200, 222, 255], f.cold * 0.4);
    o = toward(o, [255, 236, 200], f.haze * 0.45);
    o = toward(o, [232, 190, 118], f.dust * 0.5);
    return o;
};
/** the hills in a season: the green of summer is the base. Red and gold, snow, lush, ochre; `near` is 0 for the far hills and 1 for the near ones */
const hillsIn = (c: RGB, season: SeasonId, near: number): RGB => {
    const l = luma(c);
    switch (season) {
        case "spring":
            return clamp(mix(c, [c[0] * 0.95, c[1] * 1.14, c[2] * 0.86], 0.85));
        case "autumn":
            return clamp(mix(c, [c[0] * 1.5 + 8, c[1] * 0.92, c[2] * 0.5], 0.85));
        case "winter":
            return clamp(mix(c, [l * 1.2 + 16, l * 1.22 + 18, l * 1.34 + 26], 0.62 + 0.25 * near));
        case "wet":
            return clamp(mix(c, [c[0] * 0.82, c[1] * 1.16, c[2] * 0.82], 0.9));
        case "dry":
            return clamp(mix(c, [c[0] * 1.45 + 14, c[1] * 1.14 + 6, c[2] * 0.6], 0.9));
        default:
            return c;
    }
};

/** the weather layers repaint only when something visible changed: the numbers in coarse steps (a change of weather is 15 seconds: 20 steps are plenty) */
const quantized = (f: Fx): Fx => {
    const q = (v: number) => Math.round(v * 20) / 20;
    return { deck: q(f.deck), dark: q(f.dark), gray: q(f.gray), rain: q(f.rain), snow: q(f.snow), fog: q(f.fog), wind: q(f.wind), bolt: q(f.bolt), haze: q(f.haze), cold: q(f.cold), dust: q(f.dust) };
};

/** a phone or a weak machine gets the light weather (fewer layers); the player can force either in the catalog */
const weakDevice = (): boolean => {
    try {
        return window.innerWidth <= 820 || ((navigator as any).hardwareConcurrency || 8) <= 4 || !!(navigator as any).connection?.saveData;
    } catch (e) {
        return false;
    }
};
const WEAK = weakDevice();

// ---- the ground -----------------------------------------------------------------------------------------------------------
// The tower stands IN the ground: it rises beside the building up to where the first floor begins (the height of the lobby above the foot of the tower).
// It is solid land, not sky: no rain, snow, fog or leaves in the air are drawn over it (see the clip round WeatherFront), it has the colors of the season,
// and the weather lies on it (snow, wet, frost).
const GROUND_BACK = "M0,16 C90,6 180,18 300,12 S520,2 640,10 S880,16 1000,8 L1000,100 L0,100 Z";
const GROUND_FRONT = "M0,28 C120,20 230,30 380,24 S640,16 780,24 S940,26 1000,20 L1000,100 L0,100 Z";
const GROUND_SEASON: { [s in SeasonId]: RGB } = {
    spring: [124, 196, 92],
    summer: [88, 164, 76],
    autumn: [184, 130, 62],
    winter: [238, 246, 253],
    wet: [60, 172, 88],
    dry: [210, 178, 102]
};
/** the height of the ground: from the bottom of the window up to the top of the lobby (the 5% the tower stands above the bottom, and the height of one floor of it) */
export const groundHeight = (floors: number): string =>
    `calc(5 * var(--vh) + 6px * var(--bz) + min(95 * var(--vh) - ${DESK_TOP}px * var(--bz), ${floors * maxFloorPx(floors) + 12}px * var(--bz)) / ${Math.max(1, floors)})`;

const groundColors = (wx: Resolved, f: Fx, lum: number): { back: RGB; front: RGB; rim: RGB } => {
    const base = wx.sblend > 0.01 ? mix(GROUND_SEASON[wx.season], GROUND_SEASON[wx.next], wx.sblend) : GROUND_SEASON[wx.season];
    let c = base;
    const snow = snowCover(wx.season, f);
    if (snow > 0 && wx.season !== "winter") {
        c = mix(c, [240, 247, 254], Math.min(1, snow * 1.2)); // it snows on the grass (the lab): it turns white
    }
    c = mix(c, [c[0] * 0.82, c[1] * 0.86, c[2] * 0.9], Math.min(1, f.rain)); // wet earth is darker
    c = mix(c, [228, 208, 124], f.haze * 0.35); // the heat bleaches it
    c = mix(c, [226, 238, 252], f.cold * 0.3); // frost
    c = mix(c, [214, 176, 112], f.dust * 0.3);
    const shade = 0.3 + 0.7 * lum;
    const night = mix([c[0] * shade, c[1] * shade, c[2] * shade], [22, 34, 66], (1 - lum) * 0.3);
    return { back: clamp([night[0] * 1.06, night[1] * 1.06, night[2] * 1.04]), front: clamp([night[0] * 0.93, night[1] * 0.95, night[2] * 0.95]), rim: clamp([night[0] * 1.2 + 10, night[1] * 1.2 + 10, night[2] * 1.18 + 10]) };
};

/**
 * The lightning of a storm: a stroke every 5 to 14 seconds. The whole picture flashes at once, and the thunder is heard later by the distance of the
 * stroke (about 3 seconds a kilometer, as in the real thing), near strokes with a crack. `global`: the strokes of the game's own sky (the tower flashes with
 * them, and they are heard when there is a sound: not in the menu, not on a phone); the small sky of the catalog has strokes of its own, silent.
 */
const useStorm = (stormy: boolean, global: boolean, hears: boolean): Strike | null => {
    const [strike, setStrike] = useState<Strike | null>(null);
    const hearsRef = useRef(hears);
    hearsRef.current = hears;
    useEffect(() => {
        if (!stormy) {
            return;
        }
        const timers: number[] = [];
        let next = 0;
        const fire = () => {
            // not while the game is frozen (paused, a menu on top)
            if (!document.documentElement.hasAttribute("data-frozen")) {
                const s = nextStrike();
                setStrike(s);
                if (global) {
                    emitStrike(s);
                }
                if (hearsRef.current) {
                    timers.push(window.setTimeout(() => thunder(s.km), Math.min(14, s.km * 2.94) * 1000));
                }
            }
            next = window.setTimeout(fire, (5 + Math.random() * 9) * 1000);
        };
        next = window.setTimeout(fire, 1200 + Math.random() * 3000);
        return () => {
            window.clearTimeout(next);
            timers.forEach(window.clearTimeout);
        };
    }, [stormy, global]);
    return stormy ? strike : null;
};

// ---- the shadow of the tower --------------------------------------------------------------------------------------------------
// By day the tower casts a shadow on the ground beside it, away from the sun: long in the morning and the evening when the sun is low (and in the
// winter, when it never climbs high), short at noon (when it falls on both sides: it lies right under the house). No sun, no shadow: it fades with
// the clouds and the fog, and there is none at night. One soft shape per side that is only scaled and faded.
const SHADOW_COL = "rgba(10, 22, 48,";
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

interface ViewProps {
    hour: number;
    /** the stroke of lightning that is flashing now */
    strike?: Strike | null;
    /** the floors of the tower (the ground rises to the first of them) */
    floors?: number;
    wx: Resolved;
    /** the size in px of the box the landscape is drawn in (the catalog's small sky); without it the landscape is the window */
    box?: { w: number; h: number };
}

/** the little tower of the catalog's sky */
const PREVIEW_FLOORS = 4;
const PreviewTower: React.FC<{ hour: number; px: number; wx: Resolved }> = ({ hour, px, wx }) => {
    const api = useContext(GameApiContext);
    // the windows and the hall lamps follow the hour of the sky (they are drawn only with a clock)
    useEffect(() => {
        api.getSim().clockH = hour;
    }, [api, hour]);
    // no plants either (they are the demo's own, see game/plants.ts)
    return (
        <NoXmas.Provider value={true}>
            <div className="ls-bare">
                <style>{`.ls-bare [title="A plant"] { display: none; }`}</style>
                <BuildingView demo={px} bare wx={wx} />
            </div>
        </NoXmas.Provider>
    );
};

export const LandscapeView: React.FC<ViewProps> = React.memo(({ hour, wx, box, floors = 6, strike = null }) => {
    const f = wx.fx;
    const quality = useWeatherSettings().quality;
    const lite = quality === "light" || (quality !== "full" && WEAK);
    // the sky has its own hour: the sun rises and sets by the length of the day of the season (the clock of the game is the same all the year)
    const sh = skyHour(hour, wx.dayH);
    const p = useMemo(() => paletteAt(sh), [sh]);
    // the sun stands lower in the winter
    const o = arc(sh, 0.62 + 0.38 * Math.min(1, Math.max(0, (wx.dayH - 8) / 8)));
    // the clouds are tinted in coarser steps than the sky (they are blurred layers: repainting them is the dearest thing here)
    const cp = useMemo(() => paletteAt(Math.round(sh * 4) / 4), [Math.round(sh * 4)]); // eslint-disable-line react-hooks/exhaustive-deps

    const top = skyUnder(p.top, f, RAIN_TOP, 0.75);
    const mid = skyUnder(p.mid, f, RAIN_MID, 0.5);
    const bot = skyUnder(p.bot, f, RAIN_LOW, 0.9);
    // the fog takes the far hills first
    const fogCol = toward(p.bot, [255, 244, 228], 0.55); // a milky, warm white (a golden mist by day, a deep blue one at night)
    const hz = (c: RGB, depth: number): RGB => (f.fog > 0.01 ? mix(c, fogCol, f.fog * depth) : c);
    // in the game's seasons the hills melt from one season into the next
    const hills = (c: RGB, near: number): RGB => (wx.sblend > 0.01 ? mix(hillsIn(c, wx.season, near), hillsIn(c, wx.next, near), wx.sblend) : hillsIn(c, wx.season, near));
    const far = hz(skyUnder(hills(p.far, 0), f, RAIN_LOW, 0.15), 0.85);
    const mid2 = hz(skyUnder(hills(p.hill, 0.5), f, RAIN_LOW, 0.15), 0.6);
    const near = hz(skyUnder(hills(p.near, 1), f, RAIN_LOW, 0.15), 0.35);
    const cloudCol = skyUnder(cp.cloud, { ...f, gray: f.gray * 0.8, cold: 0, haze: 0, dust: 0 }, RAIN_LOW, 0.3);
    const deckCol = mix(toward(grayOf(mid, 1), RAIN_TOP, warmth(f) * 0.8), [luma(mid) * 0.7, luma(mid) * 0.72, luma(mid) * 0.9], f.dark * 0.7);
    const deckLow = mix(deckCol, toward(deckCol, RAIN_LOW, 0.9), warmth(f)); // the lid of the rain is honey at its lower edge
    const lum = Math.min(1, luma(p.mid) / 190);

    // what is in the sky is hidden by the overcast, the fog and the dust
    const hidden = Math.min(1, f.deck * 1.05 + f.fog * 0.6 + f.dust * 0.45);
    const sunCol: RGB = mix([255, 150, 80], [255, 246, 214], Math.min(1, o.alt * 1.5));
    const moonCol: RGB = [212, 224, 244]; // silver, a little cool: not yellow, whatever the warm horizon behind it does
    const orb = o.sun ? sunCol : moonCol;
    const glowA = (o.sun ? 0.5 : 0.2) + (o.sun ? f.haze * 0.3 : 0);
    const coreR = (o.sun ? 1.8 : 2.2) + (o.sun ? f.haze * 1.2 : 0); // % of the orb box
    const orbBg = !o.sun
        ? // the moon: a clear silver disc with a thin cold halo
          `radial-gradient(circle, ${css([250, 252, 255], 1)} 0, ${css([232, 237, 248], 1)} 2.1%, ${css([196, 206, 226], 1)} 2.3%, ${css(orb, 0.3)} 2.9%, ${css(orb, 0.11)} 6%, ${css(orb, 0.03)} 15%, ${css(orb, 0)} 30%)`
        : `radial-gradient(circle, ${css([255, 255, 240], 0.98)} 0, ${css(orb, 0.85)} ${coreR}%, ${css(orb, glowA)} ${coreR * 2.6}%, ${css(orb, glowA * 0.4)} ${coreR * 7}%, ${css(orb, glowA * 0.12)} 30%, ${css(orb, 0)} 50%)`;
    const stars = p.stars * (1 - Math.min(1, f.deck + f.fog * 0.7 + f.dust * 0.5));

    const unit: React.CSSProperties = box
        ? ({ position: "absolute", zIndex: PREVIEW.sky, ["--vw" as any]: `${box.w / 100}px`, ["--vh" as any]: `${box.h / 100}px`, ["--vmin" as any]: `${Math.min(box.w, box.h) / 100}px`, ["--bz" as any]: box.w / 1200 } as React.CSSProperties)
        : ({ ["--vw" as any]: "1vw", ["--vh" as any]: "1vh", ["--vmin" as any]: "1vmin", ["--bz" as any]: 1 } as React.CSSProperties);

    const gh = groundHeight(box ? PREVIEW_FLOORS : floors);
    const gc = groundColors(wx, f, lum);

    // the shadow: how far the sun is up decides its length, the side of the sky the sun is on decides where it falls
    const W = box ? box.w : window.innerWidth;
    const H = box ? box.h : window.innerHeight;
    const phone = !box && W <= 820; // the tower fills the width of a phone: there is no ground beside it for a shadow
    const towerH = box ? 0.52 * H : Math.min(0.95 * H - DESK_TOP, floors * maxFloorPx(floors) + 12) + 30;
    const sunUp = (wx.dayH - 8) / 8; // 0 in the depth of winter .. 1 at midsummer: how high the sun climbs
    const elevation = Math.max(9, o.alt * (22 + 43 * clamp01(sunUp))); // degrees over the horizon
    const shadowLen = Math.min(0.5 * W, (towerH / Math.tan((elevation * Math.PI) / 180)) * 0.8);
    const sunStrength = o.sun && !phone ? o.fade * (1 - hidden) * (1 - 0.5 * f.fog) * (1 - 0.6 * Math.min(1, f.rain)) : 0;
    const progress = (sh - 6) / 12; // 0 at sunrise (the sun is on the left), 1 at sunset
    const rightK = clamp01((0.56 - progress) / 0.12); // the shadow falls to the right while the sun is in the left of the sky
    const bx = box ? "30%" : "var(--desk-x)";
    const bw = box ? "40%" : DESK_BW;
    // the sun is always BEHIND the tower, so its shadow falls on the ground toward the viewer AND away from the sun's side: from the foot of the tower
    // it runs down and to the right while the sun is in the left of the sky (and mirrored). The shadow is the footprint of the tower swept along that
    // direction: a polygon on the ground, as long as the sun is low.
    const sgn = Math.max(-1, Math.min(1, 2 * clamp01(rightK) - 1)); // +1: the shadow runs right, -1: left
    const dx = sgn * shadowLen * 0.7;
    const dy = shadowLen * 0.3 + 0.01 * H;
    const depth = 0.03 * H; // the back of the footprint, hidden behind the front wall
    const X = (v: string) => `calc(${bx} ${v})`;
    const x0 = X("+ 0px");
    const x1 = X(`+ ${bw}`);
    const px = (v: number) => `${v.toFixed(1)}px`;
    const poly =
        dx >= 0
            ? `polygon(${x0} 0, ${x1} 0, calc(${bx} + ${bw} + ${px(dx)}) ${px(dy)}, calc(${bx} + ${bw} + ${px(dx)}) ${px(depth + dy)}, calc(${bx} + ${px(dx)}) ${px(depth + dy)}, ${x0} ${px(depth)})`
            : `polygon(${x0} 0, ${x1} 0, ${x1} ${px(depth)}, calc(${bx} + ${bw} + ${px(dx)}) ${px(depth + dy)}, calc(${bx} + ${px(dx)}) ${px(depth + dy)}, calc(${bx} + ${px(dx)}) ${px(dy)})`;
    const fade =
        dx >= 0
            ? `linear-gradient(90deg, transparent ${x0}, ${SHADOW_COL} 0.5) ${x0}, ${SHADOW_COL} 0.4) ${x1}, ${SHADOW_COL} 0) calc(${bx} + ${bw} + ${px(Math.max(8, dx))}))`
            : `linear-gradient(90deg, ${SHADOW_COL} 0) calc(${bx} - ${px(Math.max(8, -dx))}), ${SHADOW_COL} 0.4) ${x0}, ${SHADOW_COL} 0.5) ${x1}, transparent ${x1})`;
    const shadow = (
        <div
            style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `calc(5 * var(--vh) + 6px * var(--bz) + ${px(depth)})`,
                opacity: Math.round(sunStrength * 0.8 * 50) / 50,
                background: fade,
                clipPath: poly,
                filter: "blur(calc(2px * var(--bz)))"
            }}
        />
    );

    return (
        <Root aria-hidden="true" style={unit}>
            <Sky style={{ background: `linear-gradient(180deg, ${css(top)} 0%, ${css(mid)} 52%, ${css(bot)} 82%)` }} />
            {stars > 0.02 ? (
                <div style={{ position: "absolute", inset: 0, opacity: stars * 0.85 }}>
                    {Array.from({ length: STAR_GROUPS }, (_, g) => (
                        <StarGroup key={g} style={{ animationDuration: `${5 + g * 0.9}s`, animationDelay: `-${g * 1.7}s` }}>
                            {STARS.map((s, i) =>
                                i % STAR_GROUPS !== g ? null : <Star key={i} style={{ left: `${s.x}%`, top: `${s.y * 2}%`, width: s.s, height: s.s, opacity: s.o }} />
                            )}
                        </StarGroup>
                    ))}
                </div>
            ) : null}
            <Orb style={{ transform: `translate(calc(${o.x.toFixed(2)} * var(--vw)), calc(${o.y.toFixed(2)} * var(--vh)))`, opacity: o.fade * (1 - hidden) }}>
                <OrbDisc style={{ filter: o.sun ? undefined : "blur(calc(0.6px * var(--bz)))", background: orbBg }} />
            </Orb>
            {f.deck > 0.02 ? <Deck deck={f.deck} col={deckCol} low={deckLow} /> : null}
            <div style={{ position: "absolute", inset: 0, transform: wx.windDir < 0 ? "scaleX(-1)" : undefined }}>
                {CLOUDS.map((c, i) => (
                    <Cloud
                        key={i}
                        style={{
                            top: `${c.top}%`,
                            width: `calc(${c.w} * var(--vw))`,
                            height: `calc(${c.h} * var(--vh))`,
                            animationDuration: `${c.secs}s`,
                            animationDelay: `-${c.at * c.secs}s`,
                            opacity: Math.min(1, cp.cloudA * (0.55 + c.k * 0.6)) * (1 - 0.55 * f.fog)
                        }}
                    >
                        <CloudBody style={{ animationDuration: `${50 + i * 13}s` }}>
                            <i
                                style={{
                                    filter: `blur(calc(${c.blur}px * var(--bz)))`,
                                    background: c.blobs
                                        .map(([x, y, rx, ry]) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, ${css(cloudCol, 0.95)} 0, ${css(cloudCol, 0.55)} 55%, ${css(cloudCol, 0)} 100%)`)
                                        .join(", ")
                                }}
                            />
                        </CloudBody>
                    </Cloud>
                ))}
            </div>
            {/* the hills: blurred, the farther the blurrier and the hazier (in a heat wave they tremble a little) */}
            <Hills data-probe="hills" trembling={f.haze > 0.5} style={{ height: "calc(46 * var(--vh))" }}>
                <Hill $mask={HILL_MASKS[0]} style={{ background: css(far) }} />
                <Hill $mask={HILL_MASKS[1]} style={{ background: css(mid2) }} />
                <Hill $mask={HILL_MASKS[2]} style={{ background: css(near) }} />
            </Hills>
            {/* the weather is only in the sky: it ends where the ground begins */}
            <div data-probe="weather" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: gh, overflow: "hidden" }}>
                <WeatherFront fx={quantized(f)} season={wx.season} lum={Math.round(lum * 8) / 8} fogCol={fogCol.map(Math.round)} lite={lite} dir={wx.windDir} />
            </div>
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: `calc(${gh} * 1.2)`, overflow: "visible" }}>
                <defs>
                    <clipPath id="ls-ground-clip" clipPathUnits="objectBoundingBox">
                        <path d={GROUND_BACK} transform="scale(0.001, 0.01)" />
                    </clipPath>
                </defs>
                <path d={GROUND_BACK} fill={css(gc.back)} />
                <path d={GROUND_FRONT} fill={css(gc.front)} />
                <path d={GROUND_FRONT} fill="none" stroke={css(gc.rim, 0.55)} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </svg>
            {box ? (
                // the catalog's sky has a real little tower (four floors, the same building as in the game) standing in the ground, so that its shadow is seen
                <div style={{ position: "absolute", left: bx, width: bw, bottom: "calc(5 * var(--vh))" }}>
                    <BuildingContextProvider floors={PREVIEW_FLOORS} cars={1} demo>
                        <ShaftContextProvider demo>
                            <PreviewTower hour={hour} px={Math.round(towerH)} wx={wx} />
                        </ShaftContextProvider>
                    </BuildingContextProvider>
                </div>
            ) : null}
            {/* the shadow lies ON the ground, in front of the tower (the sun is behind it) */}
            <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: `calc(${gh} * 1.2)`, clipPath: "url(#ls-ground-clip)", pointerEvents: "none" }}>
                {sunStrength > 0.02 ? shadow : null}
            </div>
            <StrikeLayer strike={strike} />
        </Root>
    );
});

/** a small sky in a box (the catalog): the same landscape, sized to its box */
export const LandscapePreview: React.FC<{ hour: number; wx: Resolved; floors?: number }> = ({ hour, wx, floors }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState<{ w: number; h: number } | null>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) {
            return;
        }
        const on = () => setSize({ w: el.clientWidth, h: el.clientHeight });
        on();
        window.addEventListener("resize", on);
        return () => window.removeEventListener("resize", on);
    }, []);
    const strike = useStorm(wx.fx.bolt > 0.5, false, false);
    return (
        <div ref={ref} style={{ position: "relative", overflow: "hidden", width: "100%", height: 0, paddingBottom: "56.25%", borderRadius: 10, isolation: "isolate" }}>
            {size ? <LandscapeView hour={hour} wx={wx} box={size} floors={floors} strike={strike} /> : null}
        </div>
    );
};

const Landscape: React.FC = () => {
    const sim = useContext(ShaftSlowContext);
    const { numberOfFloors } = useContext(BuildingContext);
    // no clock yet (the menu): the hour the game starts at, so pressing play does not make the sky jump. Quantized, so it repaints about twice a second at most
    // ?skyhour=19.5 in the address shows the landscape at that hour (to look at it); ?skyweather=rain&skyseason=winter shows that weather
    const forced = parseFloat(new URLSearchParams(window.location.search).get("skyhour") || "");
    const h = !isNaN(forced) ? forced : sim.clockH < 0 ? hourAt(0) : Math.round(sim.clockH * 20) / 20;
    // the weather is a plan over the time of the run; the menu shows the beginning of it (the same sky the run starts with)
    const wx = useWeather(sim.timeS);
    publishWeather(wx);
    // a new run has a new sky: the dice are rolled when the game is back at the menu
    const played = useRef(false);
    const inRun = sim.timeS >= 0;
    useEffect(() => {
        if (inRun) {
            played.current = true;
        } else if (played.current) {
            played.current = false;
            rollWeatherSeed();
        }
    }, [inRun]);
    const strike = useStorm(wx.fx.bolt > 0.5, true, inRun);
    return <LandscapeView hour={h} wx={wx} floors={numberOfFloors} strike={strike} />;
};

export default Landscape;
