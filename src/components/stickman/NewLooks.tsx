import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";

// THE LOOKS OF THE NEW CHARACTERS (SCENES_PLAN.md): the pizza man, the cyclist, the sleepwalker, the plumber, the lost cat, the two who hold hands.
// Every variant is a data attribute (data-v), never a prop of the style: a prop that changes would write a new class into the page each time.

const steam = keyframes`
    0% { transform: translateY(0) scaleY(0.6); opacity: 0; }
    30% { opacity: 0.8; }
    100% { transform: translateY(-6px) scaleY(1.1); opacity: 0; }
`;
const purr = keyframes`
    from { transform: translateY(0); }
    to { transform: translateY(-1px); }
`;
const tail = keyframes`
    from { transform: rotate(-12deg); }
    to { transform: rotate(14deg); }
`;
// the swing of somebody lifted by the scruff (StickManStyled, swing: -7deg to 7deg about the top) undone, so that the boxes stay level
const level = keyframes`
    from { transform: rotate(7deg); }
    to { transform: rotate(-7deg); }
`;
const sway = keyframes`
    0%, 100% { transform: rotate(-4deg); }
    50% { transform: rotate(4deg); }
`;

/** the pizza boxes, held flat in front of the chest (data-v: 1, 2 or 3 boxes; data-can: a can of a drink on top), a wisp of steam over them */
export const PizzaBoxes = styled.i`
    position: absolute;
    left: -2px;
    top: 17px;
    width: 16px;
    height: 3px;
    box-sizing: border-box;
    background: #e9d3a4;
    border: 1px solid #9c7a43;
    pointer-events: none;
    z-index: 2;
    &[data-level] {
        animation: ${level} 0.5s ease-in-out infinite alternate;
    }
    /* the red stripe of the pizzeria on the lid */
    background-image: linear-gradient(90deg, transparent 5px, #c62828 5px, #c62828 9px, transparent 9px);
    &[data-v="2"] {
        box-shadow: 0 -3px 0 -0.5px #e9d3a4, 0 -3px 0 0 #9c7a43;
    }
    &[data-v="3"] {
        box-shadow: 0 -3px 0 -0.5px #e9d3a4, 0 -3px 0 0 #9c7a43, 0 -6px 0 -0.5px #e9d3a4, 0 -6px 0 0 #9c7a43;
    }
    /* the steam */
    &::before,
    &::after {
        content: "";
        position: absolute;
        bottom: 3px;
        width: 1px;
        height: 5px;
        border-radius: 1px;
        background: rgba(255, 255, 255, 0.85);
        animation: ${steam} 1.6s ease-out infinite;
    }
    &::before {
        left: 4px;
    }
    &::after {
        left: 10px;
        animation-delay: -0.8s;
    }
    &[data-v="2"]::before,
    &[data-v="2"]::after {
        bottom: 6px;
    }
    &[data-v="3"]::before,
    &[data-v="3"]::after {
        bottom: 9px;
    }
    /* a can of a drink on the top box */
    b {
        display: none;
        position: absolute;
        right: 1px;
        bottom: 2px;
        width: 3px;
        height: 4px;
        border-radius: 1px;
        background: #2e86c1;
    }
    &[data-can] b {
        display: block;
    }
    &[data-v="2"] b {
        bottom: 5px;
    }
    &[data-v="3"] b {
        bottom: 8px;
    }
`;

/** the cyclist's helmet (data-v: its color) */
export const Helmet = styled.i`
    position: absolute;
    margin-top: -3px;
    left: 0.5px;
    top: -3px;
    width: 13px;
    height: 6px;
    border-radius: 7px 7px 1px 1px;
    background: #e53935;
    pointer-events: none;
    /* the vents */
    background-image: repeating-linear-gradient(90deg, transparent 0 2px, rgba(0, 0, 0, 0.35) 2px 3px);
    &[data-v="1"] {
        background-color: #1e88e5;
    }
    &[data-v="2"] {
        background-color: #fdd835;
    }
    &[data-v="3"] {
        background-color: #43a047;
    }
`;

/** the bike he walks next to him (data-v: the color of the frame; data-left: it stands to his left). It takes the second place in the car */
export const Bike = styled.i`
    position: absolute;
    left: 12px;
    top: 24px;
    width: 22px;
    height: 13px;
    pointer-events: none;
    z-index: 1;
    --frame: #c62828;
    &[data-v="1"] {
        --frame: #1565c0;
    }
    &[data-v="2"] {
        --frame: #2e7d32;
    }
    &[data-v="3"] {
        --frame: #f9a825;
    }
    &[data-v="4"] {
        --frame: #6a1b9a;
    }
    &[data-left] {
        left: -22px;
        transform: scaleX(-1);
    }
    /* the two wheels */
    &::before,
    &::after {
        content: "";
        position: absolute;
        bottom: 0;
        width: 9px;
        height: 9px;
        box-sizing: border-box;
        border: 1.5px solid #1d1d24;
        border-radius: 50%;
        background: radial-gradient(circle, #1d1d24 0 1px, transparent 1.2px);
    }
    &::before {
        left: 0;
    }
    &::after {
        right: 0;
    }
    /* the frame, the saddle and the handlebar */
    b {
        position: absolute;
        left: 4px;
        bottom: 4px;
        width: 13px;
        height: 5px;
        border-top: 2px solid var(--frame);
        border-left: 2px solid var(--frame);
        transform: skewX(-25deg);
        box-sizing: border-box;
    }
    s {
        position: absolute;
        left: 3px;
        bottom: 10px;
        width: 5px;
        height: 2px;
        border-radius: 1px;
        background: #1d1d24;
        box-shadow: 12px -1px 0 -0.3px #1d1d24;
    }
`;

/** the sleepwalker's pajamas over the body (data-v: stripes, dots, checks), with the arms held out in front */
export const Pajamas = styled.i`
    position: absolute;
    left: 2px;
    top: 14px;
    width: 10px;
    height: 21px;
    box-sizing: border-box;
    border-radius: 5px 5px 0 0;
    pointer-events: none;
    background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.55) 0 1.5px, transparent 1.5px 3.5px);
    &[data-v="1"] {
        background: radial-gradient(circle, rgba(255, 255, 255, 0.6) 0 0.9px, transparent 1.1px) 0 0 / 3.5px 3.5px;
    }
    &[data-v="2"] {
        background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.35) 0 2px, transparent 2px 4px),
            repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.35) 0 2px, transparent 2px 4px);
    }
    /* the arms, straight out in front, like every sleepwalker of the cartoons */
    &::after {
        content: "";
        position: absolute;
        top: 4px;
        left: 8px;
        width: 8px;
        height: 2px;
        border-radius: 1px;
        background: #e9c9a6;
        box-shadow: 0 3px 0 #e9c9a6;
    }
    &[data-left]::after {
        left: -6px;
    }
`;
/** the nightcap with a pompom, flopping to one side (data-v: its color) */
export const NightCap = styled.i`
    position: absolute;
    margin-top: -3px;
    left: 1px;
    top: -4px;
    width: 12px;
    height: 6px;
    border-radius: 6px 6px 0 0;
    background: #5c6bc0;
    pointer-events: none;
    transform-origin: 50% 100%;
    animation: ${sway} 2.4s ease-in-out infinite;
    &[data-v="1"] {
        background: #26a69a;
    }
    &[data-v="2"] {
        background: #ec407a;
    }
    &::after {
        content: "";
        position: absolute;
        right: -3px;
        top: 1px;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: #fff;
    }
`;

/** the plumber: a red wrench in one hand, a toolbox in the other */
export const PlumberKit = styled.i`
    position: absolute;
    left: -6px;
    top: 19px;
    width: 22px;
    height: 12px;
    pointer-events: none;
    z-index: 2;
    /* the toolbox */
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 4px;
        width: 7px;
        height: 6px;
        box-sizing: border-box;
        background: #c62828;
        border-top: 2px solid #8e1b1b;
        border-radius: 1px;
    }
    /* the wrench */
    &::after {
        content: "";
        position: absolute;
        right: 1px;
        top: -1px;
        width: 2px;
        height: 11px;
        background: #b0b7bf;
        border-top: 3px solid #b0b7bf;
        border-radius: 1px 1px 0 0;
        box-shadow: inset 0 0 0 0.5px #5d6670;
        transform: rotate(-20deg);
    }
`;
/** the plumber's cap: navy, like his overalls */
export const PlumberCap = styled.i`
    position: absolute;
    margin-top: -3px;
    left: 1.5px;
    top: -2px;
    width: 11px;
    height: 4px;
    border-radius: 6px 6px 0 0;
    background: #1f3a68;
    pointer-events: none;
    &::after {
        content: "";
        position: absolute;
        left: 5px;
        top: 3px;
        width: 8px;
        height: 2px;
        border-radius: 0 2px 2px 0;
        background: #162a4c;
    }
`;

/** the lost cat (data-v: the coat of the cat of this tower: 0 ginger tabby, 1 black, 2 gray, 3 calico; data-arms: in the lady's arms) */
export const CatPet = styled.i`
    position: absolute;
    left: 13px;
    top: 30px;
    width: 12px;
    height: 7px;
    pointer-events: none;
    animation: ${purr} 0.4s ease-in-out infinite alternate;
    --coat: #d9822b;
    --mark: #a85a14;
    &[data-v="1"] {
        --coat: #2b2b2e;
        --mark: #111;
    }
    &[data-v="2"] {
        --coat: #8e8e93;
        --mark: #5f5f66;
    }
    &[data-v="3"] {
        --coat: #f2ede4;
        --mark: #d9822b;
    }
    /* the body with its stripes (or patches), and the head with two ears */
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 1px;
        width: 8px;
        height: 4px;
        border-radius: 3px;
        background: repeating-linear-gradient(90deg, var(--coat) 0 1.5px, var(--mark) 1.5px 2.2px);
        box-shadow: 7px -2px 0 -0.2px var(--coat);
    }
    &[data-v="1"]::before,
    &[data-v="2"]::before {
        background: var(--coat);
    }
    &[data-v="3"]::before {
        background: radial-gradient(circle at 2px 2px, #d9822b 0 1.4px, transparent 1.6px), radial-gradient(circle at 6px 1px, #2b2b2e 0 1.2px, transparent 1.4px), var(--coat);
    }
    /* the legs */
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        top: 4px;
        width: 1.5px;
        height: 3px;
        background: var(--coat);
        box-shadow: 4.5px 0 0 var(--coat);
    }
    /* the ears */
    s {
        position: absolute;
        left: 6.5px;
        top: -3px;
        width: 0;
        height: 0;
        border-left: 1.5px solid transparent;
        border-right: 1.5px solid transparent;
        border-bottom: 2px solid var(--coat);
        box-shadow: none;
        filter: drop-shadow(2.5px 0 0 var(--coat));
    }
    /* the tail, up, waving slowly */
    b {
        position: absolute;
        left: -2px;
        top: -4px;
        width: 1.5px;
        height: 6px;
        border-radius: 1px;
        background: var(--coat);
        transform-origin: 50% 100%;
        animation: ${tail} 0.9s ease-in-out infinite alternate;
    }
    /* in the lady's arms: held in front of the chest, no legs to walk on */
    &[data-arms] {
        left: -1px;
        top: 15px;
        animation: none;
    }
    &[data-arms]::after {
        display: none;
    }
`;

/** an arm held out to the other one of the two who hold hands (data-to: "left" or "right"); the two arms meet between them */
export const HandArm = styled.i`
    position: absolute;
    top: 21px;
    left: 11px;
    width: 4px;
    height: 1.5px;
    border-radius: 1px;
    background: #2b2b30;
    pointer-events: none;
    &[data-to="left"] {
        left: -1px;
    }
`;
