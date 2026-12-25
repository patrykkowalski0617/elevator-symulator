import React, { useContext } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { ShaftSlowContext } from "../../context";
import { Hotspot } from "../ui";
import { STAIR_X, stairW } from "../stickman/StickManStyled";

// THE FUSE BOX. On the ground floor, high on the wall by the stairs (the left lobby): a gray box with the yellow sign of high voltage. A power cut
// lasts until the player clicks it (engine.ts restorePower): then it pulses and a label says what to do. The click is told to whoever owns the
// simulation (the game, Game.tsx; or the small building of the catalog, DemoStage.tsx) by FUSE_EVENT.
export const FUSE_EVENT = "lift-fuse-box";

// only the opacity and the transform are animated (the old phones, see style_mixin/keyframes)
const ringPulse = keyframes`
    from { opacity: 0.9; transform: scale(0.85); }
    to { opacity: 0; transform: scale(1.9); }
`;
const nudge = keyframes`
    from { transform: translateX(0); }
    to { transform: translateX(3px); }
`;

const Box = styled(Hotspot)`
    top: 3px;
    width: 16px;
    height: 20px;
    z-index: 11;
    svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
    }
`;
// a yellow ring that keeps spreading from the box while the power is out
const Ring = styled.i`
    position: absolute;
    left: -5px;
    top: -4px;
    width: 26px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid #ffd21f;
    box-shadow: 0 0 6px 2px rgba(255, 210, 31, 0.8);
    animation: ${ringPulse} 1s ease-out infinite;
    pointer-events: none;
`;
// what to do, next to the box
const Ask = styled.b`
    position: absolute;
    left: calc(100% + 4px);
    top: 1px;
    padding: 1px 3px;
    border-radius: 3px;
    background: #ffd21f;
    color: #1d1d1d;
    font: 700 7px/9px Arial, sans-serif;
    white-space: nowrap;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
    animation: ${nudge} 0.45s ease-in-out infinite alternate;
    pointer-events: none;
    &::before {
        content: "◀ ";
    }
`;

/** the fuse box itself (drawn in the left lobby of the ground floor) */
export const FuseBox: React.FC<{ demo: boolean }> = ({ demo }) => {
    const sim = useContext(ShaftSlowContext);
    const out = !!sim.powerHeld;
    return (
        <Box
            type="button"
            disabled={!out}
            title={out ? "Fuse box: click to restore the power" : "Fuse box"}
            aria-label={out ? "Fuse box: click to restore the power" : "Fuse box"}
            style={{ left: STAIR_X + stairW() + 6 }}
            // the press itself restores the power: the building under the box takes the pointer on a press (and the people walking past
            // redraw it), so a click (the press and the release on the same box) was often lost and only a later one worked
            onPointerDown={e => {
                e.stopPropagation();
                if (out) {
                    window.dispatchEvent(new CustomEvent(FUSE_EVENT, { detail: { demo } }));
                }
            }}
            onClick={e => {
                e.stopPropagation();
                if ((e.nativeEvent as unknown as { detail: number }).detail === 0) {
                    window.dispatchEvent(new CustomEvent(FUSE_EVENT, { detail: { demo } })); // the keyboard (Enter, Space)
                }
            }}
        >
            {out ? <Ring /> : null}
            <svg viewBox="0 0 12 15" aria-hidden>
                {/* the gray metal box with its door and a little lock */}
                <rect x="0.5" y="0.5" width="11" height="14" rx="1" fill="#9aa1ab" stroke="#4b5059" />
                <rect x="1.8" y="1.8" width="8.4" height="11.4" rx="0.6" fill="#b4bac3" stroke="#6b717b" strokeWidth="0.5" />
                <rect x="9" y="7" width="0.9" height="1.8" fill="#4b5059" />
                {/* the sign of high voltage: a yellow triangle with a black edge and a black bolt */}
                <path d="M6 3 L9.4 9 L2.6 9 Z" fill="#ffd21f" stroke="#1d1d1d" strokeWidth="0.6" strokeLinejoin="round" />
                <path d="M6.4 4.6 L5.2 6.6 L6.2 6.6 L5.6 8.3 L7 6 L6 6 Z" fill="#1d1d1d" />
            </svg>
            {out ? <Ask>Click to restore power</Ask> : null}
        </Box>
    );
};
