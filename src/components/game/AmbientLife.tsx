import React, { useEffect, useRef, useState } from "react";
import { emojiSrc } from "../../emoji";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { maxFloorPx } from "../building/BuildingStyled";
import { flyBy, panOfFlyer, play, playAt, PLANE_FALL_S, setUfoTune, UFO_NOTES, UFO_PAUSE_S, UFO_STEP, UFO_TUNE_SIZE } from "../../game/sound";
import { DESK_TOP } from "../../layout";
import { currentWeather } from "../../game/weatherStore";
import { BAR, SP } from "./theme";
import { PAGE, PREVIEW } from "../../layers";
import { Hotspot } from "../ui";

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

type Thing = { id: number; kind: "bird" | "flock" | "plane" | "balloon" | "bat" | "ufo"; y: number; x: number; s: number; left?: boolean };
/** a tapped thing, stopped where it was hit (px from the top left of its sky): the balloon bursts there, the plane dives from there */
type Hit = { id: number; kind: "pop" | "fall"; x: number; y: number; left: boolean; box: boolean; drop: number };

// THE TAPS. A balloon that is tapped bursts: a flash, a ring of air and the shreds of its skin flying out and falling, and it is gone.
// A plane that is tapped drops its nose and dives out of sight (it fades before it reaches the roof: nothing falls in front of the building).
const TAPPABLE: { [k: string]: boolean } = { balloon: true, plane: true };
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
const Dive: React.FC<{ hit: Hit }> = ({ hit }) => {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !el.animate) {
            return;
        }
        const m = hit.left ? -1 : 1;
        const flip = hit.left ? "scaleX(-1) " : "";
        // it goes on forward a little, the nose drops past straight down, and it falls faster and faster (gravity), fading out at the end
        const a = el.animate(
            [
                { transform: `translate(-50%, -50%) translate(0px, 0px) ${flip}rotate(41deg)`, opacity: 1 },
                { transform: `translate(-50%, -50%) translate(${m * 40}px, ${hit.drop * 0.15}px) ${flip}rotate(95deg)`, opacity: 1, offset: 0.3 },
                { transform: `translate(-50%, -50%) translate(${m * 70}px, ${hit.drop * 0.6}px) ${flip}rotate(126deg)`, opacity: 1, offset: 0.75 },
                { transform: `translate(-50%, -50%) translate(${m * 80}px, ${hit.drop}px) ${flip}rotate(134deg)`, opacity: 0 }
            ],
            { duration: PLANE_FALL_S * 1000, easing: "cubic-bezier(0.45, 0, 0.9, 0.6)", fill: "forwards" }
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
            <u className="flap" style={{ animationDelay: n * 60 + "ms" }}><img className="emo" src={emojiSrc("own-bird")} alt="bird" draggable={false} /></u>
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
            return;
        }
        let id = 0;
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
                ? { id: ++id, kind, y: 6 + Math.random() * 14, x: 10 + Math.random() * 70, s }
                : { id: ++id, kind, y: fly as number, x: 0, s, left };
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
                for (let at = 0; at + UFO_NOTES * UFO_STEP <= t.s; at += period) {
                    timers.push(window.setTimeout(beep, at * 1000));
                }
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
        return () => {
                timers.forEach(window.clearTimeout);
                window.removeEventListener(name, onLab);
        };
    }, [active, isNight, box]);
    if (!active) {
        return null;
    }
    /** a balloon or a plane is tapped: it is taken out of its flight and stops where it is, then bursts or dives */
    const tap = (t: Thing, e: React.PointerEvent) => {
        e.stopPropagation();
        const el = document.querySelector(`[data-fly="${t.id}"]`) as HTMLElement | null;
        if (!el) {
            return;
        }
        const r = el.getBoundingClientRect();
        let x = r.left + r.width / 2;
        let y = r.top + r.height / 2;
        let drop = 0.5 * window.innerHeight;
        const parent = el.offsetParent as HTMLElement | null;
        if (box && parent) {
            const p = parent.getBoundingClientRect();
            x -= p.left;
            y -= p.top;
            drop = Math.max(30, p.height - y + 20);
        } else {
            const roof = document.querySelector("[data-building]") as HTMLElement | null;
            const top = roof ? roof.getBoundingClientRect().top : window.innerHeight;
            drop = Math.max(60, top - y - 24);
        }
        (sounds.current[t.id] || []).forEach(window.clearTimeout);
        delete sounds.current[t.id];
        const pan = panOfFlyer(t.id);
        const left = t.left === undefined ? t.id % 2 === 0 : t.left;
        const kind = t.kind === "balloon" ? "pop" : "fall";
        playAt(kind === "pop" ? "balloonPop" : "planeFall", pan);
        const hit: Hit = { id: t.id, kind, x, y, left, box: !!box, drop };
        setThings(a => a.filter(o => o.id !== t.id));
        setHits(h => [...h.slice(-3), hit]);
        window.setTimeout(() => setHits(h => h.filter(o => o !== hit)), (kind === "pop" ? POP_MS : PLANE_FALL_S * 1000) + 100);
    };
    const shown = (t: Thing) => (t.kind === "ufo" ? <Beeper tune={beeps[t.id] || NO_TUNE}>{look(t, t.id % 2 === 0)}</Beeper> : look(t, t.left === undefined ? t.id % 2 === 0 : t.left));
    return (
        <>
            {hits.map(h => (h.kind === "pop" ? <Pop key={"h" + h.id} hit={h} /> : <Dive key={"h" + h.id} hit={h} />))}
            {things.map(t =>
                (
                    <Mover key={t.id} data-fly={t.id} s={t.s} y={t.y} box={box} reverse={t.left === undefined ? t.id % 2 === 0 : t.left} plane={t.kind === "plane"} machine={t.kind === "plane" || t.kind === "ufo" || t.kind === "balloon"}>
                        <span>
                            {TAPPABLE[t.kind] ? (
                                <Grab type="button" aria-label={t.kind === "balloon" ? "Pop the balloon" : "Tap the plane"} onPointerDown={e => tap(t, e)}>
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
