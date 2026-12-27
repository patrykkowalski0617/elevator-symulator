import React, { useRef } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { BUILDING } from "../../layers";

// THE NEW FLOOR COMES DOWN FROM THE SKY. When the tower grows, the new floor is not simply there. First the building takes its new size, with
// the place of the new floor empty (the sky is seen through it: BuildingStyled, data-room), while the roof still lies on the old top floor. Then
// the roof rises gently to its new place (roofRise), and the place of the floor is open under it. Then the floor, complete as it will
// be, is lowered into that place on two crane cables from high above, slows down, sets down with a little bump and a puff of dust, and the
// cables are pulled back up. No flash: one clear movement.
// The slab is not a drawing of a floor: it is a still copy of the building itself (already in its new size, under the empty place), cut down to
// its top floor. So it has everything the floor will have (the number, the lamp, the windows, the stairs, the shafts with their doors).
// It is a CSS animation inside the building, so it waits while the game is frozen (the night screen) and plays when the play goes on.

/** how long the slab takes from the sky to the roof, and the whole show with the cables going back up (ms) */
export const DROP_MS = 1900;
export const DROP_ALL_MS = 2600;
/** the roof waits a moment on the old top floor, then rises to its new place (ms, the whole of it) */
export const ROOF_MS = 1100;
/** the slab comes once the roof is up (ms) */
const ROOM_MS = ROOF_MS + 200;
/** the roof starts one floor lower (--slot: BuildingStyled), on the old top floor, and rises softly to where it belongs */
export const roofRise = keyframes`
    0%, 25% { transform: translateY(var(--slot, 0px)); }
    100% { transform: translateY(0); }
`;
const landsAt = DROP_MS / DROP_ALL_MS;

const lower = keyframes`
    0% { transform: translateY(-110vh); }
    ${Math.round(landsAt * 100 * 0.78)}% { transform: translateY(-14px); }
    ${Math.round(landsAt * 100)}% { transform: translateY(0); }
    ${Math.round(landsAt * 100 + 4)}% { transform: translateY(3px) scaleY(0.97); }
    ${Math.round(landsAt * 100 + 9)}% { transform: translateY(0) scaleY(1); }
    100% { transform: translateY(0); }
`;
// the cables: taut while it comes down, then they are reeled back up into the sky
const reel = keyframes`
    0%, ${Math.round(landsAt * 100 + 6)}% { transform: scaleY(1); opacity: 1; }
    100% { transform: scaleY(0); opacity: 0.6; }
`;
const dust = keyframes`
    0%, ${Math.round(landsAt * 100 - 1)}% { transform: translate(-50%, 0) scale(0.2); opacity: 0; }
    ${Math.round(landsAt * 100 + 3)}% { transform: translate(-50%, -4px) scale(0.8); opacity: 0.75; }
    100% { transform: translate(-50%, -14px) scale(1.6); opacity: 0; }
`;

const Slab = styled.div`
    position: absolute;
    left: -4px;
    right: -4px;
    top: 0;
    z-index: ${BUILDING.newFloor};
    pointer-events: none;
    animation: ${lower} ${DROP_ALL_MS}ms cubic-bezier(0.25, 0.7, 0.35, 1) ${ROOM_MS}ms both;
    transform-origin: 50% 100%;
    /* the two cables of the crane, from the top corners up out of the sky */
    &::before,
    &::after {
        content: "";
        position: absolute;
        bottom: 100%;
        width: 2px;
        height: 110vh;
        background: linear-gradient(#3a3d44, #6b6f78);
        transform-origin: 50% 0;
        animation: ${reel} ${DROP_ALL_MS}ms ease-in ${ROOM_MS}ms both;
    }
    &::before {
        left: 18%;
    }
    &::after {
        right: 18%;
    }
    /* the pause of the building (BuildingStyled: html[data-frozen] & *) does not reach the cables, they are not elements: they wait with the slab */
    html[data-frozen] &::before,
    html[data-frozen] &::after {
        animation-play-state: paused;
    }
`;
// the window onto the copy of the building: only its top floor is seen
const Cut = styled.div`
    position: absolute;
    inset: 0;
    overflow: hidden;
`;

/** a still, silent copy of the building for the slab: no roof, no weather, no slab of its own, nobody in it */
const copyOf = (building: HTMLElement): HTMLElement => {
    const copy = building.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[data-keep], [data-person]").forEach(n => n.remove());
    ["data-building", "data-room"].forEach(a => copy.removeAttribute(a));
    copy.querySelectorAll("[data-pid], [data-say], [data-nod], [id]").forEach(n => ["data-pid", "data-say", "data-nod", "id"].forEach(a => n.removeAttribute(a)));
    const fixed: [string, string][] = [
        ["position", "absolute"],
        ["left", "0"],
        ["top", "-6px"], // the top border of the building stays above the cut
        ["width", building.offsetWidth + "px"],
        ["height", building.offsetHeight + "px"],
        ["min-width", "0"],
        ["max-width", "none"],
        ["min-height", "0"],
        ["margin", "0"],
        ["isolation", "isolate"]
    ];
    fixed.forEach(([k, v]) => copy.style.setProperty(k, v, "important"));
    return copy;
};

const Puff = styled.i`
    position: absolute;
    bottom: -6px;
    width: 46px;
    height: 18px;
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(210, 205, 195, 0.9), rgba(210, 205, 195, 0) 70%);
    animation: ${dust} ${DROP_ALL_MS}ms ease-out ${ROOM_MS}ms both;
    pointer-events: none;
`;

/**
 * The slab of the top floor coming down into its empty place at the top of a building that has already the size of `floors` floors.
 * `onLanded` is called when the whole show is over.
 */
export const FloorDrop: React.FC<{ floors: number; onLanded: () => void }> = ({ floors, onLanded }) => {
    const cut = useRef<HTMLDivElement>(null);
    // the copy is taken the moment the slab sets off (not earlier: the new floor has been measured and drawn by then)
    const fill = () => {
        const box = cut.current;
        const building = box && (box.closest("[data-building]") as HTMLElement | null);
        if (box && building && !box.firstChild) {
            box.appendChild(copyOf(building));
        }
    };
    return (
        <Slab
            aria-hidden
            style={{ height: `calc(100% / ${floors})` }}
            onAnimationStart={fill}
            onAnimationEnd={e => {
                if (e.target === e.currentTarget) {
                    onLanded();
                }
            }}
        >
            <Cut ref={cut} />
            <Puff style={{ left: "8%" }} />
            <Puff style={{ left: "50%" }} />
            <Puff style={{ left: "92%" }} />
        </Slab>
    );
};
