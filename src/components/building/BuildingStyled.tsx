import styled from "styled-components";
import { DESK_BW, DESK_TOP, DESK_X, INK } from "../../layout";
import { BUILDING } from "../../layers";

// a floor is never taller than this (in a small building the floors would be stretched over the whole screen)
export const MAX_FLOOR_PX = 93;
/** the first, low building has lower floors (they were too tall: 5 floors of 93 px): the floors grow with the building up to the full height at 8 floors */
export const maxFloorPx = (floors: number): number => (floors >= 8 ? MAX_FLOOR_PX : [0, 60, 60, 60, 60, 66, 76, 86][Math.max(0, floors)] || 66);

export const BuildingStyled = styled.div<{ numberOfFloors: number; demo?: number }>`
    /* room above for the roof; a small building does not stretch to the top: it stands on the ground */
    --building-h: min(calc(var(--app-h) * 0.95 - ${DESK_TOP}px), ${props => props.numberOfFloors * maxFloorPx(props.numberOfFloors) + 12}px);
    height: var(--building-h);
    /* as wide as the space between the side panels allows */
    /* a little left of the middle: the shop panel stands beside it (see layout.ts); not too wide: people walk across the lobby to the coffee corner */
    width: ${DESK_BW};
    margin: calc(var(--app-h) * 0.95 - var(--building-h)) 0 calc(var(--app-h) * 0.05) ${DESK_X};
    /* it slides only once the page has settled (ShopFlag sets data-ready): never on load */
    html[data-ready] & {
        transition: margin-left 0.6s ease-in-out;
    }
    /* the game is frozen (paused, a menu, the catalog): so are the little scenes and every walk in the building (see setSceneFrozen). Only the
       building of the game: the small buildings of the catalog go on playing while it is open. (Not ":root[data-frozen] &": styled-components
       wrote that as ".x:root[...]", which never matched, so the gardener walked on during a pause while his watering waited for the end of it.) */
    ${props => (props.demo ? "" : "html[data-frozen] &, html[data-frozen] & * { animation-play-state: paused !important; }")}
    background: #222;
    color: ${INK};
    position: relative;
    isolation: isolate;
    /* The same dark wall once more, on a layer of its own that is wholly opaque: the browser then knows that nothing behind the building can be seen and
       does not draw the sky there (the clouds, the stars, the weather, the blurred hills). On a phone a tall building covers almost the whole screen, and
       the sky behind it was drawn on every frame for nothing: it was what cost the old phones most (the probe of ?perf&fps=auto: 8 fps, 28 without the
       sky). Not in the small buildings of the catalog. */
    ${props =>
        props.demo
            ? ""
            : `&::before {
        content: "";
        position: absolute;
        inset: -6px -4px;
        background: #222;
        z-index: ${BUILDING.backdrop};
        will-change: transform;
        pointer-events: none;
    }`}
    /* A new floor is on its way (FloorDrop): the building already has its new size, but the place of the top floor is empty, the sky is seen
       through it, until the slab comes down into it. --slot is the height of one floor (the height of the building less its borders, by the floors);
       everything of the building (inside the sky of BuildingSky, a box of display: contents) is cut away there, except what is marked data-keep (the roof, the lights of the roof, the slab, the snowdrift). */
    &[data-room] {
        background: transparent;
        border-color: transparent;
        --slot: calc((var(--building-h) - 12px) / ${props => props.numberOfFloors});
        @media (max-width: 820px) {
            --slot: calc((var(--phone-h) - 12px) / ${props => props.numberOfFloors});
        }
    }
    /* the dark wall behind it all: the place of the floor goes, and its top edge too: that rises with the roof (Building.tsx: RoofRise) */
    &[data-room]::before {
        clip-path: polygon(0 calc(6px + var(--slot)), 100% calc(6px + var(--slot)), 100% 100%, 0 100%);
    }
    &[data-room] > :not([data-keep]) > :not([data-keep]) {
        clip-path: polygon(-100vw var(--slot), calc(100% + 100vw) var(--slot), calc(100% + 100vw) calc(100% + 100vh), -100vw calc(100% + 100vh));
    }
    /* the lights down the walls start 6 px higher (Xmas.tsx: WallLayer) */
    &[data-room] > :not([data-keep]) > [data-probe="xmas"] {
        clip-path: polygon(-100vw calc(6px + var(--slot)), calc(100% + 100vw) calc(6px + var(--slot)), calc(100% + 100vw) calc(100% + 100vh), -100vw calc(100% + 100vh));
    }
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
        height: calc(var(--app-h) - 146px - env(safe-area-inset-bottom, 0px));
        /* a low building (the first levels) does not stretch over the screen: it stands on the ground and the sky stays above it */
        --phone-room: calc(var(--app-h) - 146px - env(safe-area-inset-bottom, 0px));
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
