import React, { useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { CAB_H } from "../cabin";
import { CAR_SIGN } from "../../layers";
import { ENGINEER_RINGS_S, ENGINEER_RING_S, audioLag } from "../../game/sound";
import { callAt } from "../../game/uievents";

// THE CALL TO THE ENGINEER. While the phone rings at his end (the sound "engineer"), a green card with a handset lies over the striped sign of the
// broken car, exactly as big as the car: a dark green frame, a light green glass you can half see through, and a big dark green handset that
// trembles all the time a ring is heard (and only then), with two little waves going out of it. The card comes first, the first ring a moment
// later. When the ringing is over the card fades away and the stripes are seen again.
// All of it is one CSS animation that follows the rings of the sound (sound.ts: ENGINEER_RINGS_S), so it waits with the game when it is frozen.

const LEAD_S = ENGINEER_RINGS_S[0]; // the card is there first, the phone rings a moment later
const CYCLE_S = ENGINEER_RINGS_S.length > 1 ? ENGINEER_RINGS_S[1] - ENGINEER_RINGS_S[0] : ENGINEER_RING_S + 0.7;
/** from the click to the card gone: the card alone, the rings, and a short fade after the last */
export const CALL_CARD_S = ENGINEER_RINGS_S[ENGINEER_RINGS_S.length - 1] + ENGINEER_RING_S + 0.35;
// the part of one cycle the bell rings (the rest is the quiet between two rings): exactly the length of a ring of the sound
const ON = Math.round((ENGINEER_RING_S / CYCLE_S) * 10000) / 100;
const pct = (s: number) => Math.round((s / CALL_CARD_S) * 1000) / 10;
const at = (part: number) => Math.round(ON * part * 100) / 100; // a point inside the ring, 0..1

// (the shop shows the same card as the picture of the remote monitoring: UpgradeIcon.tsx)
export const DARK = "#1d5e36";
export const HANDSET = "M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z";
const LIGHT = "rgba(108, 214, 140, 0.5)";

// the card: it springs in, waits for the first ring, stays while it rings, and fades at the end
const card = keyframes`
    0% { opacity: 0; transform: scale(0.82); }
    ${pct(0.14)}% { opacity: 1; transform: scale(1.04); }
    ${pct(0.28)}% { transform: scale(1); }
    ${pct(CALL_CARD_S - 0.35)}% { opacity: 1; transform: scale(1); }
    100% { opacity: 0; transform: scale(0.96); }
`;
// the glass lights up with the ring and goes quiet with it
const glow = keyframes`
    0% { background-color: rgba(150, 240, 175, 0.34); }
    ${at(0.5)}% { background-color: rgba(150, 240, 175, 0.2); }
    ${ON}%, 100% { background-color: rgba(150, 240, 175, 0); }
`;
// the handset trembles all the time the bell rings, as hard at the end as at the start, and lies still in the quiet between
const SHAKES = 16;
const tremble = keyframes`
    0% { transform: rotate(0deg) scale(1); }
    ${Array.from({ length: SHAKES }, (_, i) => `${at((i + 0.5) / (SHAKES + 0.5))}% { transform: rotate(${i % 2 ? 11 : -11}deg) scale(1.07); }`).join("\n")}
    ${ON}%, 100% { transform: rotate(0deg) scale(1); }
`;
// the two waves of the ring go out of the handset, the small one first; both are gone when the ring stops
const waveIn = keyframes`
    0% { opacity: 0; transform: scale(0.6); }
    ${at(0.2)}% { opacity: 1; }
    ${at(0.85)}% { opacity: 1; transform: scale(1.15); }
    ${ON}%, 100% { opacity: 0; transform: scale(1.2); }
`;
const waveOut = keyframes`
    0%, ${at(0.15)}% { opacity: 0; transform: scale(0.6); }
    ${at(0.35)}% { opacity: 1; }
    ${at(0.85)}% { opacity: 1; transform: scale(1.15); }
    ${ON}%, 100% { opacity: 0; transform: scale(1.2); }
`;
// each of them goes round once a ring, from the first ring on (before it: no effect at all), and ends still
const rings = `${CYCLE_S}s ${LEAD_S}s ${ENGINEER_RINGS_S.length} forwards`;

const Card = styled.div`
    position: absolute;
    /* one pixel bigger than the striped sign on every side: its edge never peeks out (the card is drawn on a layer of its own while it moves,
       and that rounds its edges to whole pixels; the rounded corners would let the stripes show too) */
    left: -1px;
    right: -1px;
    bottom: -1px;
    height: calc(${CAB_H} + 2px);
    z-index: ${CAR_SIGN.call};
    box-sizing: border-box;
    border: 2px solid ${DARK};
    border-radius: 2px;
    background: ${LIGHT};
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35) inset, 0 2px 6px rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    overflow: hidden;
    transform-origin: 50% 60%;
    animation: ${card} ${CALL_CARD_S}s cubic-bezier(0.3, 0.7, 0.4, 1) both;
    /* the card is drawn a moment after the ring was started: it skips what it has missed (--card-delay is 0 or less) */
    animation-delay: var(--card-delay, 0s);
    /* the light of a ring, over the glass */
    &::before {
        content: "";
        position: absolute;
        inset: 0;
        animation: ${glow} linear ${rings};
        animation-delay: var(--ring-delay, ${LEAD_S}s);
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
        animation: ${tremble} linear ${rings};
        animation-delay: var(--ring-delay, ${LEAD_S}s);
    }
    .wave {
        transform-box: view-box;
        transform-origin: 13px 11px;
        opacity: 0;
        animation: ${waveOut} ease-out ${rings};
        animation-delay: var(--ring-delay, ${LEAD_S}s);
    }
    .wave.small {
        animation-name: ${waveIn};
    }
`;

/** the green card of a call to the engineer of car `carId`; `onDone` when it has faded away */
export const CallCard: React.FC<{ carId: number; onDone: () => void }> = ({ carId, onDone }) => {
    // The ring was started at the click (callAt), the card is drawn a little later (the game redraws the building first, and a busy browser can
    // take a while): the card skips the time it has missed. The ring itself is heard a little after it was started (the sound card: audioLag),
    // so the handset trembles that much later. Both are measured once, when the card comes.
    const [sync] = useState(() => {
        const missed = callAt[carId] !== undefined ? Math.max(0, Math.min(CALL_CARD_S, (performance.now() - callAt[carId]) / 1000)) : 0;
        return {
            ["--card-delay" as string]: `${-missed}s`,
            ["--ring-delay" as string]: `${LEAD_S + audioLag() - missed}s`
        } as React.CSSProperties;
    });
    return (
    <Card
        aria-hidden
        style={sync}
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
            <path className="wave small" d="M13 7.2a3.8 3.8 0 0 1 3.8 3.8" fill="none" stroke={DARK} strokeWidth="1.7" strokeLinecap="round" />
            {/* an old handset: the earpiece on top, the mouthpiece below */}
            <path
                className="handset"
                fill={DARK}
                d={HANDSET}
            />
        </svg>
    </Card>
    );
};
