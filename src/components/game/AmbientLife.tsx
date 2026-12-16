import React, { useEffect, useState } from "react";
import styled, { css, keyframes } from "styled-components";

// Little life around the tower, purely for the eyes: now and then something crosses the sky. It keeps the quiet
// minutes from being empty (see BALANCE_STUDY.md, the attention budget). Rare things are rarer on purpose.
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
const rise = keyframes`
    from { transform: translateY(0); }
    to { transform: translateY(-115vh); }
`;
const flap = keyframes`
    from { transform: scaleY(1); }
    to { transform: scaleY(0.55); }
`;
const sway = keyframes`
    from { transform: translateX(-14px); }
    to { transform: translateX(14px); }
`;

// machines (plane, UFO) fly smooth, only the living bob and flap
const Mover = styled.div<{ s: number; y: number; reverse?: boolean; plane?: boolean; machine?: boolean }>`
    position: fixed;
    left: 0;
    top: ${props => props.y}vh;
    z-index: 45;
    pointer-events: none;
    font-size: 22px;
    white-space: nowrap;
    animation: ${props => (props.plane ? climb : across)} ${props => props.s}s linear forwards ${props => (props.reverse ? "reverse" : "normal")};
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
const Riser = styled.div<{ s: number; x: number }>`
    position: fixed;
    left: ${props => props.x}vw;
    top: 100vh;
    z-index: 45;
    pointer-events: none;
    font-size: 26px;
    animation: ${rise} ${props => props.s}s linear forwards;
    span {
        display: inline-block;
        animation: ${sway} 2.4s ease-in-out infinite alternate;
    }
`;

// the test lab asks for a thing by name: window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: "plane" }))
export const AMBIENT_EVENT = "lift-ambient";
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
    if (night) {
        return r < 0.06 ? "ufo" : "bat";
    }
    return r < 0.35 ? "bird" : r < 0.6 ? "flock" : r < 0.8 ? "plane" : "balloon";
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
        default:
            return <b>🛸</b>;
    }
};

const AmbientLife: React.FC<{ active: boolean; isNight: () => boolean }> = ({ active, isNight }) => {
    const [things, setThings] = useState<Thing[]>([]);
    useEffect(() => {
        if (!active) {
            return;
        }
        let id = 0;
        const launch = (kind: Thing["kind"]) => {
            const t: Thing = { id: ++id, kind, y: 10 + Math.random() * 22, x: 4 + Math.random() * 90, s: kind === "plane" || kind === "ufo" ? 22 : kind === "balloon" ? 38 : 13 };
            setThings(a => [...a.slice(-3), t]);
            window.setTimeout(() => setThings(a => a.filter(x => x.id !== t.id)), t.s * 1000 + 500);
        };
        const onLab = (e: Event) => launch((e as CustomEvent).detail as Thing["kind"]);
        window.addEventListener(AMBIENT_EVENT, onLab);
        return () => {
                window.removeEventListener(AMBIENT_EVENT, onLab);
        };
    }, [active, isNight]);
    if (!active) {
        return null;
    }
    return (
        <>
            {things.map(t =>
                t.kind === "balloon" ? (
                    <Riser key={t.id} s={t.s} x={t.x}>
                        <span>🎈</span>
                    </Riser>
                ) : (
                    <Mover key={t.id} s={t.s} y={t.y} reverse={t.id % 2 === 0} plane={t.kind === "plane"} machine={t.kind === "plane" || t.kind === "ufo"}>
                        <span>{look(t, t.id % 2 === 0)}</span>
                    </Mover>
                )
            )}
        </>
    );
};

export default AmbientLife;
