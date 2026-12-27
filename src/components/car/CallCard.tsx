import React from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { CAB_H } from "../cabin";
import { CAR_SIGN } from "../../layers";
import { ENGINEER_RINGS_S, ENGINEER_RING_S } from "../../game/sound";

// THE CALL TO THE ENGINEER. While the phone rings at his end (the sound "engineer"), a green card with a handset lies over the striped sign of the
// broken car, exactly as big as the car: a dark green frame, a light green glass you can half see through, and a big dark green handset that
// trembles at every ring, with two little waves going out of it. When the ringing is over the card fades away and the stripes are seen again.
// All of it is one CSS animation that follows the rings of the sound (sound.ts: ENGINEER_RINGS_S), so it waits with the game when it is frozen.

const CYCLE_S = ENGINEER_RINGS_S.length > 1 ? ENGINEER_RINGS_S[1] - ENGINEER_RINGS_S[0] : ENGINEER_RING_S + 0.4;
/** from the first ring to the card gone: the rings, and a short fade after the last */
export const CALL_CARD_S = ENGINEER_RINGS_S[ENGINEER_RINGS_S.length - 1] + ENGINEER_RING_S + 0.35;
// the part of one cycle the bell rings (the rest is the quiet between two rings)
const ON = Math.round((ENGINEER_RING_S / CYCLE_S) * 100);
const pct = (s: number) => Math.round((s / CALL_CARD_S) * 1000) / 10;

const DARK = "#1d5e36";
const LIGHT = "rgba(108, 214, 140, 0.5)";

// the card: it springs in, stays while it rings, and fades at the end
const card = keyframes`
    0% { opacity: 0; transform: scale(0.82); }
    ${pct(0.12)}% { opacity: 1; transform: scale(1.04); }
    ${pct(0.24)}% { transform: scale(1); }
    ${pct(CALL_CARD_S - 0.35)}% { opacity: 1; transform: scale(1); }
    100% { opacity: 0; transform: scale(0.96); }
`;
// the glass lights up a little with every ring
const glow = keyframes`
    0% { background-color: rgba(108, 214, 140, 0.18); }
    ${Math.round(ON * 0.3)}% { background-color: rgba(150, 240, 175, 0.3); }
    ${ON}%, 100% { background-color: rgba(108, 214, 140, 0); }
`;
// the handset trembles while the bell rings, and lies still in the quiet between
const tremble = keyframes`
    0% { transform: rotate(0deg) scale(1); }
    ${ON * 0.08}% { transform: rotate(-14deg) scale(1.06); }
    ${ON * 0.2}% { transform: rotate(12deg) scale(1.06); }
    ${ON * 0.32}% { transform: rotate(-12deg) scale(1.06); }
    ${ON * 0.44}% { transform: rotate(11deg) scale(1.06); }
    ${ON * 0.56}% { transform: rotate(-10deg) scale(1.05); }
    ${ON * 0.68}% { transform: rotate(9deg) scale(1.04); }
    ${ON * 0.8}% { transform: rotate(-6deg) scale(1.02); }
    ${ON * 0.92}% { transform: rotate(3deg) scale(1); }
    ${ON}%, 100% { transform: rotate(0deg) scale(1); }
`;
// the two waves of the ring go out of the handset, one after the other
const wave = keyframes`
    0% { opacity: 0; transform: scale(0.6); }
    ${Math.round(ON * 0.25)}% { opacity: 1; }
    ${ON}% { opacity: 0; transform: scale(1.25); }
    100% { opacity: 0; transform: scale(1.25); }
`;

const Card = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: ${CAB_H};
    z-index: ${CAR_SIGN.call};
    box-sizing: border-box;
    border: 2px solid ${DARK};
    border-radius: 3px;
    background: ${LIGHT};
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35) inset, 0 2px 6px rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    overflow: hidden;
    transform-origin: 50% 60%;
    animation: ${card} ${CALL_CARD_S}s cubic-bezier(0.3, 0.7, 0.4, 1) both;
    /* the light of a ring, over the glass */
    &::before {
        content: "";
        position: absolute;
        inset: 0;
        animation: ${glow} ${CYCLE_S}s ease-out ${ENGINEER_RINGS_S.length} both;
    }
    svg {
        position: relative;
        /* as big as the card lets it be, with a little air round it (the handset and its waves fill the view box) */
        width: 94%;
        height: 94%;
        max-width: 80px;
        overflow: visible;
    }
    .handset {
        transform-box: fill-box;
        transform-origin: 50% 50%;
        animation: ${tremble} ${CYCLE_S}s linear ${ENGINEER_RINGS_S.length} both;
    }
    .wave {
        transform-box: view-box;
        transform-origin: 13px 11px;
        animation: ${wave} ${CYCLE_S}s ease-out ${ENGINEER_RINGS_S.length} both;
    }
    .wave + .wave {
        animation-delay: 0.12s;
    }
`;

/** the green card of a call to the engineer; `onDone` when it has faded away */
export const CallCard: React.FC<{ onDone: () => void }> = ({ onDone }) => (
    <Card
        aria-hidden
        onAnimationEnd={e => {
            // (the light of the glass is a ::before of the card: its end comes here too, and is not the end of the card)
            if (e.target === e.currentTarget && !(e.nativeEvent as AnimationEvent).pseudoElement) {
                onDone();
            }
        }}
    >
        <svg viewBox="2 2.6 19.8 19.4" preserveAspectRatio="xMidYMid meet">
            {/* the waves of the ring, up on the right, round the earpiece */}
            <path className="wave" d="M13 3.6a7.4 7.4 0 0 1 7.4 7.4" fill="none" stroke={DARK} strokeWidth="1.7" strokeLinecap="round" />
            <path className="wave" d="M13 7.2a3.8 3.8 0 0 1 3.8 3.8" fill="none" stroke={DARK} strokeWidth="1.7" strokeLinecap="round" />
            {/* an old handset: the earpiece on top, the mouthpiece below */}
            <path
                className="handset"
                fill={DARK}
                d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"
            />
        </svg>
    </Card>
);
