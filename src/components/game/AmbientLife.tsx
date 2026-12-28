import React, { useEffect, useRef, useState } from "react";
import { emojiSrc } from "../../emoji";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { maxFloorPx } from "../building/BuildingStyled";
import { flyBy, panOfFlyer, play, playAt, PLANE_AWAY_S, setUfoTune, UFO_NOTES, UFO_PAUSE_S, UFO_STEP, UFO_TUNE_SIZE } from "../../game/sound";
import { DESK_TOP } from "../../layout";
import { currentWeather } from "../../game/weatherStore";
import { BAR, SP } from "./theme";
import { PAGE, PREVIEW } from "../../layers";
import { Hotspot } from "../ui";
import { t as tr } from "../../i18n";

// Fillers of the sky: the empty space above a low building. They are no surprises (the surprise scheduler never draws them): the game
// launches one on its own timer while the building is low (see fillerPlan in useHeartbeat), and every one of them flies above the roof,
// horizontally (the balloon too), so that the first minutes do not look empty.
const across = keyframes`
    from { transform: translateX(-12vw); }
    to { transform: translateX(112vw); }
`;
const climb = keyframes`
    from { transform: translate(-12vw, 6vh); }
    to { transform: translate(112vw, -8vh); }
`;
const bob = keyframes`
    from { transform: translateY(-6px); }
    to { transform: translateY(6px); }
`;
const flap = keyframes`
    from { transform: scaleY(1); }
    to { transform: scaleY(0.55); }
`;
const sway = keyframes`
    from { transform: translateX(-14px); }
    to { transform: translateX(14px); }
`;
// the balloon let go by a kid: it floats straight up out of the game (the distance is set in --rise), swaying from side to side on the way
const riseUp = keyframes`
    from { transform: translateY(0); }
    to { transform: translateY(var(--rise)); }
`;
const sideways = keyframes`
    from { transform: translateX(-10px); }
    to { transform: translateX(10px); }
`;
const Rising = styled.div`
    position: fixed;
    left: 0;
    top: 0;
    z-index: ${PAGE.flyers};
    pointer-events: none;
    font-size: 22px;
    white-space: nowrap;
    animation: ${riseUp} var(--rise-s) linear forwards;
    span {
        display: inline-block;
        animation: ${sideways} 1.4s ease-in-out infinite alternate;
    }
    b {
        display: inline-block;
        font-weight: normal;
    }
    u {
        display: inline-block;
        text-decoration: none;
    }
    u.flap {
        animation: ${flap} 0.18s ease-in-out infinite alternate;
    }
`;

// the same flights inside a frame (the catalog scene), in percent of the frame instead of the window
const acrossBox = keyframes`
    from { left: -12%; }
    to { left: 108%; }
`;
const climbBox = keyframes`
    from { left: -12%; margin-top: 8%; }
    to { left: 108%; margin-top: -8%; }
`;

// the plane, the UFO and the balloon fly smooth (the balloon drifts, it does not hop); only the living bob and flap
const Mover = styled.div<{ s: number; y: number; reverse?: boolean; plane?: boolean; machine?: boolean; box?: boolean }>`
    position: ${props => (props.box ? "absolute" : "fixed")};
    left: 0;
    top: ${props => props.y}${props => (props.box ? "%" : "px")};
    z-index: ${props => (props.box ? PREVIEW.flyers : PAGE.flyers)};
    pointer-events: none;
    font-size: ${props => (props.box ? 16 : 22)}px;
    white-space: nowrap;
    animation: ${props => (props.box ? (props.plane ? climbBox : acrossBox) : props.plane ? climb : across)} ${props => props.s}s linear forwards ${props => (props.reverse ? "reverse" : "normal")};
    span {
        display: inline-block;
        ${props => (props.machine ? "" : css`animation: ${bob} 0.5s ease-in-out infinite alternate;`)}
    }
    /* the emoji look left (birds) or up-right (planes): turn them to where they fly */
    b {
        display: inline-block;
        font-weight: normal;
    }
    u {
        display: inline-block;
        text-decoration: none;
    }
    u.flap {
        animation: ${flap} 0.18s ease-in-out infinite alternate;
    }
`;

// the test lab asks for a thing by name: window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: "plane" }))
export const AMBIENT_EVENT = "lift-ambient";
// a kid lets go of his balloon: it leaves his hand (the element with data-kid-balloon={id}) and floats up out of the game, swaying (detail: { id })
export const BALLOON_RISE_EVENT = "lift-balloon-rise";
// the small copy in the catalog listens to its own event (the one in the game must not show what the catalog plays)
export const AMBIENT_DEMO_EVENT = "lift-ambient-demo";
export const AMBIENT_KINDS: Array<[string, string]> = [
    ["bird", "🐦 Bird"],
    ["flock", "🐦 Flock"],
    ["plane", "✈️ Plane"],
    ["balloon", "🎈 Balloon"],
    ["bat", "🦇 Bat"],
    ["ufo", "🛸 UFO"]
];

type Thing = { id: number; kind: "bird" | "flock" | "plane" | "balloon" | "bat" | "ufo"; y: number; x: number; s: number; left?: boolean; rise?: boolean };
/** a tapped thing, stopped where it was hit (px from the top left of its sky): the balloon bursts there, the plane dives from there, the living fly off from there.
 *  `w`: the width of the sky, `back`: how far it is to the edge it came from, `s`: its crossing time (its speed) */
type Hit = { id: number; kind: "pop" | "fall" | "startle" | "scatter" | "turn" | "beam" | "lift"; x: number; y: number; left: boolean; box: boolean; drop: number; w: number; back: number; s: number; thing: Thing };

// THE TAPS. A balloon that is tapped bursts: a flash, a ring of air and the shreds of its skin flying out and falling, and it is gone.
// A plane that is tapped lifts its nose and climbs away steeply, out of sight above the top bar (nothing in the game is hurt: whatever is tapped flies off).
// A bird is startled: it flaps faster and shoots up and away with a chirp. A flock scatters three ways and gathers again further on.
// A bat turns round in a little loop and flies back where it came from, squeaking. The saucer flashes every color at once, hangs still
// for a moment and shoots up out of sight with a rising whoop; now and then it takes a balloon that is in the sky with it.
const TAPPABLE: { [k: string]: boolean } = { balloon: true, plane: true, bird: true, flock: true, bat: true, ufo: true };
const TAP_NAME: { [k: string]: string } = { balloon: "Pop the balloon", plane: "Tap the plane", bird: "Startle the bird", flock: "Startle the birds", bat: "Tap the bat", ufo: "Tap the saucer" };
/** how long each tapped flight lasts (ms) */
const ESCAPE_MS: { [k: string]: number } = { startle: 1600, scatter: 2600, beam: 1500, lift: 1700 };
const ABDUCT_CHANCE = 0.3;
const POP_MS = 700;
const Grab = styled(Hotspot)`
    position: relative;
    pointer-events: auto;
    display: inline-block;
    touch-action: manipulation;
`;
const flash = keyframes`
    from { transform: translate(-50%, -50%) scale(0.2); opacity: 1; }
    to { transform: translate(-50%, -50%) scale(1.7); opacity: 0; }
`;
const Burst = styled.div<{ box: boolean }>`
    position: ${props => (props.box ? "absolute" : "fixed")};
    width: 0;
    height: 0;
    z-index: ${props => (props.box ? PREVIEW.flyers : PAGE.flyers)};
    pointer-events: none;
    i {
        position: absolute;
        left: 0;
        top: 0;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.9);
        background: radial-gradient(circle, rgba(255, 250, 220, 0.95) 0%, rgba(255, 220, 160, 0.5) 40%, rgba(255, 255, 255, 0) 70%);
        animation: ${flash} 0.32s ease-out forwards;
    }
    b {
        display: inline-block;
        font-weight: normal;
    }
    u {
        display: inline-block;
        text-decoration: none;
    }
    u.flap {
        animation: ${flap} 0.09s ease-in-out infinite alternate; /* startled: twice as fast as on a calm flight */
    }
    em {
        position: absolute;
        left: -3px;
        top: -3px;
        width: 7px;
        height: 5px;
        border-radius: 2px;
        background: #e8333a;
    }
`;
// eight shreds of the red skin: they fly out from the middle, turn, slow down and fall a little
const SHREDS = [0, 1, 2, 3, 4, 5, 6, 7].map(n => {
    const a = (n / 8) * Math.PI * 2 + 0.3;
    const r = 26 + (n % 3) * 9;
    return { dx: Math.cos(a) * r, dy: Math.sin(a) * r, spin: (n % 2 ? 1 : -1) * (200 + n * 40) };
});
const Pop: React.FC<{ hit: Hit }> = ({ hit }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !el.animate) {
            return;
        }
        const all = Array.from(el.querySelectorAll("em")).map((s, n) => {
            const f = SHREDS[n];
            return (s as HTMLElement).animate(
                [
                    { transform: "translate(0, 0) rotate(0deg) scale(1.2)", opacity: 1 },
                    { transform: `translate(${f.dx}px, ${f.dy}px) rotate(${f.spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.45 },
                    { transform: `translate(${f.dx * 1.15}px, ${f.dy + 30}px) rotate(${f.spin}deg) scale(0.8)`, opacity: 0 }
                ],
                { duration: POP_MS, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)", fill: "forwards" }
            );
        });
        return () => all.forEach(a => a.cancel());
    }, []);
    return (
        <Burst ref={ref} box={hit.box} style={{ left: hit.x, top: hit.y }}>
            <i />
            {SHREDS.map((_, n) => (
                <em key={n} />
            ))}
        </Burst>
    );
};
const Climb: React.FC<{ hit: Hit }> = ({ hit }) => {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !el.animate) {
            return;
        }
        const m = hit.left ? -1 : 1;
        const flip = hit.left ? "scaleX(-1) " : "";
        const up = hit.y + 60;
        // the nose comes up, and it climbs steeper and faster, up and away over the top of the sky
        const a = el.animate(
            [
                { transform: `translate(-50%, -50%) translate(0px, 0px) ${flip}rotate(41deg)`, opacity: 1 },
                { transform: `translate(-50%, -50%) translate(${m * 40}px, -6px) ${flip}rotate(10deg)`, opacity: 1, offset: 0.25 },
                { transform: `translate(-50%, -50%) translate(${m * 0.18 * hit.w}px, ${-up * 0.6}px) ${flip}rotate(-10deg)`, opacity: 1, offset: 0.75 },
                { transform: `translate(-50%, -50%) translate(${m * 0.26 * hit.w}px, ${-up}px) ${flip}rotate(-14deg) scale(0.8)`, opacity: 0.4 }
            ],
            { duration: PLANE_AWAY_S * 1000, easing: "cubic-bezier(0.4, 0, 0.8, 0.6)", fill: "forwards" }
        );
        return () => a.cancel();
    }, [hit]);
    return (
        <Burst box={hit.box} style={{ left: hit.x, top: hit.y, fontSize: hit.box ? 16 : 22 }}>
            <b ref={ref} style={{ display: "inline-block", position: "absolute", left: 0, top: 0, fontWeight: "normal", transform: `translate(-50%, -50%) ${hit.left ? "scaleX(-1) " : ""}rotate(41deg)` }}>
                ✈️
            </b>
        </Burst>
    );
};
export const pickAmbient = (night: boolean, r: number): Thing["kind"] => {
    // everything flies by day and by night except the birds (day only) and the bat (night only)
    if (night) {
        return r < 0.08 ? "ufo" : r < 0.5 ? "bat" : r < 0.75 ? "plane" : "balloon";
    }
    return r < 0.14 ? "bird" : r < 0.24 ? "flock" : r < 0.6 ? "plane" : r < 0.96 ? "balloon" : "ufo";
};

// flying left (reverse) or right; our own bird (public/emoji/own/bird.svg, seen from above with the wings spread) looks right, the plane looks up-right (turned along its slightly rising path)
const look = (t: Thing, left: boolean) => {
    const bird = (n: number) => (
        <b key={n} style={{ transform: left ? "scaleX(-1)" : undefined }}>
            <u className="flap" style={{ animationDelay: n * 60 + "ms" }}><img className="emo" src={emojiSrc("own-bird")} alt={tr("bird")} draggable={false} /></u>
        </b>
    );
    switch (t.kind) {
        case "bird":
            return bird(0);
        case "flock":
            return (
                <>
                    {bird(0)} {bird(1)} {bird(2)}
                </>
            );
        case "plane":
            return <b style={{ transform: left ? "scaleX(-1) rotate(41deg)" : "rotate(41deg)" }}>✈️</b>;
        case "bat":
            return (
                <b>
                    <u className="flap">🦇</u>
                </b>
            );
        case "balloon":
            return <b>🎈</b>;
        default:
            return <b>🛸</b>;
    }
};

/** the living and the saucer, tapped: each part (one bird, or the three of a flock) flies its own path from the place it was hit */
const Escape: React.FC<{ hit: Hit; children: (part: number) => React.ReactNode }> = ({ hit, children }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !el.animate) {
            return;
        }
        const m = hit.left ? -1 : 1;
        const up = hit.y + 60; // off the top of the sky
        const T = (dx: number, dy: number, more = "") => `translate(-50%, -50%) translate(${dx}px, ${dy}px)${more}`;
        const parts = Array.from(el.children) as HTMLElement[];
        const all = parts.map((p, i) => {
            if (hit.kind === "startle") {
                return p.animate(
                    [
                        { transform: T(0, 0), opacity: 1 },
                        { transform: T(m * 30, -24), opacity: 1, offset: 0.18 },
                        { transform: T(m * 0.3 * hit.w, -up * 0.85), opacity: 1, offset: 0.85 },
                        { transform: T(m * 0.36 * hit.w, -up), opacity: 0 }
                    ],
                    { duration: ESCAPE_MS.startle, easing: "ease-in", fill: "forwards" }
                );
            }
            if (hit.kind === "scatter") {
                const ox = (i - 1) * 26;
                const [dx, dy] = [[-70, -45], [10, -80], [75, -35]][i] || [0, -60];
                return p.animate(
                    [
                        { transform: T(ox, 0), opacity: 1 },
                        { transform: T(ox + dx, dy), opacity: 1, offset: 0.3 },
                        { transform: T(m * 90 + ox * 0.6, -55), opacity: 1, offset: 0.65 },
                        { transform: T(m * 0.4 * hit.w + ox * 0.6, -70), opacity: 1, offset: 0.92 },
                        { transform: T(m * 0.44 * hit.w + ox * 0.6, -74), opacity: 0 }
                    ],
                    { duration: ESCAPE_MS.scatter, easing: "ease-in-out", fill: "forwards" }
                );
            }
            if (hit.kind === "turn") {
                // a little loop up and round, then back the way it came, a little quicker than it came
                const loop = 900;
                const back = hit.back + 40;
                const speed = (1.24 * hit.w) / (hit.s * 1000) * 1.3; // px per ms
                const dur = loop + back / speed;
                const k = loop / dur;
                return p.animate(
                    [
                        { transform: T(0, 0), opacity: 1 },
                        { transform: T(m * 18, -20), opacity: 1, offset: k * 0.4 },
                        { transform: T(0, -32), opacity: 1, offset: k * 0.7 },
                        { transform: T(-m * 14, -14), opacity: 1, offset: k },
                        { transform: T(-m * back, -8), opacity: 1 }
                    ],
                    { duration: dur, easing: "linear", fill: "forwards" }
                );
            }
            if (hit.kind === "beam") {
                // every color at once, a wobble on the spot, then straight up, smaller and smaller
                const hues = [0, 60, 120, 180, 240, 300, 360];
                return p.animate(
                    [
                        ...hues.map((h, n) => ({
                            transform: T(n % 2 ? 2 : -2, n % 2 ? -1 : 1),
                            filter: `hue-rotate(${h}deg) saturate(2.6) brightness(2) drop-shadow(0 0 8px hsl(${(h + 150) % 360}, 100%, 65%))`,
                            offset: (n / (hues.length - 1)) * 0.45
                        })),
                        { transform: T(0, 0, " scale(1)"), filter: "brightness(1.6) drop-shadow(0 0 6px #fff)", offset: 0.5 },
                        { transform: T(0, -up, " scale(0.4)"), filter: "brightness(1.6) drop-shadow(0 0 6px #fff)", opacity: 0.2 }
                    ],
                    { duration: ESCAPE_MS.beam, easing: "cubic-bezier(0.6, 0, 0.9, 0.4)", fill: "forwards" }
                );
            }
            // "lift": a balloon taken by the saucer: it waits for the saucer to go, then shoots straight up after it
            return p.animate(
                [
                    { transform: T(0, 0), opacity: 1 },
                    { transform: T(0, -6), opacity: 1, offset: 0.4 },
                    { transform: T(0, -up), opacity: 0.3 }
                ],
                { duration: ESCAPE_MS.lift, easing: "ease-in", fill: "forwards" }
            );
        });
        return () => all.forEach(a => a.cancel());
    }, [hit]);
    const n = hit.kind === "scatter" ? 3 : 1;
    return (
        <Burst ref={ref} box={hit.box} style={{ left: hit.x, top: hit.y, fontSize: hit.box ? 16 : 22 }}>
            {Array.from({ length: n }, (_, i) => (
                <span key={i} style={{ position: "absolute", left: 0, top: 0, display: "inline-block", whiteSpace: "nowrap", transform: "translate(-50%, -50%)" }}>
                    {children(i)}
                </span>
            ))}
        </Burst>
    );
};

// the sky above the roof of the building as it is now (see BuildingStyled: it stands on the ground, 95% of the window high at most).
// Nothing flies where the messages are shown (see Toasts): on the desktop they stand on the roof, on the phone just under the top bar.
const TOAST_H = 34; // a one-line message, with its border
const SPRITE_H = 22 + 6 + 6; // the emoji, and the bob of the living ones, up and down
/** the band (px from the top of the window) in which the top of a thing may fly, for a window of this size and a building of this many floors */
export const skyRange = (floors: number, w: number, h: number, plane = false): { min: number; max: number; room: boolean } => {
    if (w <= 820) {
        // the phone: the building stands at the bottom of the space between the bars (see BuildingStyled), the sky is what is left above it;
        // the messages are right under the top bar: the things fly below them
        // (a plane climbs 8% of the height on its way: its top must not reach the bar)
        const min = BAR.top + SP[1] + 2 + TOAST_H + 10 + (plane ? 0.08 * h : 0);
        const room = h - 146;
        const free = room - Math.min(room, floors * maxFloorPx(floors) + 12);
        const top = 110 + free - 40 - (plane ? 0.06 * h : 0);
        return { min, max: Math.max(min + 10, top), room: top >= min };
    }
    // the messages stand on the roof (see --roof-top in Game.tsx): the things fly well above them (the plane starts 6% of the height lower)
    const roof = 0.95 * h - Math.min(0.95 * h - DESK_TOP, floors * maxFloorPx(floors) + 12) - 20 + 3;
    // nothing flies behind the top bar (the HUD, BAR.top high): the sky starts under it, and where there is no sky left (a tall building) nothing flies
    const min = BAR.top + 8 + (plane ? 0.08 * h : 0);
    const top = roof - 14 - SPRITE_H - (plane ? 0.06 * h : 0);
    return { min, max: Math.max(min + 10, top), room: top >= min };
};
/** where a thing may fly (px from the top), or null when the building leaves no sky free of the top bar and the messages */
const skyY = (floors: number, plane = false): number | null => {
    const r = skyRange(floors, window.innerWidth, window.innerHeight, plane);
    return r.room ? pickSkyY(r.min, r.max, Math.random()) : null;
};
/** a height inside the band [min, max] for a roll in 0..1: where there is room, the outer quarters of the band (right under the top bar, right over the roof) are avoided; a narrow band leaves no choice, so it is used whole */
export const pickSkyY = (min: number, max: number, roll: number): number => {
    const band = max - min;
    const inset = band > 80 ? band * 0.25 : 0;
    return min + inset + roll * (band - 2 * inset);
};

/** the saucer beeps: with every note of its tune (the same one that is heard, see setUfoTune) it flashes in a color of its own for every pitch (the shape and the place never change: it does not hop or squash) */
const Beeper: React.FC<{ tune: number[] }> = ({ tune, children }) => {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !el.animate) {
            return;
        }
        const frames: Keyframe[] = [{ offset: 0, filter: "none" }];
        tune.forEach((idx, i) => {
            const on = (i * UFO_STEP) / (UFO_NOTES * UFO_STEP);
            const off = ((i + 0.75) * UFO_STEP) / (UFO_NOTES * UFO_STEP);
            const hue = Math.round((idx / UFO_TUNE_SIZE) * 330);
            frames.push({ offset: on, filter: `hue-rotate(${hue}deg) saturate(2.6) brightness(2.2) drop-shadow(0 0 9px hsl(${(hue + 150) % 360}, 100%, 65%)) drop-shadow(0 0 3px #fff)` });
            frames.push({ offset: Math.min(0.999, off), filter: "none" });
        });
        frames.push({ offset: 1, filter: "none" });
        const a = el.animate(frames, { duration: UFO_NOTES * UFO_STEP * 1000, easing: "linear" });
        return () => a.cancel();
    }, [tune]);
    return <span ref={ref} style={{ display: "inline-block" }}>{children}</span>;
};

const NO_TUNE: number[] = [];
// the number of a thing in the sky is never given twice: a tap, the end of a flight and the sound find the thing by it (the game and the catalog sky together)
let lastId = 0;
const AmbientLife: React.FC<{ active: boolean; isNight: () => boolean; box?: boolean; floors?: number }> = ({ active, isNight, box, floors = 5 }) => {
    const [things, setThings] = useState<Thing[]>([]);
    const [beeps, setBeeps] = useState<{ [id: number]: number[] }>({});
    const [hits, setHits] = useState<Hit[]>([]);
    const sounds = useRef<{ [id: number]: number[] }>({}); // the timers of the sounds still to come of every thing (a tapped one falls silent)
    const floorsNow = useRef(floors);
    floorsNow.current = floors;
    const flying = useRef<number[]>([]); // crossing times of the things now in the sky
    useEffect(() => {
        if (!active) {
            // the sky is empty after a pause (or the shop on the phone): a thing kept here would start its flight again from the edge
            setThings([]);
            setHits([]);
            return;
        }
        const timers: number[] = [];
        const launch = (kind: Thing["kind"]) => {
            const fly = box ? 0 : skyY(floorsNow.current, kind === "plane");
            if (fly === null) {
                return; // no free sky: better nothing than a bird behind the top bar
            }
            // every thing flies at its own random speed (its crossing time is drawn from a range for its kind, +-35%);
            // no two things in the sky share a speed: a new one differs from every flying one by at least 6% of the base time
            const base = box
                ? (kind === "plane" || kind === "ufo" ? 7 : kind === "balloon" ? 11 : 5)
                : (kind === "plane" || kind === "ufo" ? 22 : kind === "balloon" ? 38 : 13);
            const gap = base * 0.06;
            let s = base;
            for (let tries = 0; tries < 50; tries++) {
                s = Math.round(base * (0.65 + Math.random() * 0.7) * 100) / 100;
                if (flying.current.every(o => Math.abs(o - s) >= gap)) {
                    break;
                }
            }
            // the wind carries what is light: a balloon always drifts the way the wind blows, and quicker the stronger it is; in a strong wind the birds fly with it too
            // (in the catalog's little sky there is no weather: they fly as they always did)
            const sky = box ? null : currentWeather();
            const windy = sky ? sky.fx.wind : 0;
            let left: boolean | undefined;
            if (sky && (kind === "balloon" || ((kind === "bird" || kind === "flock") && windy > 0.5))) {
                left = sky.windDir < 0;
                if (kind === "balloon") {
                    s = Math.round(s * (1 - 0.45 * windy) * 100) / 100;
                }
            }
            flying.current.push(s);
            window.setTimeout(() => {
                const i = flying.current.indexOf(s);
                if (i >= 0) {
                    flying.current.splice(i, 1);
                }
            }, s * 1000 + 500);
            const t: Thing = box
                ? { id: ++lastId, kind, y: 6 + Math.random() * 14, x: 10 + Math.random() * 70, s }
                : { id: ++lastId, kind, y: fly as number, x: 0, s, left };
            // the sky is heard: a plane, a saucer, the balloon letting go (synthesized), birds and a bat (recorded, when there are the samples)
            if (kind === "bird" || kind === "flock") {
                flyBy("bird", t.s, () => panOfFlyer(t.id));
            } else if (kind === "ufo") {
                // the saucer plays its tune again and again on its way, with a short pause (UFO_PAUSE_S) between two tunes: the tune is chosen here, heard and shown
                const beep = () => {
                    const tune = Array.from({ length: UFO_NOTES }, () => Math.floor(Math.random() * UFO_TUNE_SIZE));
                    setUfoTune(tune);
                    playAt("ufo", panOfFlyer(t.id));
                    setUfoTune(null);
                    setBeeps(b => ({ ...b, [t.id]: tune }));
                };
                const period = UFO_NOTES * UFO_STEP + UFO_PAUSE_S;
                const mine: number[] = [];
                for (let at = 0; at + UFO_NOTES * UFO_STEP <= t.s; at += period) {
                    mine.push(window.setTimeout(beep, at * 1000));
                }
                sounds.current[t.id] = mine;
                timers.push(...mine);
            } else if (kind !== "plane") {
                // a single sound (the balloon, the bat) is heard three times while it crosses the sky: at the start, a third and two thirds of the way
                // (the plane is silent) each time at the place where the thing is just then (the first a moment later: it has to be on the screen)
                const mine = [0.05, t.s / 3, (t.s * 2) / 3].map(sec => window.setTimeout(() => playAt(kind, panOfFlyer(t.id)), sec * 1000));
                sounds.current[t.id] = mine;
                timers.push(...mine);
            }
            setThings(a => [...a.slice(-3), t]);
            window.setTimeout(() => setThings(a => a.filter(x => x.id !== t.id)), t.s * 1000 + 500);
        };
        const onLab = (e: Event) => launch((e as CustomEvent).detail as Thing["kind"]);
        const name = box ? AMBIENT_DEMO_EVENT : AMBIENT_EVENT;
        window.addEventListener(name, onLab);
        // the kid's balloon leaves his hand and rises out of the game; when he is not on the screen, it flies across the sky as before
        const onRise = (e: Event) => {
            const id = ((e as CustomEvent).detail as { id: number }).id;
            const el = box ? null : (document.querySelector(`[data-kid-balloon="${id}"]`) as HTMLElement | null);
            if (!el) {
                launch("balloon");
                return;
            }
            const r = el.getBoundingClientRect();
            const x = r.left + r.width / 2 - 11;
            const y = r.top + r.height / 2 - 11;
            const s = Math.round(((y + 80) / 45) * 100) / 100; // up past the top edge of the window, about 45 px a second
            const t: Thing = { id: ++lastId, kind: "balloon", y, x, s, rise: true };
            const mine = [0.05, s / 3, (s * 2) / 3].map(sec => window.setTimeout(() => playAt("balloon", panOfFlyer(t.id)), sec * 1000));
            sounds.current[t.id] = mine;
            timers.push(...mine);
            setThings(a => [...a.slice(-3), t]);
            window.setTimeout(() => setThings(a => a.filter(o => o.id !== t.id)), s * 1000 + 500);
        };
        window.addEventListener(BALLOON_RISE_EVENT, onRise);
        return () => {
                timers.forEach(window.clearTimeout);
                window.removeEventListener(name, onLab);
                window.removeEventListener(BALLOON_RISE_EVENT, onRise);
        };
    }, [active, isNight, box]);
    if (!active) {
        return null;
    }
    /** where a flying thing is now, and how far the sky reaches from there (null: it is not on the screen) */
    const placeOf = (t: Thing) => {
        const el = document.querySelector(`[data-fly="${t.id}"]`) as HTMLElement | null;
        if (!el) {
            return null;
        }
        const r = el.getBoundingClientRect();
        let x = r.left + r.width / 2;
        let y = r.top + r.height / 2;
        let w = window.innerWidth;
        const parent = el.offsetParent as HTMLElement | null;
        if (box && parent) {
            const p = parent.getBoundingClientRect();
            x -= p.left;
            y -= p.top;
            w = p.width;
        }
        return { x, y, w };
    };
    const end = (hit: Hit, ms: number) => {
        setThings(a => a.filter(o => o.id !== hit.id));
        setHits(h => [...h.slice(-3), hit]);
        window.setTimeout(() => setHits(h => h.filter(o => o !== hit)), ms + 100);
    };
    /** a thing in the sky is tapped: it is taken out of its flight and stops where it is, then bursts, dives or flies off (see TAPPABLE) */
    const tap = (t: Thing, e: React.PointerEvent) => {
        e.stopPropagation();
        const el = document.querySelector(`[data-fly="${t.id}"]`) as HTMLElement | null;
        if (!el) {
            return;
        }
        if (t.kind !== "balloon" && t.kind !== "plane") {
            const at = placeOf(t);
            if (!at) {
                return;
            }
            (sounds.current[t.id] || []).forEach(window.clearTimeout);
            delete sounds.current[t.id];
            const pan = panOfFlyer(t.id);
            const left = t.left === undefined ? t.id % 2 === 0 : t.left;
            const kind: Hit["kind"] = t.kind === "bird" ? "startle" : t.kind === "flock" ? "scatter" : t.kind === "bat" ? "turn" : "beam";
            const back = left ? at.w - at.x : at.x;
            const hit: Hit = { id: t.id, kind, x: at.x, y: at.y, left, box: !!box, drop: 0, w: at.w, back, s: t.s, thing: t };
            if (kind === "startle" || kind === "scatter") {
                playAt("bird", pan, true);
            } else if (kind === "turn") {
                playAt("bat", pan, true);
            } else {
                playAt("ufoAway", pan);
                // now and then the saucer takes a balloon that is in the sky along with it
                const balloon = things.find(o => o.kind === "balloon");
                const bat = balloon && Math.random() < ABDUCT_CHANCE ? placeOf(balloon) : null;
                if (balloon && bat) {
                    (sounds.current[balloon.id] || []).forEach(window.clearTimeout);
                    delete sounds.current[balloon.id];
                    end({ id: balloon.id, kind: "lift", x: bat.x, y: bat.y, left: false, box: !!box, drop: 0, w: bat.w, back: 0, s: balloon.s, thing: balloon }, ESCAPE_MS.lift);
                }
            }
            const turnMs = kind === "turn" ? 900 + (back + 40) / (((1.24 * at.w) / (t.s * 1000)) * 1.3) : 0;
            end(hit, kind === "turn" ? turnMs : ESCAPE_MS[kind]);
            return;
        }
        const at = placeOf(t);
        if (!at) {
            return;
        }
        const { x, y } = at;
        (sounds.current[t.id] || []).forEach(window.clearTimeout);
        delete sounds.current[t.id];
        const pan = panOfFlyer(t.id);
        const left = t.left === undefined ? t.id % 2 === 0 : t.left;
        const kind = t.kind === "balloon" ? "pop" : "fall";
        playAt(kind === "pop" ? "balloonPop" : "planeAway", pan);
        const hit: Hit = { id: t.id, kind, x, y, left, box: !!box, drop: 0, w: at.w, back: 0, s: t.s, thing: t };
        setThings(a => a.filter(o => o.id !== t.id));
        setHits(h => [...h.slice(-3), hit]);
        window.setTimeout(() => setHits(h => h.filter(o => o !== hit)), (kind === "pop" ? POP_MS : PLANE_AWAY_S * 1000) + 100);
    };
    const shown = (t: Thing) => (t.kind === "ufo" ? <Beeper tune={beeps[t.id] || NO_TUNE}>{look(t, t.id % 2 === 0)}</Beeper> : look(t, t.left === undefined ? t.id % 2 === 0 : t.left));
    return (
        <>
            {hits.map(h =>
                h.kind === "pop" ? (
                    <Pop key={"h" + h.id} hit={h} />
                ) : h.kind === "fall" ? (
                    <Climb key={"h" + h.id} hit={h} />
                ) : (
                    <Escape key={"h" + h.id} hit={h}>
                        {i => (h.kind === "scatter" ? look({ ...h.thing, kind: "bird" }, h.left) : look(h.thing, h.left))}
                    </Escape>
                )
            )}
            {things.map(t =>
                t.rise ? (
                    <Rising key={t.id} data-fly={t.id} style={{ left: t.x, top: t.y, ["--rise" as string]: `${-(t.y + 80)}px`, ["--rise-s" as string]: `${t.s}s` } as React.CSSProperties}>
                        <span>
                            {TAPPABLE[t.kind] ? (
                                <Grab type="button" aria-label={TAP_NAME[t.kind]} onPointerDown={e => tap(t, e)}>
                                    {shown(t)}
                                </Grab>
                            ) : (
                                shown(t)
                            )}
                        </span>
                    </Rising>
                ) : (
                    <Mover key={t.id} data-fly={t.id} s={t.s} y={t.y} box={box} reverse={t.left === undefined ? t.id % 2 === 0 : t.left} plane={t.kind === "plane"} machine={t.kind === "plane" || t.kind === "ufo" || t.kind === "balloon"}>
                        <span>
                            {TAPPABLE[t.kind] ? (
                                <Grab type="button" aria-label={TAP_NAME[t.kind]} onPointerDown={e => tap(t, e)}>
                                    {shown(t)}
                                </Grab>
                            ) : (
                                shown(t)
                            )}
                        </span>
                    </Mover>
                )
            )}
        </>
    );
};

export default AmbientLife;
