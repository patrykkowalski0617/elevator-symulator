import styled, { keyframes, css } from "styled-components";
import { MAX_FLOOR_PX } from "../building/BuildingStyled";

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

const waitingAnimationColor = "#999";
const waitingForCarAnimationFrames = keyframes`
  0% {
    box-shadow: 1px 1px 0px  ${waitingAnimationColor}, -1px -1px 0px  ${waitingAnimationColor};
  }
  50% {
    box-shadow: 0px 0px 0px  ${waitingAnimationColor}, 0px 0px 0px  ${waitingAnimationColor};
  }
  100% {
    box-shadow: 1px 1px 0px  ${waitingAnimationColor}, -1px -1px 0px  ${waitingAnimationColor};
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


// the "up / down" call buttons, on the wall next to the lift doors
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

// big floor number painted on the wall
export const FloorNumber = styled.div<{
    color: string;
    numberOfFloors: number;
}>`
    position: absolute;
    top: 0;
    bottom: 0;
    right: 6%;
    display: flex;
    align-items: center;
    color: ${props => props.color};
    /* the digits are about 0.72 em tall: nearly the whole height of the wall */
    font-size: var(--floor-font, min(${props => (90 / props.numberOfFloors) * 1.08}vh, ${props => MAX_FLOOR_PX * 1.08}px));
    /* phone: the building fills the screen between the two bars */
    @media (max-width: 820px) {
        font-size: var(--floor-font, calc((100vh - 160px) / ${props => props.numberOfFloors} * 1.08));
        font-size: var(--floor-font, calc((100dvh - 160px) / ${props => props.numberOfFloors} * 1.08));
    }
    line-height: 1;
    font-weight: 800;
    font-family: "Arial Black", Arial, sans-serif;
    pointer-events: none;
    user-select: none;
    z-index: 0;
`;


// one flight of the stairs, filling the height of its floor; odd floors lean
// the other way so the flights zig-zag up the wall
export const Flight = styled.svg<{ flip: boolean }>`
    position: absolute;
    left: 2px;
    width: 48px;
    top: 0;
    bottom: 0;
    height: 100%;
    z-index: 0;
    pointer-events: none;
    ${props => (props.flip ? "transform: scaleX(-1);" : "")}
`;


// hall indicator next to the call panel. Level 1: lantern arrows over the
// door; level 2: plus the floor the nearest car is at; level 3: plus the
// time until the coming car arrives.
export const HallDisplay = styled.div`
    position: absolute;
    right: 4px;
    top: 14%;
    /* a fixed size: the digits change all the time but the box never does */
    box-sizing: border-box;
    width: 26px;
    padding: 2px 0;
    border-radius: 3px;
    background: #14100a;
    border: 1px solid rgba(0, 0, 0, 0.6);
    color: #ff9a2e;
    text-shadow: 0 0 3px #ff7a00;
    font: 700 9px/10px "Courier New", monospace;
    text-align: center;
    white-space: nowrap;
    z-index: 0;
    pointer-events: none;
    user-select: none;
    b {
        display: block;
        font-weight: 700;
        overflow: hidden;
    }
    u {
        display: flex;
        justify-content: center;
        gap: 3px;
        text-decoration: none;
    }
    s {
        display: block;
        width: 0;
        height: 0;
        text-decoration: none;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-bottom: 6px solid #4a3a22;
        &.dn {
            border-bottom: 0;
            border-top: 6px solid #4a3a22;
        }
        &.on {
            border-bottom-color: #ffb347;
            filter: drop-shadow(0 0 3px #ff7a00);
        }
        &.dn.on {
            border-top-color: #ffb347;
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
    z-index: 0;
    pointer-events: none;
    user-select: none;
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
    z-index: 0;
    pointer-events: none;
    user-select: none;
    /* the coffee machine */
    b {
        position: relative;
        display: block;
        width: 9px;
        height: 15px;
        border-radius: 2px;
        background: #3b3f46;
        border: 1px solid rgba(0, 0, 0, 0.6);
        &::before {
            content: "";
            position: absolute;
            left: 1px;
            top: 2px;
            width: 5px;
            height: 3px;
            background: #ff9a2e;
            box-shadow: 0 0 3px #ff7a00;
        }
        &::after {
            content: "";
            position: absolute;
            left: 2px;
            bottom: 1px;
            width: 3px;
            height: 3px;
            background: #f2efe4;
            border-radius: 0 0 2px 2px;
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
    background: #3b3f46;
    border: 1px solid rgba(0, 0, 0, 0.6);
    z-index: 0;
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

// ---- fire alarm: a red strobe lamp on the wall and a red glow on the floor
const strobe = keyframes`
    0%, 49% { opacity: 1; box-shadow: 0 0 8px 3px rgba(255, 40, 30, 0.95); }
    50%, 100% { opacity: 0.35; box-shadow: 0 0 2px 0 rgba(255, 40, 30, 0.4); }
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
    z-index: 2;
`;

// the lamp: a red dome on a small grey base
export const AlarmLamp = styled.div<{ side: string }>`
    position: absolute;
    top: 3px;
    ${props => (props.side === "right" ? "left: 6px;" : "right: 6px;")}
    width: 9px;
    height: 7px;
    border-radius: 5px 5px 1px 1px;
    background: #ff2d20;
    border-bottom: 2px solid #555;
    animation: ${strobe} 0.9s steps(1) infinite;
    pointer-events: none;
    /* on the wall in front of everything, speech bubbles too */
    z-index: 14;
    &::before {
        content: "";
        position: absolute;
        left: 2px;
        top: 1px;
        width: 3px;
        height: 2px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.6);
    }
`;

// the star over a floor to which you have sent a car
const starPulse = keyframes`
    from { opacity: 0.5; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1.15); }
`;
export const PriorityMark = styled.div`
    position: absolute;
    /* over the top right corner of the hall indicator */
    right: 3px;
    top: 1px;
    font-size: 11px;
    line-height: 1;
    color: #ffd27a;
    text-shadow: 0 0 5px #ff9a2e;
    animation: ${starPulse} 0.6s ease-in-out infinite alternate;
    pointer-events: none;
    z-index: 13;
`;

// the concierge on the stairs: a small figure that follows the flight, waving at the guests of the floor
export const ConciergeWalk = styled.div<{ flip: boolean }>`
    position: absolute;
    left: 2px;
    width: 48px;
    top: 0;
    bottom: 0;
    z-index: 3;
    pointer-events: none;
    ${props => (props.flip ? "transform: scaleX(-1);" : "")}
    i {
        position: absolute;
        width: 0;
        height: 0;
        font-style: normal;
        span {
            position: absolute;
            left: -9px;
            bottom: 0;
            font-size: 17px;
            line-height: 1;
            ${props => (props.flip ? "transform: scaleX(-1);" : "")}
            filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.7));
        }
        b {
            position: absolute;
            left: 4px;
            bottom: 16px;
            font-size: 12px;
            ${props => (props.flip ? "transform: scaleX(-1);" : "")}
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
    z-index: 0;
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
        background: #35363c;
        border: 1px solid #1c1d20;
        border-radius: 2px;
        &::before {
            content: "";
            position: absolute;
            left: 2px;
            top: 2px;
            width: 4px;
            height: 4px;
            border: 1px solid #ffd27a;
            border-radius: 50%;
        }
        &::after {
            content: "";
            position: absolute;
            left: 4px;
            top: 7px;
            width: 1px;
            height: 5px;
            background: #ffd27a;
            box-shadow: 1px 3px 0 0 #ffd27a;
        }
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

// a dark tint at night with the warm glow of the ceiling lamps on top
export const NightShade = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    /* soft and wide: a faint dimming and a gentle warm light from above */
    background: radial-gradient(
            ellipse 95% 120% at 50% 0%,
            rgba(255, 214, 150, calc(var(--night, 0) * 0.14)),
            rgba(255, 214, 150, 0) 100%
        ),
        linear-gradient(
            rgba(8, 12, 44, calc(var(--night, 0) * 0.2)),
            rgba(8, 12, 44, calc(var(--night, 0) * 0.2))
        );
`;

// All windows show exactly the same: a plain gradient, blue-grey by day and
// grey at night (see BuildingSky). Nothing fancy: it has to be cheap.
export const SkyWindow = styled.div<{ at: number }>`
    display: var(--sky-on, none);
    position: absolute;
    top: 14%;
    height: 36%;
    /* at: the middle of the window, in percent of the lobby */
    left: ${props => props.at}%;
    margin-left: -13px;
    width: 26px;
    box-sizing: border-box;
    border: 2px solid rgba(24, 24, 30, 0.75);
    background: linear-gradient(var(--sky-top, #688498), var(--sky-bot, #98acb6));
    overflow: hidden;
    pointer-events: none;
    box-shadow: inset 0 0 3px rgba(0, 0, 0, 0.45);
    &::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(rgba(24, 24, 30, 0.55), rgba(24, 24, 30, 0.55)) center / 1px 100% no-repeat,
            linear-gradient(rgba(24, 24, 30, 0.55), rgba(24, 24, 30, 0.55)) center / 100% 1px no-repeat;
    }
`;

// the clock on the wall of the top floor: small and quiet, a warmer tint in the rush hours
export const ClockPlate = styled.div<{ rush: boolean; at: number }>`
    position: absolute;
    top: 16%;
    left: ${props => props.at}%;
    transform: translateX(-50%);
    padding: 1px 4px;
    border-radius: 3px;
    font: 600 9px/1.2 "Courier New", monospace;
    letter-spacing: 0.5px;
    /* in the rush hours the plate wears the colours of the express car */
    color: ${props => (props.rush ? "#fff" : "rgba(220, 230, 235, 0.65)")};
    background: ${props => (props.rush ? "#d8352a" : "rgba(0, 0, 0, 0.28)")};
    transition: background 1s;
    pointer-events: none;
    user-select: none;
    z-index: 1;
`;

// the lamp of a hall: the same dome as the fire alarm lamp, but it only
// switches on or off (on while it is dark outside, see BuildingSky)
export const HallLamp = styled.div<{ at: number }>`
    display: var(--sky-on, none);
    position: absolute;
    top: 0;
    left: ${props => props.at}%;
    margin-left: -5px;
    width: 10px;
    height: 7px;
    box-sizing: border-box;
    /* a dome hanging under the ceiling, on a small grey mount */
    border-top: 2px solid #555;
    border-radius: 0 0 6px 6px;
    background: var(--lamp-bg, #3d3d46);
    box-shadow: var(--lamp-glow, none);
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
`;
