import React, { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { ShaftSlowContext } from "../../context";
import { Hotspot } from "../ui";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { BUILDING } from "../../layers";
import { play, powerOnMs } from "../../game/sound";
import { t } from "../../i18n";

// THE FUSE BOX. On the ground floor, high on the wall by the stairs (the left lobby): a gray box with the yellow sign of high voltage. A power cut
// lasts until the player clicks it (engine.ts restorePower): then it pulses and a label says what to do. The click is told to whoever owns the
// simulation (the game, Game.tsx; or the small building of the catalog, DemoStage.tsx) by FUSE_EVENT. The click first plays the whole sound of
// the power coming back (sound.ts powerOn) and only at its end is FUSE_EVENT sent: then the cars move and the lamps go on.
export const FUSE_EVENT = "lift-fuse-box";

// when the fuse box last played the sound of the power coming back: the sound director does not play it again when the power comes on
let soundedAt = -Infinity;
/** the sound of the power coming back has just been played by the fuse box (useSoundDirector.ts skips its own) */
export const fuseSounded = () => Date.now() - soundedAt < powerOnMs() + 2000;

// only the opacity and the transform are animated (the old phones, see style_mixin/keyframes)
const ringPulse = keyframes`
    from { opacity: 0.9; transform: scale(0.85); }
    to { opacity: 0; transform: scale(1.9); }
`;
const nudge = keyframes`
    from { transform: translateX(0); }
    to { transform: translateX(3px); }
`;

// It hangs on the wall: the people walk in front of it. The box has no z-index of its own on purpose (that is the layer of the wall, BUILDING.wall):
// with one it would shut its label in with it, behind the people, and the label must be read (BUILDING.prompt).
const HIT = 10; // the hit area is this much bigger than the box on every side (see Hotspot)
const Box = styled(Hotspot)`
    top: 3px;
    width: 16px;
    height: 20px;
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
    z-index: ${BUILDING.prompt};
    &::before {
        content: "◀ ";
    }
`;

/** the picture of the box */
export const FuseBoxArt: React.FC = () => (
    <svg viewBox="0 0 12 15" aria-hidden>
        {/* the gray metal box with its door and a little lock */}
        <rect x="0.5" y="0.5" width="11" height="14" rx="1" fill="#9aa1ab" stroke="#4b5059" />
        <rect x="1.8" y="1.8" width="8.4" height="11.4" rx="0.6" fill="#b4bac3" stroke="#6b717b" strokeWidth="0.5" />
        <rect x="9" y="7" width="0.9" height="1.8" fill="#4b5059" />
        {/* the sign of high voltage: a yellow triangle with a black edge and a black bolt */}
        <path d="M6 3 L9.4 9 L2.6 9 Z" fill="#ffd21f" stroke="#1d1d1d" strokeWidth="0.6" strokeLinejoin="round" />
        <path d="M6.4 4.6 L5.2 6.6 L6.2 6.6 L5.6 8.3 L7 6 L6 6 Z" fill="#1d1d1d" />
    </svg>
);

/** the fuse box itself (drawn in the left lobby of the ground floor) */
export const FuseBox: React.FC<{ demo: boolean }> = ({ demo }) => {
    const sim = useContext(ShaftSlowContext);
    const held = !!sim.powerHeld;
    const [busy, setBusy] = useState(false); // pressed: the sound plays, the power is not back yet
    const out = held && !busy;
    const ref = useRef<HTMLButtonElement>(null);
    const timer = useRef(0);
    useEffect(() => {
        if (!held) {
            setBusy(false);
        }
    }, [held]);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    // the sound first, the power at its end
    const reset = () => {
        setBusy(true);
        soundedAt = Date.now();
        play("powerOn", true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => window.dispatchEvent(new CustomEvent(FUSE_EVENT, { detail: { demo } })), powerOnMs());
    };
    const press = useRef(reset);
    press.current = reset;
    // The press itself restores the power (a click, the press and the release on the same box, was often lost when the people walking past redrew it).
    // The people stand in front of the box and would take the press, so it is caught on its way down, before it reaches them, by its place on the
    // screen. Only a press inside this building counts: a window or a panel that covers the box keeps its own presses.
    useEffect(() => {
        if (!out) {
            return;
        }
        const onPress = (e: PointerEvent) => {
            const box = ref.current;
            const house = box && box.closest("[data-building]");
            if (!box || !house || !house.contains(e.target as Node)) {
                return;
            }
            const r = box.getBoundingClientRect();
            if (e.clientX < r.left - HIT || e.clientX > r.right + HIT || e.clientY < r.top - HIT || e.clientY > r.bottom + HIT) {
                return;
            }
            e.stopPropagation();
            press.current();
        };
        window.addEventListener("pointerdown", onPress, true);
        return () => window.removeEventListener("pointerdown", onPress, true);
    }, [out]);
    return (
        <Box
            ref={ref}
            type="button"
            disabled={!out}
            title={t(out ? "Fuse box: click to restore the power" : "Fuse box")}
            aria-label={t(out ? "Fuse box: click to restore the power" : "Fuse box")}
            style={{ left: STAIR_X + stairW() + 6 }}
            onClick={e => {
                e.stopPropagation();
                if ((e.nativeEvent as unknown as { detail: number }).detail === 0) {
                    reset(); // the keyboard (Enter, Space)
                }
            }}
        >
            {out ? <Ring /> : null}
            <FuseBoxArt />
            {out ? <Ask>{t("Click to restore power")}</Ask> : null}
        </Box>
    );
};
