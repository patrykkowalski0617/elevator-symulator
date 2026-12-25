import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { BUILDING } from "../../layers";

const glow = keyframes`
    0% { transform: scale(0.2); opacity: 0; }
    25% { opacity: 1; }
    100% { transform: scale(1.7); opacity: 0; }
`;
const ring = keyframes`
    0% { transform: scale(0.2); opacity: 0.9; }
    100% { transform: scale(2.1); opacity: 0; }
`;
const star = keyframes`
    0% { transform: translate(0, 0) scale(0.2) rotate(0deg); opacity: 0; }
    20% { opacity: 1; }
    100% { transform: translate(var(--dx), var(--dy)) scale(1) rotate(140deg); opacity: 0; }
`;

// a one-time flash of light around something that has just appeared;
// it sits in the middle of its parent, which has to be positioned
// tone "blue": the same flash in the cold blue of the game's info color (the engineer is called)
const BurstStyled = styled.div`
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
    z-index: ${BUILDING.flash};
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: -26px;
        top: -26px;
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: var(--burst-glow, radial-gradient(circle, rgba(255, 244, 200, 0.95) 0%, rgba(255, 210, 110, 0.5) 38%, rgba(255, 190, 80, 0) 70%));
        animation: ${glow} 0.95s ease-out both;
    }
    &::after {
        content: "";
        position: absolute;
        left: -14px;
        top: -14px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 2px solid var(--burst-ring, rgba(255, 236, 170, 0.9));
        animation: ${ring} 0.85s ease-out both;
    }
    em {
        position: absolute;
        left: -5px;
        top: -6px;
        font-style: normal;
        font-size: 11px;
        line-height: 1;
        color: var(--burst-star, #fff3c4);
        text-shadow: 0 0 5px var(--burst-shadow, #ffb347);
        animation: ${star} 0.95s ease-out both;
    }
`;

const SPARKS: Array<[string, string]> = [
    ["-24px", "-16px"],
    ["22px", "-20px"],
    ["-20px", "14px"],
    ["26px", "10px"],
    ["2px", "-28px"]
];

const BLUE = {
    "--burst-glow": "radial-gradient(circle, rgba(222, 236, 255, 0.95) 0%, rgba(127, 176, 255, 0.55) 38%, rgba(106, 167, 255, 0) 70%)",
    "--burst-ring": "rgba(170, 205, 255, 0.9)",
    "--burst-star": "#e6f0ff",
    "--burst-shadow": "#6aa7ff"
} as React.CSSProperties;

// a new thing also has its colors turned up for a while, then they fade back to normal
export const GLOW_MS = 9000;
export const GLOW: Keyframe[] = [
    { filter: "saturate(3) contrast(1.2) brightness(1.35)", offset: 0 },
    { filter: "saturate(2.8) contrast(1.18) brightness(1.3)", offset: 0.65 },
    { filter: "saturate(1) contrast(1) brightness(1)", offset: 1 }
];

/**
 * tone "blue" and glow={false} flash only; otherwise the thing that has appeared gets the glow:
 * the element the Burst sits in (or, if that one is a zero-size wrapper, the one around it);
 * a selector starting with "<" means the closest ancestor that matches it;
 * mark = remember when this thing appeared (glowStamps), for things that move house and have to glow on arrival;
 * glow = a selector looks for the things (all matches) inside that element instead
 */
/** when the marked things last appeared: lets a figure that walks to another floor go on glowing there */
export const glowStamps: Record<string, number> = {};

export const Burst: React.FC<{ tone?: "blue"; glow?: string | false; mark?: string }> = ({ tone, glow, mark }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const me = ref.current;
        if (mark) {
            glowStamps[mark] = Date.now();
        }
        if (!me || tone === "blue" || glow === false || !me.parentElement || !me.animate) {
            return;
        }
        let base: HTMLElement | null = me.parentElement;
        if (!base.offsetWidth || !base.offsetHeight) {
            base = base.parentElement;
        }
        const targets =
            base && typeof glow === "string"
                ? glow[0] === "<"
                    ? [base.closest<HTMLElement>(glow.slice(1))].filter((t): t is HTMLElement => !!t)
                    : Array.from(base.querySelectorAll<HTMLElement>(glow))
                : base
                ? [base]
                : [];
        if (!targets.length) {
            return;
        }
        const anims = targets.map(t => t.animate(GLOW, { duration: GLOW_MS, easing: "linear" }));
        return () => anims.forEach(a => a.cancel());
    }, []);
    return (
        <BurstStyled ref={ref} style={tone === "blue" ? BLUE : undefined}>
            {SPARKS.map(([dx, dy], n) => (
                <em key={n} style={{ "--dx": dx, "--dy": dy, animationDelay: n * 40 + "ms" } as React.CSSProperties}>
                    ✦
                </em>
            ))}
        </BurstStyled>
    );
};

// while the shop drawer of a phone is open the building is hidden behind it: the flashes wait until it is closed
let held = false;
const listeners = new Set<() => void>();
export const holdFlashes = (on: boolean) => {
    if (held !== on) {
        held = on;
        listeners.forEach(f => f());
    }
};

/**
 * Counts how many times the value has gone up since this was first shown:
 * use it as the key of a Burst to flash whenever something new appears.
 */
export const useRise = (value: number) => {
    const before = useRef(value);
    const [times, setTimes] = useState(0);
    const [isHeld, setHeld] = useState(held);
    useEffect(() => {
        const f = () => setHeld(held);
        listeners.add(f);
        return () => {
            listeners.delete(f);
        };
    }, []);
    useEffect(() => {
        if (isHeld) {
            return;
        }
        if (value > before.current) {
            setTimes(t => t + 1);
        }
        before.current = value;
    }, [value, isHeld]);
    return times;
};
