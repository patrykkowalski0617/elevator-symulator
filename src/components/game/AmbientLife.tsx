import React, { useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { maxFloorPx } from "../building/BuildingStyled";
import { flyBy, play } from "../../game/sound";
import { DESK_TOP } from "../../layout";
import { BAR, SP } from "./theme";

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
    z-index: ${props => (props.box ? 3 : 45)};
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

type Thing = { id: number; kind: "bird" | "flock" | "plane" | "balloon" | "bat" | "ufo"; y: number; x: number; s: number };

export const pickAmbient = (night: boolean, r: number): Thing["kind"] => {
    // everything flies by day and by night except the birds (day only) and the bat (night only)
    if (night) {
        return r < 0.08 ? "ufo" : r < 0.5 ? "bat" : r < 0.75 ? "plane" : "balloon";
    }
    return r < 0.14 ? "bird" : r < 0.24 ? "flock" : r < 0.6 ? "plane" : r < 0.96 ? "balloon" : "ufo";
};

// flying left (reverse) or right; the birds' emoji look left, the plane looks up-right (turned along its slightly rising path)
const look = (t: Thing, left: boolean) => {
    const bird = (n: number) => (
        <b key={n} style={{ transform: left ? undefined : "scaleX(-1)" }}>
            <u className="flap" style={{ animationDelay: n * 60 + "ms" }}>🐦</u>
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
export const skyRange = (floors: number, w: number, h: number, plane = false): { min: number; max: number } => {
    if (w <= 820) {
        // the phone: the building stands at the bottom of the space between the bars (see BuildingStyled), the sky is what is left above it;
        // the messages are right under the top bar: the things fly below them
        const min = BAR.top + SP[1] + 2 + TOAST_H + 10;
        const room = h - 146;
        const free = room - Math.min(room, floors * maxFloorPx(floors) + 12);
        return { min, max: Math.max(min + 10, 110 + free - 40 - (plane ? 0.06 * h : 0)) };
    }
    // the messages stand on the roof (see --roof-top in Game.tsx): the things fly well above them (the plane starts 6% of the height lower)
    const roof = 0.95 * h - Math.min(0.95 * h - DESK_TOP, floors * maxFloorPx(floors) + 12) - 20 + 3;
    return { min: 16, max: Math.max(30, roof - 14 - SPRITE_H - (plane ? 0.06 * h : 0)) };
};
const skyY = (floors: number, plane = false): number => {
    const r = skyRange(floors, window.innerWidth, window.innerHeight, plane);
    return r.min + Math.random() * (r.max - r.min);
};

const AmbientLife: React.FC<{ active: boolean; isNight: () => boolean; box?: boolean; floors?: number }> = ({ active, isNight, box, floors = 5 }) => {
    const [things, setThings] = useState<Thing[]>([]);
    const floorsNow = useRef(floors);
    floorsNow.current = floors;
    useEffect(() => {
        if (!active) {
            return;
        }
        let id = 0;
        const timers: number[] = [];
        const launch = (kind: Thing["kind"]) => {
            const t: Thing = box
                ? { id: ++id, kind, y: 6 + Math.random() * 14, x: 10 + Math.random() * 70, s: kind === "plane" || kind === "ufo" ? 7 : kind === "balloon" ? 11 : 5 }
                : { id: ++id, kind, y: skyY(floorsNow.current, kind === "plane"), x: 0, s: kind === "plane" || kind === "ufo" ? 22 : kind === "balloon" ? 38 : 13 };
            // the sky is heard: a plane, a saucer, the balloon letting go (synthesised), birds and a bat (recorded, when there are the samples)
            if (kind === "bird" || kind === "flock") {
                flyBy("bird", t.s);
            } else if (kind !== "plane") {
                // a single sound (the saucer, the balloon, the bat) is heard three times while it crosses the sky: at the start, a third and two thirds of the way
                play(kind); // (the plane is silent)
                [1, 2].forEach(i => timers.push(window.setTimeout(() => play(kind), (t.s * 1000 * i) / 3)));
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
    return (
        <>
            {things.map(t =>
                (
                    <Mover key={t.id} s={t.s} y={t.y} box={box} reverse={t.id % 2 === 0} plane={t.kind === "plane"} machine={t.kind === "plane" || t.kind === "ufo" || t.kind === "balloon"}>
                        <span>{look(t, t.id % 2 === 0)}</span>
                    </Mover>
                )
            )}
        </>
    );
};

export default AmbientLife;
