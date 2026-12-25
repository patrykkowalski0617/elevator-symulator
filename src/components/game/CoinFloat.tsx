import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { T } from "./theme";
import { PANEL } from "../../layers";

// every gain and every spend of coins floats up from the number itself like a note: green for a gain (money), red for a spend
const drift = keyframes`
    0% { transform: translate(0, 4px) scale(0.8); opacity: 0; }
    15% { opacity: 1; transform: translate(0, -2px) scale(1.05); }
    55% { transform: translate(calc(var(--dx) * 0.6), -18px) scale(1); }
    100% { transform: translate(var(--dx), -38px) scale(0.95); opacity: 0; }
`;

const Anchor = styled.span`
    position: relative;
    display: inline-block;
    width: 0;
    height: 0;
    vertical-align: baseline;
    pointer-events: none;
`;

const Note = styled.b<{ gain: boolean; onGold?: boolean }>`
    position: absolute;
    /* it starts on the number and leaves it upwards: the new coins come out of the old ones */
    right: 0;
    bottom: 0;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 700;
    line-height: 1;
    /* on the gold shop button a dark green with a light edge, elsewhere the green of the interface with a dark edge */
    color: ${props => (props.gain ? (props.onGold ? "#0b6b32" : T.good) : T.alarm)};
    text-shadow: ${props => (props.onGold ? "0 0 3px rgba(255, 244, 214, 0.95), 0 0 1px rgba(255, 244, 214, 1)" : "0 0 4px rgba(0, 0, 0, 0.85), 0 1px 0 rgba(0, 0, 0, 0.7)")};
    animation: ${drift} 1.9s ease-out both;
    z-index: ${PANEL.coins};
`;

interface Note {
    id: number;
    v: number;
    dx: number;
}

/** put it next to the number of coins; `perMin` is the quiet drip (rent minus electricity) that is not worth a note */
export const CoinFloat: React.FC<{ coins: number; perMin: number; onGold?: boolean }> = ({ coins, perMin, onGold }) => {
    const [notes, setNotes] = useState<Note[]>([]);
    const prev = useRef<{ c: number; at: number } | null>(null);
    const pending = useRef(0);
    const id = useRef(0);
    useEffect(() => {
        const now = Date.now();
        const p = prev.current;
        prev.current = { c: coins, at: now };
        if (!p) {
            return;
        }
        const d = coins - p.c - (perMin / 60) * ((now - p.at) / 1000);
        if (Math.abs(coins - p.c) > 600) {
            pending.current = 0; // a new run
            return;
        }
        pending.current += d;
        if (Math.abs(pending.current) >= 1.5) {
            const v = Math.round(pending.current);
            pending.current = 0;
            const n = { id: ++id.current, v, dx: (id.current % 2 ? 1 : -1) * (8 + (id.current % 3) * 4) };
            setNotes(a => [...a.slice(-3), n]);
            window.setTimeout(() => setNotes(a => a.filter(x => x.id !== n.id)), 2000);
        }
    }, [coins, perMin]);
    return (
        <Anchor aria-hidden="true">
            {notes.map(n => (
                <Note key={n.id} gain={n.v > 0} onGold={onGold} style={{ ["--dx" as any]: n.dx + "px" }}>
                    {n.v > 0 ? "+" : "−"}
                    {Math.abs(n.v)}
                </Note>
            ))}
        </Anchor>
    );
};
