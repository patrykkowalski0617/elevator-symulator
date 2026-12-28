import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { MAX_FLOOR_PX } from "../building/BuildingStyled";
import { stairW } from "../stickman/StickManStyled";
import { WALL_NUMBER_EDGE } from "../../palette";
import { BUILDING, SASH } from "../../layers";
import { ART, svgUrl } from "../../style_mixin/art";

export const FloorStyled = styled.div<{
    numberOfFloors: number;
    floorColor: string;
    // game mode: a right click sends a car here, so say so
    sendable?: boolean;
}>`
    ${props =>
        props.sendable
            ? `
        cursor: context-menu;
    `
            : ""}
    height: ${props => 100 / props.numberOfFloors}%;
    border-style: solid;
    border-color: #222;
    border-width: 2px 0;
    background-color: ${props => props.floorColor};
    position: relative;
`;

// (the waiting call lamp pulses its opacity, which the compositor does: animating a box-shadow repaints the page on every frame while any call waits)
const waitingForCarAnimationFrames = keyframes`
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 0.95;
  }
`;

const waitingForCarAnimation = css`
    animation: ${waitingForCarAnimationFrames} 2s ease-in-out infinite;
`;

export const Light = styled.div<{
    waitingForCar: { up: boolean; down: boolean };
    noCar: boolean;
}>`
    ${props => (props.noCar ? waitingForCarAnimation : "")}
    opacity: 0.6;
    flex-direction: column-reverse;
    &::before,
    &::after {
        content: "";
        display: block;
        border: 5px solid;
    }
    &::before {
        border-color: #eee transparent transparent transparent;
        opacity: ${props => (props.waitingForCar.down ? "1" : "0.2")};
    }
    &::after {
        border-color: transparent transparent #eee transparent;

        margin-bottom: 2px;
        opacity: ${props => (props.waitingForCar.up ? "1" : "0.2")};
    }
`;


// the "up / down" call buttons, on the wall next to the elevator doors
export const CallPanel = styled.div`
    position: absolute;
    right: 3px;
    top: 14%;
    width: 11px;
    padding: 3px 0;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.45);
    border: 1px solid rgba(0, 0, 0, 0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
`;

export const CallArrow = styled.div<{ lit: boolean; dir: "up" | "down" }>`
    width: 0;
    height: 0;
    border-left: 4px solid transparent;
    border-right: 4px solid transparent;
    ${props =>
        props.dir === "up"
            ? `border-bottom: 6px solid ${props.lit ? "#ffb347" : "#777"};`
            : `border-top: 6px solid ${props.lit ? "#ffb347" : "#777"};`}
    filter: ${props => (props.lit ? "drop-shadow(0 0 3px #ffb347)" : "none")};
    transition: 0.2s;
`;

// how big the floor number is: its font is this share of the height of a floor (the digits fill about 0.72 of the font),
// with its own smallest and biggest size in pixels
export const FLOOR_NUMBER = { share: 0.2, min: 11, max: 20 };

// small floor number stenciled in the top corner of the wall: paint in the hue of its wall with a pressed-in lip, so it is part of the wall
export const FloorNumber = styled.div<{
    color: string;
    numberOfFloors: number;
}>`
    position: absolute;
    top: 5px;
    right: 3%;
    display: flex;
    align-items: flex-start;
    color: ${props => props.color};
    /* the digits are about 0.72 em tall: FLOOR_NUMBER.share of the font is the share of the floor they fill (about 58%),
       never smaller than min and never bigger than max */
    font-size: var(--floor-font, clamp(${FLOOR_NUMBER.min}px, calc(min(${props => 90 / props.numberOfFloors}vh, ${MAX_FLOOR_PX}px) * ${FLOOR_NUMBER.share}), ${FLOOR_NUMBER.max}px));
    /* phone: the building fills the screen between the two bars */
    @media (max-width: 820px) {
        font-size: var(--floor-font, clamp(${FLOOR_NUMBER.min}px, calc((100vh - 168px) / ${props => props.numberOfFloors} * ${FLOOR_NUMBER.share}), ${FLOOR_NUMBER.max}px));
        font-size: var(--floor-font, clamp(${FLOOR_NUMBER.min}px, calc((100dvh - 168px) / ${props => props.numberOfFloors} * ${FLOOR_NUMBER.share}), ${FLOOR_NUMBER.max}px));
    }
    line-height: 1;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-shadow: 0 1px 0 ${WALL_NUMBER_EDGE.light}, 0 -1px 0 ${WALL_NUMBER_EDGE.dark};
    font-family: "Arial Black", Arial, sans-serif;
    pointer-events: none;
    user-select: none;
    z-index: ${BUILDING.wall};
`;


// one flight of the stairs, filling the height of its floor; odd floors lean
// the other way so the flights zig-zag up the wall
export const Flight = styled.svg<{ flip: boolean }>`
    position: absolute;
    left: 2px;
    width: ${() => stairW() + 8}px;
    top: 0;
    bottom: 0;
    height: 100%;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    ${props => (props.flip ? "transform: scaleX(-1);" : "")}
`;


// hall indicator next to the call panel. Level 1: lantern arrows over the
// door; level 2: plus the floor the nearest car is at; level 3: plus the
// time until the coming car arrives.
/** the width of the hall indicator for each level: it grows sideways, one cell per level (Floor moves the window and the plaque aside) */
export const HALL_DISPLAY_W = [0, 19, 36, 53];
export const HallDisplay = styled.div`
    position: absolute;
    right: 4px;
    top: 14%;
    /* one row, as small as it can be read; a fixed size per level: the digits change all the time but the box never does */
    display: flex;
    align-items: center;
    justify-content: flex-end;
    box-sizing: border-box;
    height: 9px;
    padding: 0 2px;
    border-radius: 2px;
    /* quiet colors: a dark gray plate, soft warm digits, no glow */
    background: #23262c;
    border: 1px solid rgba(0, 0, 0, 0.45);
    color: #d9bf8f;
    font: 700 7px/8px "Courier New", monospace;
    text-align: center;
    white-space: nowrap;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    user-select: none;
    b {
        display: block;
        flex: none;
        width: 13px;
        margin-right: 2px;
        padding-right: 1px;
        border-right: 1px solid rgba(217, 191, 143, 0.2);
        font-weight: 700;
        overflow: hidden;
    }
    u {
        display: flex;
        flex: none;
        justify-content: center;
        gap: 1px;
        text-decoration: none;
    }
    s {
        display: block;
        width: 0;
        height: 0;
        text-decoration: none;
        border-left: 3px solid transparent;
        border-right: 3px solid transparent;
        border-bottom: 4px solid #3e424a;
        &.dn {
            border-bottom: 0;
            border-top: 4px solid #3e424a;
        }
        &.on {
            border-bottom-color: #e6c27a;
        }
        &.dn.on {
            border-top-color: #e6c27a;
        }
    }
`;

// "please hold the door" plaque on the wall
export const HoldSign = styled.div`
    position: absolute;
    right: 30px;
    top: 14%;
    width: 14px;
    height: 11px;
    border-radius: 2px;
    background: #f2efe4;
    border: 1px solid rgba(0, 0, 0, 0.5);
    font-size: 8px;
    line-height: 11px;
    text-align: center;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    user-select: none;
`;

const steam = keyframes`
    0% { transform: translate(0, 2px); opacity: 0; }
    30% { opacity: 0.7; }
    100% { transform: translate(2px, -8px) scale(1.8); opacity: 0; }
`;

// lobby seating and a coffee corner, in the right lobby: a small coffee
// machine and a bench, drawn with CSS so they stay small on any floor
export const Decor = styled.div`
    position: absolute;
    right: 6px;
    bottom: 2px;
    display: flex;
    flex-direction: row-reverse;
    align-items: flex-end;
    gap: 4px;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    user-select: none;
    /* the coffee machine stands on a little table */
    span {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    u {
        position: relative;
        display: block;
        width: 19px;
        height: 8px;
        box-sizing: border-box;
        border-top: 2px solid #8b6a44;
        text-decoration: none;
        &::before,
        &::after {
            content: "";
            position: absolute;
            top: 0;
            width: 2px;
            height: 8px;
            background: #6b4f33;
        }
        &::before {
            left: 1px;
        }
        &::after {
            right: 1px;
        }
    }
    /* the espresso machine: a chrome top with a lit gauge, the group head with the portafilter, a cup on the drip tray, a wisp of steam */
    b {
        position: relative;
        display: block;
        width: 15px;
        height: 12px;
        box-sizing: border-box;
        border-radius: 2px 2px 1px 1px;
        background: linear-gradient(#d4d9e0 0 28%, #4a2a22 28% 100%);
        border: 1px solid rgba(0, 0, 0, 0.65);
        &::before {
            content: "";
            position: absolute;
            left: 2px;
            top: 1px;
            width: 3px;
            height: 3px;
            border-radius: 50%;
            background: #ffb347;
            box-shadow: 0 0 3px #ff8a00, 6px 0 0 -1px #9aa1ab, 8px 0 0 -1px #9aa1ab;
        }
        &::after {
            content: "";
            position: absolute;
            left: 3px;
            bottom: 0;
            width: 5px;
            height: 4px;
            border-radius: 0 0 2px 2px;
            background: linear-gradient(#6a3d1c 0 35%, #f6f3ea 35%);
            box-shadow: 6px 0 0 -1px #2b2b2b;
        }
        em {
            position: absolute;
            left: 6px;
            top: -3px;
            width: 3px;
            height: 3px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.6);
            animation: ${steam} 2.4s ease-out infinite;
        }
    }
    /* a little bench */
    i {
        display: block;
        width: 16px;
        height: 5px;
        border-radius: 2px 2px 0 0;
        background: #7a5a3a;
        box-shadow: 0 3px 0 -1px #4a3520;
    }
`;

const drift = keyframes`
    0% { transform: translateY(3px); opacity: 0; }
    25% { opacity: 0.9; }
    100% { transform: translateY(-9px); opacity: 0; }
`;

// elevator music: a speaker on the lobby ceiling, notes drift out of it
export const Speaker = styled.div`
    position: absolute;
    left: 7%;
    top: 3px;
    width: 12px;
    height: 6px;
    border-radius: 0 0 4px 4px;
    background: radial-gradient(circle, #9aa1ab 0 0.45px, transparent 0.6px) 0 0 / 2px 2px, #3b3f46; /* with the holes of the grille */
    border: 1px solid rgba(0, 0, 0, 0.6);
    z-index: ${BUILDING.wall};
    pointer-events: none;
    user-select: none;
    span {
        position: absolute;
        top: 4px;
        left: 14px;
        font-size: 9px;
        line-height: 1;
        color: #ffd27a;
        animation: ${drift} 2.6s ease-out infinite;
    }
    span + span {
        left: 22px;
        animation-delay: 1.1s;
    }
`;

// ---- fire alarm: the lamps of the halls flash red (AlarmFlash over the HallLamp) and a red glow on the floor
// only the opacity is animated (no shadow, filter or background: the old phones, see style_mixin/keyframes)
const strobe = keyframes`
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.3; }
`;

const redPulse = keyframes`
    from { opacity: 0.25; }
    to { opacity: 1; }
`;

export const AlarmGlow = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(
        ellipse at 50% 15%,
        rgba(255, 30, 20, 0.3),
        rgba(255, 30, 20, 0.08) 70%
    );
    animation: ${redPulse} 0.5s ease-in-out infinite alternate;
    pointer-events: none;
    /* a red tint over the whole floor, people included */
    z-index: ${BUILDING.alarm};
`;

// the star over a floor to which you have sent a car
const starPulse = keyframes`
    from { opacity: 0.5; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1.15); }
`;
const starRing = keyframes`
    0% { transform: scale(0.4); opacity: 0.9; }
    100% { transform: scale(2.4); opacity: 0; }
`;
// the moment it appears: it lands big and hot, with a flash of vivid yellow light (then it only pulses)
const starPop = keyframes`
    0% { transform: scale(2.8) rotate(-40deg); opacity: 0; color: #ffffff; text-shadow: 0 0 6px #fff200, 0 0 18px #ffd000, 0 0 30px #ff8a00; }
    35% { transform: scale(0.85) rotate(8deg); opacity: 1; color: #fff200; text-shadow: 0 0 6px #fff200, 0 0 16px #ffd000, 0 0 26px #ff8a00; }
    65% { transform: scale(1.25) rotate(0deg); }
    100% { transform: scale(1); }
`;
const starFlash = keyframes`
    0% { transform: scale(0.2); opacity: 1; }
    100% { transform: scale(3.2); opacity: 0; }
`;
export const PriorityMark = styled.div`
    position: absolute;
    /* over the top right corner of the hall indicator */
    right: 2px;
    top: -1px;
    width: 20px;
    height: 20px;
    text-align: center;
    font-size: 19px;
    line-height: 20px;
    color: #fff1b8;
    text-shadow: 0 0 3px #ff9a2e, 0 0 9px #ff9a2e, 0 1px 0 #7a3d00;
    animation: ${starPop} 0.55s ease-out both, ${starPulse} 0.6s ease-in-out 0.55s infinite alternate;
    pointer-events: none;
    z-index: ${BUILDING.star};
    &::before {
        content: "";
        position: absolute;
        left: -6px;
        top: -6px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0%, rgba(255, 242, 0, 0.85) 30%, rgba(255, 170, 0, 0.35) 55%, rgba(255, 170, 0, 0) 72%);
        animation: ${starFlash} 0.6s ease-out both;
        pointer-events: none;
    }
    &::after {
        content: "";
        position: absolute;
        inset: 1px;
        border-radius: 50%;
        border: 2px solid rgba(255, 210, 122, 0.95);
        animation: ${starRing} 1.1s ease-out infinite;
    }
`;

// a staff member is an ordinary little person (the same body and head as the guests) with something added:
// the concierge a white shirt and a red tie on a dark suit, the engineer reflective stripes (and the hard hat)
export const Dude = styled.div<{ kind: "suit" | "engineer" }>`
    position: relative;
    display: inline-block;
    width: 10px;
    height: 35px;
    pointer-events: none;
    /* the people who play a role (the cleaner, the caretaker, the gardener, the concierge, the engineer...) are 10% bigger than the guests */
    transform: scale(1.1);
    transform-origin: 50% 100%;
    s {
        position: absolute;
        text-decoration: none;
        ${props =>
            props.kind === "suit"
                ? "left: 3px; top: 15px; width: 4px; height: 11px; background: #f4f4f4; &::after { content: ''; position: absolute; left: 1px; top: 0; width: 2px; height: 8px; background: #c0392b; }"
                : "left: 0; top: 20px; width: 100%; height: 3px; background: #ffe9a8; box-shadow: 0 6px 0 #ffe9a8;"}
    }
`;

const conciergeWave = keyframes`
    from { transform: rotate(-28deg); }
    to { transform: rotate(32deg); }
`;
const conciergePop = keyframes`
    0% { transform: scale(0.3); opacity: 0; }
    25% { transform: scale(1.15); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
`;
const conciergeHop = keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
`;

// the concierge on the stairs: a small figure that follows the flight, waving at the guests of the floor
export const ConciergeWalk = styled.div`
    position: absolute;
    left: 2px;
    width: 48px;
    top: 0;
    bottom: 0;
    z-index: ${BUILDING.staff};
    pointer-events: none;
    i {
        position: absolute;
        width: 0;
        height: 0;
        font-style: normal;
        transition: left 0.26s linear, bottom 0.26s linear;
        span {
            position: absolute;
            left: -9px;
            bottom: 0;
            font-size: 17px;
            line-height: 1;
            filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.7));
        }
        /* the wave: a bigger hand that swings from the wrist, and a hop of the whole man */
        b {
            position: absolute;
            left: 4px;
            bottom: 29px;
            font-size: 17px;
            line-height: 1;
            transform-origin: 70% 90%;
            animation: ${conciergeWave} 0.3s ease-in-out infinite alternate;
        }
        /* "Hello!" in a little bubble above his head */
        u {
            position: absolute;
            left: -14px;
            bottom: 44px;
            padding: 1px 4px;
            border-radius: 6px;
            background: #fff;
            color: #222;
            font: 700 9px/1.2 Arial, sans-serif;
            text-decoration: none;
            white-space: nowrap;
            box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
            animation: ${conciergePop} 0.9s ease-out;
        }
        &[data-waving="true"] > div {
            animation: ${conciergeHop} 0.3s ease-in-out 3;
        }
    }
`;

// the lobby's utility corner: service closet, VIP key plate, group control
export const Utility = styled.div`
    /* the engineer on duty and the dispatcher console */
    em,
    kbd {
        position: relative;
        display: block;
        font-style: normal;
        font-size: 15px;
        line-height: 1;
        span {
            filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.6));
        }
    }
    kbd {
        padding: 1px 2px;
        border-radius: 3px;
        background: #1b1c20;
        border: 1px solid #000;
        &.on {
            border-color: #7dff9a;
            box-shadow: 0 0 6px #7dff9a;
        }
    }
    position: absolute;
    left: 6%;
    bottom: 2px;
    display: flex;
    align-items: flex-end;
    gap: 7px;
    z-index: ${BUILDING.wall};
    pointer-events: none;
    /* the service closet door with a wrench sign */
    b {
        position: relative;
        display: block;
        width: 13px;
        height: 24px;
        background: #6d6f75;
        border: 1px solid #2c2d31;
        u {
            position: absolute;
            left: 3px;
            top: 4px;
            width: 5px;
            height: 5px;
            background: #f2efe4;
            border-radius: 50% 50% 1px 1px;
        }
        /* the door handle and the vent at the bottom */
        &::after {
            content: "";
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(#e3e6ea, #e3e6ea) 10px 12px / 1.4px 3.5px no-repeat, repeating-linear-gradient(#3f4147 0 0.6px, transparent 0.6px 1.6px) 3px 18px / 6px 4px no-repeat;
        }
        &.gold {
            border-color: #ffd27a;
        }
    }
    /* the VIP key plate: a gold key */
    i {
        position: relative;
        display: block;
        width: 11px;
        height: 14px;
        background: ${svgUrl(0, 0, 11, 14, ART.vipKey)} 0 0 / 100% 100% no-repeat, #35363c;
        border: 1px solid #1c1d20;
        border-radius: 2px;
    }
    /* group control: one lamp per car */
    s {
        position: relative;
        display: flex;
        gap: 2px;
        padding: 2px;
        height: 7px;
        text-decoration: none;
        background: #1b1c20;
        border: 1px solid #000;
        border-radius: 2px;
        span {
            display: block;
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: #ff9a2e;
            &.p {
                background: #4ad66d;
            }
            &.x {
                background: #e5533d;
            }
        }
    }
`;

// ---- day and night --------------------------------------------------------
// The building root sets the variables (--night, --sunx ...), see BuildingSky.
// Without them (sandbox, catalog) the floors stay as they are.

// the lamp of this hall has died: the warm glow of the ceiling goes out, the cold light of the windows stays (same beats as deadLamp).
// It stays so until the man in the bowler hat has put the new bulb in (data-relit), however long that takes him.
const warmOut = keyframes`
    0%, 15% { opacity: 1; }
    25% { opacity: 0.55; }
    30% { opacity: 1.0; }
    37.5% { opacity: 0.5; }
    45% { opacity: 1; }
    52.5% { opacity: 0.5; }
    62.5% { opacity: 1; }
    70%, 100% { opacity: 0.3; }
`;
const warmBack = keyframes`
    from { opacity: 0.3; }
    to { opacity: 1; }
`;
const moonIn = keyframes`
    0%, 60% { opacity: 0; }
    80%, 100% { opacity: 1; }
`;
const moonOut = keyframes`
    from { opacity: 1; }
    to { opacity: 0; }
`;
// the light spills towards the shaft but the walls of the elevator doors are painted over it: so it fades out before the lobby ends,
// never a hard edge at the doors
// the stops of a cosine ease from 1 to 0, so the light dies away smoothly (a straight ramp shows a seam where it starts)
const FADE_STOPS = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return `rgba(0, 0, 0, ${(0.5 * (1 + Math.cos(Math.PI * t))).toFixed(3)}) ${(10 + t * 40).toFixed(1)}%`;
}).join(", ");
const fadeToShaft = (side?: "left" | "right") => {
    if (!side) {
        return "";
    }
    const g = `linear-gradient(${side === "left" ? 90 : 270}deg, #000 0, ${FADE_STOPS}, transparent 50%)`;
    return `-webkit-mask-image: ${g}; mask-image: ${g};`;
};

// a dark tint at night with the warm glow of the ceiling lamps on top
export const NightShade = styled.div<{ side?: "left" | "right" }>`
    &[data-dead] {
        animation: ${warmOut} 3.6s linear both;
    }
    &[data-dead][data-relit] {
        animation: ${warmBack} 1.2s linear both;
    }
    /* the fire alarm: the lamps give no light, only the red flashing is left (by day the light of the windows stays) */
    &[data-alarm] {
        opacity: 0;
    }
    position: absolute;
    top: 0;
    bottom: 0;
    /* the light spills into the shaft: the layer is twice as wide as the lobby, towards the shaft */
    left: ${props => (props.side === "right" ? "-100%" : "0")};
    right: ${props => (props.side === "left" ? "-100%" : "0")};
    pointer-events: none;
    ${props => fadeToShaft(props.side)}
    /* soft and wide: a gentle warm light from the lamp above (the flat dimming of the night is in the backdrop) */
    background: radial-gradient(
        ellipse 47.5% 120% at ${props => (props.side === "right" ? "75%" : props.side === "left" ? "25%" : "50%")} 0%,
        rgba(var(--lamp-rgb, 255, 190, 105), calc(var(--night, 0) * 0.17 * var(--lamp-k, 1))),
        rgba(255, 190, 105, 0) 100%
    );
`;

// By day the lamps are off and the light comes in through the windows: a cool, bluish wash around each of them, falling softly
// to the floor (the lamps at night are warm, this is cold: the two never mix, see --day and --night in BuildingSky)
export const DayLight = styled.div<{ windows: number[]; dead?: boolean; side?: "left" | "right" }>`
    ${props =>
        props.dead
            ? css`
                  animation: ${moonIn} 3.6s linear both;
                  &[data-relit] {
                      animation: ${moonOut} 1.2s linear both;
                  }
              `
            : ""}
    position: absolute;
    top: 0;
    bottom: 0;
    /* the light of the windows spills into the shaft: the layer is twice as wide as the lobby, towards the shaft */
    left: ${props => (props.side === "right" ? "-100%" : "0")};
    right: ${props => (props.side === "left" ? "-100%" : "0")};
    pointer-events: none;
    ${props => fadeToShaft(props.side)}
    background: ${props =>
        props.windows
            .map(
                at =>
                    `radial-gradient(ellipse ${props.side ? 35 : 70}% 170% at ${props.side === "left" ? at / 2 : props.side === "right" ? 50 + at / 2 : at}% 55%, rgba(${props.dead ? "150, 195, 255" : "255, 232, 180"}, calc(var(${props.dead ? "--night" : "--day"}, 0) * ${props.dead ? 0.07 : 0.1})), rgba(${props.dead ? "150, 195, 255" : "255, 232, 180"}, calc(var(${props.dead ? "--night" : "--day"}, 0) * 0.03)) 60%, rgba(${props.dead ? "150, 195, 255" : "255, 232, 180"}, 0) 100%)`
            )
            .join(", ")};
`;

// All windows show exactly the same: a plain gradient, blue-gray by day and
// gray at night (see BuildingSky). Nothing fancy: it has to be cheap.
export const SkyWindow = styled.div<{ at: number }>`
    display: var(--sky-on, none);
    position: absolute;
    /* its own stacking context: the sashes (z-index 1 and 2) must never climb over the people standing in front of the window */
    z-index: ${BUILDING.wall};
    /* the lower edge at half the height of a person (17 px) */
    bottom: 17px;
    height: 30px;
    /* at: the middle of the window, in percent of the lobby */
    left: ${props => props.at}%;
    margin-left: -13px;
    width: 26px;
    box-sizing: border-box;
    /* the frame is chosen against the sky behind the window: by day a dark frame (the sky is light), at night a lighter one (the sky is dark), never a blue
       one and never white, so it stays between "disappears into the sky" and "shouts". --wf is the day color and --wfn the night one (see windowVars);
       --day is 1 by day and 0 at night (BuildingSky). Browsers without color-mix keep the plain day color. */
    --fr: var(--wf, #1f1f25);
    --fr: color-mix(in srgb, var(--wf, #1f1f25) calc(var(--day, 1) * 100%), var(--wfn, #8f929c) calc((1 - var(--day, 1)) * 100%));
    --fb: var(--fr);
    --fb: color-mix(in srgb, var(--fr) 70%, transparent);
    border: 2px solid var(--fr);
    background: linear-gradient(var(--sky-top, #688498), var(--sky-bot, #98acb6));
    overflow: hidden;
    pointer-events: none;
    box-shadow: inset 0 0 3px rgba(0, 0, 0, 0.45), 0 3px 0 -1px var(--sill, transparent);
    /* An English sash window: two sashes in one frame, the upper one fixed, the lower one slides up. Each sash has its own glass
       (a little gray: it dulls the sky) and its own glazing bar. Where the lower sash has slid away there is no glass at all:
       there the sky is seen as it is. */
    &::before,
    &::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        box-sizing: border-box;
        background: linear-gradient(var(--wg, rgba(118, 128, 138, 0.3)), var(--wg, rgba(118, 128, 138, 0.3)));
    }
    /* the lower sash */
    &::before {
        bottom: 0;
        height: 52%;
        transition: transform 1.6s ease-in-out;
        z-index: ${SASH.lower}; /* it slides up behind the upper sash */
        /* its bottom rail: when the window is open it is seen well below the upper sash, with the clear sky under it */
        border-bottom: 3px solid var(--fr);
    }
    &[data-open]::before {
        transform: translateY(-9px);
    }
    /* the upper sash */
    /* only the upper sash has glazing bars (3 by 2 panes); the lower one is a single pane, so the opened part has none */
    &::after {
        top: 0;
        height: 48%;
        z-index: ${SASH.upper};
        /* the bottom rail of the upper sash: the lower sash never covers it */
        border-bottom: 2px solid var(--fr);
        background: linear-gradient(var(--fb), var(--fb)) var(--b1x, 33%) 0 / var(--b1w, 1px) 100% no-repeat,
            linear-gradient(var(--fb), var(--fb)) var(--b2x, 67%) 0 / var(--b2w, 1px) 100% no-repeat,
            linear-gradient(var(--fb), var(--fb)) var(--b3x, 50%) 0 / var(--b3w, 0px) 100% no-repeat,
            linear-gradient(var(--fb), var(--fb)) 0 50% / 100% var(--bhw, 1px) no-repeat,
            linear-gradient(var(--wg, rgba(118, 128, 138, 0.3)), var(--wg, rgba(118, 128, 138, 0.3)));
    }
`;

// the lamp of a hall: the same dome as the fire alarm lamp, but it only
// switches on or off (on while it is dark outside, see BuildingSky)
const deadLamp = keyframes`
    /* a dying lamp sputters: it stutters, flares up brighter than ever, stutters again, one last white flash (the glass bursts) and it is dead */
    0% { background: var(--lamp-bg, #3d3d46); box-shadow: var(--lamp-glow, none); }
    10% { background: #9c8350; box-shadow: 0 0 3px rgba(255, 205, 110, 0.5); }
    17.5% { background: var(--lamp-bg, #3d3d46); box-shadow: var(--lamp-glow, none); }
    25% { background: #202027; box-shadow: none; }
    30% { background: #fff3c4; box-shadow: 0 0 14px 5px #ffe49a; }
    37.5% { background: #2a2a31; box-shadow: none; }
    45% { background: #fff7d8; box-shadow: 0 0 18px 7px #ffe9a8; }
    52.5% { background: #202027; box-shadow: none; }
    57.5% { background: #ffe9a0; box-shadow: 0 0 10px 3px #ffd87a; }
    62.5% { background: #ffffff; box-shadow: 0 0 34px 16px #fffbe0; }
    70%, 100% { background: #202027; box-shadow: none; }
`;
// the new bulb: a flash, and the light it always had
const newLamp = keyframes`
    0% { background: #202027; box-shadow: none; }
    40% { background: #fff6cf; box-shadow: 0 0 10px #ffe9a0; }
    100% { background: var(--lamp-bg, #3d3d46); box-shadow: var(--lamp-glow, none); }
`;
// the crack: the glass bursts in the last flash and the lamp stays cracked (a bright jagged line over the dark dome) until the new bulb
const crackShow = keyframes`
    0%, 61.7% { opacity: 0; }
    66.7%, 100% { opacity: 1; }
`;
// the shards fall from the lamp as it bursts, the little shine of the glass is gone while it is broken
const shardFall = keyframes`
    0%, 61.7% { opacity: 0; transform: translate(0, 0); }
    65% { opacity: 1; transform: translate(0, 0); }
    91.7% { opacity: 1; transform: translate(0, 16px); }
    100% { opacity: 0; transform: translate(0, 18px); }
`;
export const HallLamp = styled.div<{ at: number }>`
    /* the fire alarm: the bulb itself is out, the red flash (AlarmFlash) lies over it */
    &[data-alarm] {
        background: #2a2a31;
        box-shadow: none;
    }
    &[data-dead] {
        animation: ${deadLamp} 3.6s linear both;
        &::after {
            animation: ${crackShow} 3.6s linear both;
        }
        &::before {
            animation: ${shardFall} 3.6s linear both;
        }
    }
    &[data-dead][data-relit] {
        animation: ${newLamp} 1.2s linear both;
        &::after,
        &::before {
            animation: none;
        }
    }
    display: var(--sky-on, none);
    position: absolute;
    top: 0;
    left: ${props => props.at}%;
    margin-left: -5px;
    width: 10px;
    height: 7px;
    box-sizing: border-box;
    /* a dome hanging under the ceiling, on a small gray mount */
    border-top: 2px solid #555;
    border-radius: 0 0 6px 6px;
    background: var(--lamp-bg, #3d3d46);
    box-shadow: var(--lamp-glow, none);
    /* every floor has its own bulb: weaker or stronger, and a shade of its own (see bulbOf) */
    filter: hue-rotate(var(--lamp-hue, 0deg)) brightness(var(--lamp-k, 1));
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: 2px;
        bottom: 1px;
        width: 3px;
        height: 2px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.45);
    }
    /* the crack over the dome (seen only while the lamp is dead): a jagged line with two branches, bright against the dark glass */
    &::after {
        content: "";
        position: absolute;
        left: -2px;
        top: -2px;
        width: 14px;
        height: 11px;
        opacity: 0;
        background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 11'><path d='M7 0 L5.5 3 L8 5 L6 8 L7.5 11 M8 5 L11 6 M5.5 3 L2.5 4.5 M6 8 L3 9.5' fill='none' stroke='%23f2f4ff' stroke-width='1.1' stroke-linejoin='round'/></svg>") center / 100% 100% no-repeat;
        filter: drop-shadow(0 0 1px #fff);
    }
    &[data-dead]:not([data-relit])::before {
        /* the burst: a bit of glass falling instead of the shine (a few pieces side by side) */
        width: 2px;
        height: 2px;
        left: 4px;
        bottom: -2px;
        border-radius: 0;
        background: #dfe6f2;
        box-shadow: -4px 3px 0 #cfd8e8, 4px 1px 0 #eef2fa, 1px 6px 0 #bcc6da;
    }
`;

// ---- the backdrop: one wall behind the whole floor, lobbies and shaft alike ---
// It carries the color of the floor and the flat light of the hour; the lobbies and the shaft are transparent on top of it
// (only the local glows of the windows and lamps are theirs), so the shaft can never be another color than the floor.
export const FloorBackdrop = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: ${BUILDING.backdrop};
    background: #555;
    pointer-events: none;
`;
export const FlatTint = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(rgba(8, 12, 44, calc(var(--night, 0) * 0.2)), rgba(8, 12, 44, calc(var(--night, 0) * 0.2))),
        linear-gradient(rgba(255, 232, 180, calc(var(--day, 0) * 0.03)), rgba(255, 232, 180, calc(var(--day, 0) * 0.03)));
`;

// the depth of the floor: darker and more intense color of the floor towards both side walls (one gradient across the whole floor)
export const EdgeShade = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
`;

// the fire alarm: the hall lamp flashes red. A red dome over the lamp (the same size and place), with its red glow; only its opacity blinks.
// Not a child of HallLamp: the lamp has a filter of its own bulb (hue-rotate) that would turn the red into another color.
export const AlarmFlash = styled.div<{ at: number }>`
    display: var(--sky-on, none);
    position: absolute;
    top: 0;
    left: ${props => props.at}%;
    margin-left: -5px;
    width: 10px;
    height: 7px;
    box-sizing: border-box;
    border-top: 2px solid #555;
    border-radius: 0 0 6px 6px;
    background: #ff2d20;
    box-shadow: 0 0 8px 3px rgba(255, 40, 30, 0.95);
    animation: ${strobe} 0.9s steps(1) infinite;
    pointer-events: none;
`;
