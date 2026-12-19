import styled, { keyframes } from "styled-components";
import { DESK_BW, DESK_TOP, DESK_X, INK } from "../../layout";

// A power cut: the building (and only the building) goes dark. The lights go out with the slam of the breaker, with a stutter, and stay out;
// when the power returns the tubes flicker and strike, and the breaker slams in (the beats follow the sound "powerOn": 1.0 s to 1.75 s the
// flicker, 2.1 s the slam).
const lightsOut = keyframes`
    0% { opacity: 0; }
    3% { opacity: 1; }
    9% { opacity: 0.25; }
    14% { opacity: 1; }
    22% { opacity: 0.55; }
    30%, 100% { opacity: 1; }
`;
const lightsBack = keyframes`
    0%, 40% { opacity: 1; }
    42% { opacity: 0.35; }
    46% { opacity: 1; }
    50% { opacity: 0.2; }
    53% { opacity: 0.85; }
    56% { opacity: 1; }
    67% { opacity: 1; }
    69% { opacity: 0.3; }
    72% { opacity: 1; }
    87% { opacity: 1; }
    88%, 100% { opacity: 0; }
`;
export const Blackout = styled.div`
    position: absolute;
    inset: 0;
    z-index: 40;
    pointer-events: none;
    background: rgba(3, 5, 14, 0.66);
    opacity: 0;
    /* by day the sun comes through the windows: only a light dimming (the lamps die on their own, see deadVars) */
    &[data-day] {
        background: rgba(3, 5, 14, 0.1);
    }
    &[data-state="out"] {
        animation: ${lightsOut} 1s linear both;
    }
    &[data-state="back"] {
        animation: ${lightsBack} 2.4s linear both;
    }
    @media (prefers-reduced-motion: reduce) {
        &[data-state="out"] {
            animation: none;
            opacity: 1;
        }
        &[data-state="back"] {
            animation: none;
            opacity: 0;
        }
    }
`;

// a floor is never taller than this (in a small building the floors would be stretched over the whole screen)
export const MAX_FLOOR_PX = 93;
/** the first, low building has lower floors (they were too tall: 5 floors of 93 px): the floors grow with the building up to the full height at 8 floors */
export const maxFloorPx = (floors: number): number => (floors >= 8 ? MAX_FLOOR_PX : [0, 60, 60, 60, 60, 66, 76, 86][Math.max(0, floors)] || 66);

export const BuildingStyled = styled.div<{ numberOfFloors: number; demo?: number }>`
    /* room above for the roof; a small building does not stretch to the top: it stands on the ground */
    --building-h: min(calc(95vh - ${DESK_TOP}px), ${props => props.numberOfFloors * maxFloorPx(props.numberOfFloors) + 12}px);
    height: var(--building-h);
    /* as wide as the space between the side panels allows */
    /* a little left of the middle: the shop panel stands beside it (see layout.ts); not too wide: people walk across the lobby to the coffee corner */
    width: ${DESK_BW};
    margin: calc(95vh - var(--building-h)) 0 5vh ${DESK_X};
    /* it slides only once the page has settled (ShopFlag sets data-ready): never on load */
    :root[data-ready] & {
        transition: margin-left 0.6s ease-in-out;
    }
    /* the game is frozen (paused, a menu): so are the little scenes and every walk in the building (see setSceneFrozen) */
    :root[data-frozen] &,
    :root[data-frozen] & * {
        animation-play-state: paused !important;
    }
    background: #222;
    color: ${INK};
    position: relative;
    isolation: isolate;
    display: flex;
    flex-flow: row wrap;
    border-style: solid;
    border-color: #222;
    border-width: 6px 4px;

    /* phone: fills the space between the two bars, no scrolling */
    @media (max-width: 820px) {
        width: auto;
        height: 400px;
        /* the biggest building reaches down to the bottom: the bar on top (98 + 4 of air) + the roof (36) + 8 of air */
        height: calc(100vh - 146px - env(safe-area-inset-bottom, 0px));
        /* a low building (the first levels) does not stretch over the screen: it stands on the ground and the sky stays above it */
        --phone-room: calc(100dvh - 146px - env(safe-area-inset-bottom, 0px));
        --phone-h: min(var(--phone-room), ${props => props.numberOfFloors * maxFloorPx(props.numberOfFloors) + 12}px);
        height: var(--phone-h);
        min-height: min(300px, var(--phone-h));
        min-width: 0;
        margin: calc(36px + var(--phone-room) - var(--phone-h)) 6px 0;
        max-width: none;
    }
    /* a small copy of the same building, for the catalog: a fixed height */
    ${props =>
        props.demo
            ? `
        /* (&& so that it also wins over the phone rules above) */
        && {
        --floor-font: ${Math.round((props.demo / props.numberOfFloors) * 0.78)}px;
        height: ${props.demo}px;
        width: 100%;
        min-width: 0;
        max-width: none;
        min-height: 0;
        margin: 0;
        border-width: 4px;
        flex-flow: row wrap;
        }
    `
            : ""}
`;
