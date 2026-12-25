import React from "react";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { CAB_H, CAB_PX } from "../cabin";
import { BUILDING, CABIN, CAR_SIGN } from "../../layers";

// the room the cabin travels in: one floor high, it moves with the cabin; the cabin itself stands on its floor
export const CarSlot = styled.div<{ numberOfFloors: number }>`
    width: 100%;
    height: ${props => 100 / props.numberOfFloors}%;
    position: relative;
    flex: none;
    /* the car moves with every frame: on a layer of its own it is only moved, not painted again (measured: about twice the frames with many people) */
    will-change: transform;
`;

export const CarStyled = styled.div<{ numberOfFloors: number }>`
    text-align: center;
    position: absolute;
    left: 1px;
    right: 1px;
    bottom: 0;
    height: ${CAB_H};
    /* darker than the floor but see-through: the column keeps the color of the floor behind it */
    background-color: rgba(0, 0, 0, 0.3);
    border-style: solid;
    border-color: #222;
    border-width: 2px 1px;
    flex-wrap: wrap;
    &::before,
    &::after {
        display: block;
        position: absolute;
        height: 2px;
        left: -1px;
        right: -1px;
        background: #222;
        content: "";
    }
    &::after {
        bottom: -4px;
    }
    &::before {
        top: -4px;
    }
`;

// the cabin lamp: a small yellow rectangle under the ceiling, lights the inside a little
export const CabLight = styled.div`
    position: absolute;
    top: 0;
    left: 50%;
    width: 14px;
    max-width: 40%;
    height: 3px;
    margin-left: -7px;
    background: #ffe28a;
    border-radius: 0 0 2px 2px;
    box-shadow: 0 0 6px 2px rgba(255, 215, 110, 0.55), 0 4px 10px 2px rgba(255, 215, 110, 0.18);
    pointer-events: none;
    z-index: ${CABIN.light};
`;

export const Door = styled.div<{
    carState: string;
    carColor: string;
    left?: boolean;
}>`
    width: ${props => (props.carState.includes("door-open") ? "5px; " : "50%")};
    height: 100%;
    transition: 1s 0.2s ease-in-out width, 0.8s linear background-color;
    background-color: ${props => props.carColor};
    left: ${props => (props.left ? "0" : "")};
    right: ${props => (props.left ? "" : "0")};
    border: 0px solid rgba(0, 0, 0, 0.1);
    border-left-width: ${props => (props.left ? "" : "0.5px")};
    border-right-width: ${props => (props.left ? "0.5px" : "")};
    position: absolute;
    z-index: ${CABIN.doors};
`;

// the cabin is closed for maintenance
export const OutOfService = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: ${CAB_H};
    background: repeating-linear-gradient(
        45deg,
        rgba(240, 190, 40, 0.85) 0 6px,
        rgba(30, 30, 30, 0.9) 6px 12px
    );
    color: #fff;
    font: 700 6px/1.1 Arial, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    z-index: ${CAR_SIGN.stripes};
    span {
        background: rgba(0, 0, 0, 0.75);
        padding: 1px 2px;
    }
`;

// the progress of a repair, above a broken car: three parts (the engineer
// arrives, climbs the stairs, repairs), cut by two ticks
const wait = keyframes`
    from { opacity: 1; }
    to { opacity: 0.3; }
`;
const RepairBarBox = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(${CAB_H} + 3px);
    height: 4px;
    border-radius: 2px;
    background: rgba(0, 0, 0, 0.65);
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
    z-index: ${CAR_SIGN.progress};
    pointer-events: none;
    &[data-waiting] {
        animation: ${wait} 0.7s ease-in-out infinite alternate;
    }
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: var(--v);
        border-radius: 2px;
        background: var(--rc);
    }
    &::after {
        content: "";
        position: absolute;
        top: 0;
        bottom: 0;
        left: 33.3%;
        width: 33.4%;
        border-left: 1px solid rgba(255, 255, 255, 0.5);
        border-right: 1px solid rgba(255, 255, 255, 0.5);
    }
`;
// the share done and the colour are variables set on the bar: written into the styles they were a new rule at every step of a repair
export const RepairBar: React.FC<{ v: number; color: string; waiting?: boolean }> = ({ v, color, waiting }) => (
    <RepairBarBox
        data-waiting={waiting ? "" : undefined}
        style={{ "--v": `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`, "--rc": color } as React.CSSProperties}
    />
);

const flash = keyframes`
    from { opacity: 1; }
    to { opacity: 0.2; }
`;

// the overload buzzer: a flashing lamp
export const Buzzer = styled.div`
    position: absolute;
    top: 1px;
    left: 50%;
    margin-left: -4px;
    width: 8px;
    height: 4px;
    border-radius: 2px;
    background: #ff3b30;
    box-shadow: 0 0 6px 2px rgba(255, 59, 48, 0.8);
    animation: ${flash} 0.25s ease-in-out infinite alternate;
    z-index: ${CABIN.buzzer};
`;

const blinkBtn = keyframes`
    from { opacity: 1; }
    to { opacity: 0.3; }
`;

// the button panel of the cabin: lit buttons are the stops a kid has pressed
export const Buttons = styled.div`
    position: absolute;
    top: 3px;
    right: 2px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 2px;
    background: #1b1c20;
    border-radius: 2px;
    z-index: ${CABIN.panel};
    i {
        display: block;
        width: 3px;
        height: 3px;
        border-radius: 50%;
        background: #555;
    }
    i.on {
        background: #ffb347;
        box-shadow: 0 0 3px #ffb347;
        animation: ${blinkBtn} 0.4s ease-in-out infinite alternate;
    }
`;

// VIP service key: the car runs non-stop
export const Express = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: #ffd27a;
    color: #4a3300;
    font: 700 6px/8px Arial, sans-serif;
    text-align: center;
    z-index: ${CABIN.panel};
`;

// the express car wears a red band on top
export const ExpressTag = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    background: #d8352a;
    color: #fff;
    font: 700 5px/6px Arial, sans-serif;
    text-align: center;
    letter-spacing: 0.3px;
    z-index: ${CABIN.panel};
    pointer-events: none;
`;

// chevrons on the cabin, one for every level of the high-speed drives

export const SpeedMarks = styled.div`
    position: absolute;
    left: 2px;
    bottom: 1px;
    font: 900 8px/6px Arial, sans-serif;
    letter-spacing: -1px;
    color: #6cd0ff;
    text-shadow: 0 0 3px rgba(108, 208, 255, 0.8);
    z-index: ${CABIN.panel};
    pointer-events: none;
`;

// the same box as the cabin but see-through: speech bubbles and symbols of
// the riders stand here, in front of the doors
const CarOverlayBox = styled.div<{ numberOfFloors: number }>`
    position: absolute;
    left: 1px;
    right: 1px;
    bottom: 0;
    box-sizing: border-box;
    height: calc(${props => 100 / props.numberOfFloors}% + 4px);
    border: solid transparent;
    border-width: 2px 1px;
    z-index: ${BUILDING.carSigns};
    pointer-events: none;
`;
// the layer of the overlay follows whoever speaks in the car (the bubbles are numbered): it is set on the element, not written into the styles
export const CarOverlay: React.FC<{ numberOfFloors: number; z?: number; style?: React.CSSProperties }> = ({ numberOfFloors, z, style, children }) => (
    <CarOverlayBox numberOfFloors={numberOfFloors} style={{ ...style, zIndex: z || BUILDING.carSigns }}>
        {children}
    </CarOverlayBox>
);

// the floor buttons, very symbolic: one dot per floor, three to a row, the
// highest floors on top. A lit dot is a floor somebody has pressed.
const prankPulse = keyframes`
    from { box-shadow: 0 0 3px 2px rgba(255, 122, 0, 0.55); }
    to { box-shadow: 0 0 8px 4px rgba(255, 221, 85, 0.9); }
`;

const prankDot = keyframes`
    0% { transform: scale(1.9); background: #ff2d55; box-shadow: 0 0 0 1px #fff, 0 0 6px 2px #ff2d55; }
    50% { transform: scale(1.5); background: #ffe14d; box-shadow: 0 0 0 1px #fff, 0 0 6px 2px #ffe14d; }
    100% { transform: scale(1.9); background: #ff2d55; box-shadow: 0 0 0 1px #fff, 0 0 6px 2px #ff2d55; }
`;

// the kid slams a button: it flares up big and white, one after another
const kidFlash = keyframes`
    0% { transform: scale(1); background: #fff; box-shadow: 0 0 0 0 #fff; }
    25% { transform: scale(3.2); background: #fff; box-shadow: 0 0 8px 4px #fff; }
    60% { transform: scale(2); background: #ff3b30; box-shadow: 0 0 8px 3px #ff3b30; }
    100% { transform: scale(1); }
`;

// when the kid starts pressing, the whole panel swells for a moment so that
// nobody can miss it
const panelPop = keyframes`
    0% { transform: scale(1); }
    12% { transform: scale(2.8); }
    88% { transform: scale(2.8); }
    100% { transform: scale(1); }
`;

export const ButtonPanel = styled.div<{ prank?: boolean }>`
    ${props =>
        props.prank
            ? css`
                  transform-origin: 0 0;
                  animation: ${panelPop} 1.8s ease-in-out, ${prankPulse} 0.25s ease-in-out infinite alternate;
                  i.kid {
                      animation: ${kidFlash} 0.7s ease-out backwards, ${prankDot} 0.3s linear infinite;
                      animation-delay: var(--d, 0s), calc(var(--d, 0s) + 0.7s);
                  }
              `
            : ""}
    position: absolute;
    /* inside the cabin, at the top */
    top: 3px;
    left: 3px;
    display: grid;
    grid-template-columns: repeat(3, 2px);
    gap: 1px;
    border-radius: 2px;
    z-index: ${CABIN.panel};
    pointer-events: none;
    i {
        display: block;
        width: 2px;
        height: 2px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.3);
    }
    i.on {
        background: #ffb347;
        box-shadow: 0 0 3px 1px rgba(255, 179, 71, 0.8);
    }
    i.none {
        background: transparent;
    }
`;
