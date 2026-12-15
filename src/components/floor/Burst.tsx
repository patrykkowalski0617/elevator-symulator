import React, { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";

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
const BurstStyled = styled.div`
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
    z-index: 9;
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: -26px;
        top: -26px;
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(255, 244, 200, 0.95) 0%, rgba(255, 210, 110, 0.5) 38%, rgba(255, 190, 80, 0) 70%);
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
        border: 2px solid rgba(255, 236, 170, 0.9);
        animation: ${ring} 0.85s ease-out both;
    }
    em {
        position: absolute;
        left: -5px;
        top: -6px;
        font-style: normal;
        font-size: 11px;
        line-height: 1;
        color: #fff3c4;
        text-shadow: 0 0 5px #ffb347;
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

export const Burst: React.FC = () => (
    <BurstStyled>
        {SPARKS.map(([dx, dy], n) => (
            <em key={n} style={{ "--dx": dx, "--dy": dy, animationDelay: n * 40 + "ms" } as React.CSSProperties}>
                ✦
            </em>
        ))}
    </BurstStyled>
);

/**
 * Counts how many times the value has gone up since this was first shown:
 * use it as the key of a Burst to flash whenever something new appears.
 */
export const useRise = (value: number) => {
    const before = useRef(value);
    const [times, setTimes] = useState(0);
    useEffect(() => {
        if (value > before.current) {
            setTimes(t => t + 1);
        }
        before.current = value;
    }, [value]);
    return times;
};
