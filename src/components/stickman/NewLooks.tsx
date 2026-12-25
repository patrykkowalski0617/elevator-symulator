import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { emojiSrc } from "../../emoji";
import { PERSON } from "../../layers";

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
// the wheels of the bike he walks
const spin = keyframes`
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
`;
// the heart over the two who hold hands beats softly
const beat = keyframes`
    0%, 100% { transform: scale(1); }
    15% { transform: scale(1.25); }
    30% { transform: scale(1); }
`;
// the coats of the cat that are not drawn by OpenMoji (CatPet, the running cat of Happenings.tsx): the gray one and the calico one (paler, with a warm cast)
export const CAT_COATS = `
    &[data-v="2"] img {
        filter: grayscale(1) brightness(1.15) contrast(0.9);
    }
    &[data-v="3"] img {
        filter: saturate(0.45) brightness(1.3);
    }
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
    z-index: ${PERSON.worn};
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

/** the bike he walks, right at his side, so it is drawn across the middle of his body (data-v: the color of the frame; data-left: the front points left;
 *  data-carry: on his shoulder, on the stairs). It takes the second place in the car. The box is in the coordinates of the head: the body is 2..12, the feet at 37 */
export const Bike = styled.i`
    position: absolute;
    left: -15px;
    top: 11px;
    width: 44px;
    height: 26px;
    pointer-events: none;
    z-index: ${PERSON.held};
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
        transform: scaleX(-1);
    }
    /* on the stairs: lifted onto the shoulder, the top tube on it, the wheels hanging at his knees, a little tilted */
    &[data-carry] {
        top: 6px;
        transform: rotate(-8deg);
    }
    &[data-carry][data-left] {
        transform: scaleX(-1) rotate(-8deg);
    }
    /* the two wheels, with spokes */
    &::before,
    &::after {
        content: "";
        position: absolute;
        bottom: 0;
        width: 17px;
        height: 17px;
        box-sizing: border-box;
        border: 2px solid #1d1d24;
        border-radius: 50%;
        /* the hub and eight thin spokes (they turn while he walks the bike: data-roll) */
        background: radial-gradient(circle, #1d1d24 0 1.5px, transparent 1.8px), repeating-conic-gradient(from 0deg, rgba(29, 29, 36, 0.6) 0 4deg, transparent 4deg 45deg);
    }
    &[data-roll]::before,
    &[data-roll]::after {
        animation: ${spin} 1.1s linear infinite;
    }
    &::before {
        left: 0;
    }
    &::after {
        right: 0;
    }
    /* the frame: a diamond of tubes from the back hub to the fork, the seat post and the stem (a mask, so that it takes the color of the frame) */
    b {
        position: absolute;
        inset: 0;
        background: var(--frame);
        -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 26'%3E%3Cg fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8.5 17.5 L15 7 L31 6 L35.5 17.5 M8.5 17.5 L19 17.5 L15 7 M19 17.5 L31 6 L30 2.5 M15 7 L14.5 5'/%3E%3C/g%3E%3C/svg%3E") center / 100% 100% no-repeat;
        mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 26'%3E%3Cg fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8.5 17.5 L15 7 L31 6 L35.5 17.5 M8.5 17.5 L19 17.5 L15 7 M19 17.5 L31 6 L30 2.5 M15 7 L14.5 5'/%3E%3C/g%3E%3C/svg%3E") center / 100% 100% no-repeat;
    }
    /* the saddle over the back wheel, and the handlebar higher, over the front one: the handlebar shows the way he goes */
    s {
        position: absolute;
        left: 11px;
        top: 3.5px;
        width: 7px;
        height: 2.5px;
        border-radius: 1.5px 3px 1px 1px;
        background: #1d1d24;
        box-shadow: 17px -2.5px 0 0 #1d1d24;
    }
`;

/** the same bike seen from the front, in the cabin: it stands at his own right hand, on the left of him on the screen (data-v: the frame, as above).
 *  The wheel is a dark upright stroke as tall as the wheel from the side, the handlebar a crossbar at the height it has from the side,
 *  with the fork, a mudguard, a lamp, a bell and the grips, so that two strokes read as a bike */
export const BikeFront = styled.i`
    position: absolute;
    left: -7px;
    top: 13px;
    width: 12px;
    height: 24px;
    pointer-events: none;
    z-index: ${PERSON.held};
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
    /* the stem and the two legs of the fork, down to the hub */
    &::before {
        content: "";
        position: absolute;
        left: 3.5px;
        top: 2px;
        width: 5px;
        height: 14px;
        box-sizing: border-box;
        border-left: 1.5px solid var(--frame);
        border-right: 1.5px solid var(--frame);
        border-top: 2px solid var(--frame);
    }
    /* the tyre, edge on */
    &::after {
        content: "";
        position: absolute;
        left: 4.75px;
        bottom: 0;
        width: 2.5px;
        height: 17px;
        border-radius: 1.5px;
        background: #1d1d24;
    }
    /* the handlebar with its dark grips, the bell on the left of it, the lamp under it */
    s {
        position: absolute;
        left: 0;
        top: 0;
        width: 12px;
        height: 2px;
        border-radius: 1px;
        background: linear-gradient(90deg, #1d1d24 0 2.5px, #9aa3ad 2.5px 9.5px, #1d1d24 9.5px);
    }
    s::before {
        content: "";
        position: absolute;
        left: 2px;
        top: -2.5px;
        width: 2.5px;
        height: 2.5px;
        border-radius: 50%;
        background: #d8dde3;
        box-shadow: inset 0 0 0 0.5px #6b737c;
    }
    s::after {
        content: "";
        position: absolute;
        left: 4px;
        top: 3.5px;
        width: 4px;
        height: 3px;
        border-radius: 1.5px;
        background: #ffe066;
        box-shadow: inset 0 0 0 0.5px #8c7a20;
    }
    /* the mudguard over the tyre, with a red reflector */
    b {
        position: absolute;
        left: 4px;
        top: 6px;
        width: 4px;
        height: 2px;
        border-radius: 2px 2px 0 0;
        background: var(--frame);
        box-shadow: 0 2px 0 -0.5px #e53935;
    }
`;

/** the sleepwalker's pajamas, a set of one color (--pj) from the shoulders to the feet (data-v: stripes, dots, checks), with the arms held out in front */
export const Pajamas = styled.i`
    position: absolute;
    left: 2px;
    top: 14px;
    width: 10px;
    height: 23px;
    box-sizing: border-box;
    border-radius: 5px 5px 0 0;
    pointer-events: none;
    /* the trousers are the same cloth as the top: a thin seam between the legs */
    background: linear-gradient(90deg, transparent 4.5px, rgba(0, 0, 0, 0.35) 4.5px 5.5px, transparent 5.5px) 0 12px / 100% 11px no-repeat,
        repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.55) 0 1.5px, transparent 1.5px 3.5px), var(--pj, #4f5dff);
    &[data-v="1"] {
        background: linear-gradient(90deg, transparent 4.5px, rgba(0, 0, 0, 0.35) 4.5px 5.5px, transparent 5.5px) 0 12px / 100% 11px no-repeat,
            radial-gradient(circle, rgba(255, 255, 255, 0.6) 0 0.9px, transparent 1.1px) 0 0 / 3.5px 3.5px, var(--pj, #4f5dff);
    }
    &[data-v="2"] {
        background: linear-gradient(90deg, transparent 4.5px, rgba(0, 0, 0, 0.35) 4.5px 5.5px, transparent 5.5px) 0 12px / 100% 11px no-repeat,
            repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.35) 0 2px, transparent 2px 4px),
            repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.35) 0 2px, transparent 2px 4px), var(--pj, #4f5dff);
    }
    /* the arms, straight out in front, like every sleepwalker of the cartoons */
    &::after {
        content: "";
        position: absolute;
        top: 1px;
        left: 8px;
        width: 10px;
        height: 2.5px;
        border-radius: 1.25px;
        /* the sleeves of the pajamas, held out level at the height of the shoulders */
        background: var(--pj, #4f5dff);
        box-shadow: 0 3.5px 0 var(--pj, #4f5dff);
        /* a thin dark edge, so that the arms read against any wall */
        filter: drop-shadow(0 0 0.6px #3b2a20);
    }
    /* the arms point the way he walks */
    &[data-left]::after {
        left: -8px;
    }
`;
/** the nightcap with a white pompom, flopping to one side: the cloth of the pajamas (--pj), or its own color (data-v) where there are none (the portrait) */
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
    &[style] {
        background: var(--pj);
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
    z-index: ${PERSON.worn};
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
/** the plumber's blue bib overalls over his red shirt: the trousers all blue, the bib on the chest, two straps over the shoulders,
 *  two brass buttons and a seam between the legs. The box is the body (in the coordinates of the head: 2..12 across, 14..37 down) */
export const Overalls = styled.i`
    position: absolute;
    left: 2px;
    top: 14px;
    width: 10px;
    height: 23px;
    pointer-events: none;
    z-index: ${PERSON.held};
    /* the bib and the trousers in one piece */
    &::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 4.5px, #134a96 4.5px 5.5px, transparent 5.5px) 0 13px / 100% 10px no-repeat, #1e6fd9;
        clip-path: polygon(2px 5px, 8px 5px, 8px 9px, 10px 9px, 10px 23px, 0 23px, 0 9px, 2px 9px);
    }
    /* the straps from the bib over the shoulders, with the brass buttons where they meet it */
    &::after {
        content: "";
        position: absolute;
        left: 1.4px;
        top: 0;
        width: 7.2px;
        height: 5.5px;
        box-sizing: border-box;
        border-left: 1.4px solid #1e6fd9;
        border-right: 1.4px solid #1e6fd9;
        background: radial-gradient(circle at 1.3px 4.8px, #f2c14e 0 0.9px, transparent 1px), radial-gradient(circle at calc(100% - 1.3px) 4.8px, #f2c14e 0 0.9px, transparent 1px);
    }
`;
/** the plumber's cap: dark blue, like his overalls */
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

/** the lost cat: the OpenMoji cat, standing on its four legs (never a sitting one), the coat of the cat of this tower (data-v: 0 ginger tabby, 1 black,
 *  2 gray, 3 calico, see catImg); data-left: it faces left; data-arms: carried in the lady's arms, in front of her chest */
export const CatPet = styled.i`
    position: absolute;
    left: 9px;
    top: 13px;
    width: 30px;
    height: 30px;
    pointer-events: none;
    animation: ${purr} 0.4s ease-in-out infinite alternate;
    /* (the OpenMoji cat looks to the left: turned round, it looks to the right; data-left keeps it as drawn) */
    img {
        display: block;
        width: 100%;
        height: 100%;
        transform: scaleX(-1);
    }
    ${CAT_COATS}
    &[data-left] img {
        transform: none;
    }
    &[data-arms] {
        left: -6px;
        top: 6px;
        width: 24px;
        height: 24px;
        animation: none;
    }
`;
/** the picture of the cat for a coat: the ginger and the black are OpenMoji's own, the gray and the calico are the ginger one through a filter */
export const catImg = (coat: number): string => emojiSrc(coat === 1 ? "1f408-200d-2b1b" : "1f408");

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
    /* one heart over the two of them, between their heads: drawn by the one on the left (his arm reaches to the right) */
    &[data-to="right"]::after {
        content: "";
        position: absolute;
        left: 0;
        top: -27px;
        width: 9px;
        height: 8px;
        background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cpath d='M9 15.5S1 10.3 1 5a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5.3-8 10.5-8 10.5z' fill='%23e5395a' stroke='%23a3162f' stroke-width='1.2'/%3E%3C/svg%3E") center / contain no-repeat;
        animation: ${beat} 1.1s ease-in-out infinite;
    }
`;
