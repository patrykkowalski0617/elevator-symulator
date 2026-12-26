import React from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { BUILDING } from "../../layers";
import { floorColor, floorEdgeColor } from "../../style_mixin";

// THE NEW FLOOR COMES DOWN FROM THE SKY. When the tower grows, the new floor is not simply there: a whole slab of a floor (the walls of the
// flats, the dark shafts between them) is lowered on two crane cables from high above, slows down, sets down on the top of the building with a
// little bump and a puff of dust, and the cables are pulled back up. Meanwhile the roof is lifted out of its way. Only when the slab has landed
// does the building really have one floor more (Building.tsx). No flash: one clear movement.
// It is a CSS animation inside the building, so it waits while the game is frozen (the night screen) and plays when the play goes on.

/** how long the slab takes from the sky to the roof, and the whole show with the cables going back up (ms) */
export const DROP_MS = 1900;
export const DROP_ALL_MS = 2600;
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
/** the roof is lifted by one floor while the slab comes down, so that the slab sets down where the roof was */
export const liftRoof = keyframes`
    0% { transform: translateY(0); }
    ${Math.round(landsAt * 100 * 0.7)}% { transform: translateY(calc(-1 * var(--drop-h))); }
    100% { transform: translateY(calc(-1 * var(--drop-h))); }
`;

const Slab = styled.div`
    position: absolute;
    left: -4px;
    right: -4px;
    bottom: 100%;
    box-sizing: border-box;
    border: solid #222;
    border-width: 6px 4px 0;
    z-index: ${BUILDING.newFloor};
    pointer-events: none;
    animation: ${lower} ${DROP_ALL_MS}ms cubic-bezier(0.25, 0.7, 0.35, 1) forwards;
    transform-origin: 50% 100%;
    display: flex;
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
        animation: ${reel} ${DROP_ALL_MS}ms ease-in forwards;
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
const Flat = styled.div`
    flex: 1;
    position: relative;
`;
/* the windows of the flats, as on the floors of the game: a light frame, the panes and the bars */
const Win = styled.i`
    position: absolute;
    top: 26%;
    width: 9%;
    max-width: 26px;
    height: 34%;
    transform: translateX(-50%);
    box-sizing: border-box;
    border: 2px solid #d5dae0;
    background: linear-gradient(90deg, transparent 46%, #d5dae0 46% 54%, transparent 54%), linear-gradient(0deg, transparent 46%, #d5dae0 46% 54%, transparent 54%), #6f8094;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.25);
`;
const Shafts = styled.div`
    background: #26282e;
    box-shadow: inset 2px 0 0 #1a1b1f, inset -2px 0 0 #1a1b1f;
`;
const Puff = styled.i`
    position: absolute;
    bottom: -6px;
    width: 46px;
    height: 18px;
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(210, 205, 195, 0.9), rgba(210, 205, 195, 0) 70%);
    animation: ${dust} ${DROP_ALL_MS}ms ease-out forwards;
    pointer-events: none;
`;

/**
 * The slab of floor `floors - 1` coming down onto a building of `floors - 1` floors (it sits right on top of it, as tall as one of them).
 * `shaftsW`: the width of the shafts in the middle (CSS). `onLanded` is called when the whole show is over.
 */
export const FloorDrop: React.FC<{ floors: number; shaftsW: string; onLanded: () => void }> = ({ floors, shaftsW, onLanded }) => {
    const top = floors - 1;
    const wall = floorColor({ numberOfFloors: floors, floorNumber: top });
    const edge = floorEdgeColor({ numberOfFloors: floors, floorNumber: top });
    const face = {
        background: `linear-gradient(0deg, rgba(0, 0, 0, 0.16), transparent min(14%, 9px)), radial-gradient(ellipse 75% 120% at 50% 50%, transparent 45%, ${edge} 100%), ${wall}`
    };
    return (
        <Slab
            aria-hidden
            style={{ height: `calc((100% - 0px) / ${floors - 1} + 6px)` }}
            onAnimationEnd={e => {
                if (e.target === e.currentTarget) {
                    onLanded();
                }
            }}
        >
            <Flat style={face}>
                <Win style={{ left: "30%" }} />
                <Win style={{ left: "72%" }} />
            </Flat>
            <Shafts style={{ width: shaftsW }} />
            <Flat style={face}>
                <Win style={{ left: "28%" }} />
                <Win style={{ left: "70%" }} />
            </Flat>
            <Puff style={{ left: "8%" }} />
            <Puff style={{ left: "50%" }} />
            <Puff style={{ left: "92%" }} />
        </Slab>
    );
};
