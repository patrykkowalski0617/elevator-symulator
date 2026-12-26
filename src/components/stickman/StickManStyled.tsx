import React from "react";
import { emojiSrc } from "../../emoji";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { carW, slot, CAR_PAD, INK, socketSide, SOCKET_LEFT, fleet } from "../../layout";
import { BUILDING, CABIN, PERSON } from "../../layers";

// How far from the doors the person number `index` of a crowd stands: `step`
// pixels apart, but never further than half the lobby, so a big crowd packs
// closer together instead of spilling out of the building.
// The distance itself is a CSS variable set inline on the person (see spotVars):
// every line position would otherwise be a new class, and every new class is
// a stylesheet insertion.
export const spotVars = (index: number, seed: number) =>
    ({
        "--spot12": `(min(${12 * index}px, 50%) + ${Math.min(index, 60) * 0.4}px)`,
        "--spot14": `(min(${14 * index}px, 50%) + ${Math.min(index, 60) * 0.4}px)`,
        "--spot15": `(min(${15 * index}px, 50%) + ${Math.min(index, 60) * 0.4}px)`,
        "--delay": `${-0.37 * seed}s`
    } as React.CSSProperties);

// Starts exactly where the passenger stood in the car (so nothing jumps),
// steps out through the open door and fades away on the exit floor.
const walkAway = keyframes`
    0% {
        left: var(--exit-from);
        opacity: 1;
    }
    12% {
        left: var(--exit-to);
        opacity: 1;
    }
    85% {
        opacity: 1;
    }
    100% {
        left: calc(var(--exit-to) + var(--exit-drift));
        opacity: 0;
    }
`;

// ---- body language while waiting for a car --------------------------------

const sway = keyframes`
    from { transform: rotate(-3deg); }
    to { transform: rotate(3deg); }
`;
const tap = keyframes`
    0%, 60%, 100% { transform: translateY(0); }
    30% { transform: translateY(-3px); }
`;
const pace = keyframes`
    from { transform: translateX(-7px); }
    to { transform: translateX(7px); }
`;
const shake = keyframes`
    from { transform: translateX(-1.5px) rotate(-1deg); }
    to { transform: translateX(1.5px) rotate(1deg); }
`;
const hop = keyframes`
    0%, 100% { transform: translateY(0); }
    40% { transform: translateY(-6px); }
`;
const lean = keyframes`
    from { transform: rotate(3deg); }
    to { transform: rotate(8deg); }
`;
const stomp = keyframes`
    0%, 50%, 100% { transform: translateY(0); }
    25% { transform: translateY(-5px); }
    75% { transform: translateY(-2px); }
`;
const rage = keyframes`
    0%, 100% { transform: translate(0, 0) rotate(0); }
    20% { transform: translate(-2px, -4px) rotate(-3deg); }
    40% { transform: translate(2px, 0) rotate(3deg); }
    60% { transform: translate(-2px, -3px) rotate(-3deg); }
    80% { transform: translate(2px, 0) rotate(3deg); }
`;
const chat = keyframes`
    0%, 100% { transform: translateY(0) rotate(0); }
    50% { transform: translateY(-2px) rotate(-3deg); }
`;
const sigh = keyframes`
    0%, 100% { transform: scaleY(1); }
    40% { transform: scaleY(1.05); }
    70% { transform: scaleY(0.94); }
`;
const doze = keyframes`
    from { transform: rotate(-6deg); }
    to { transform: rotate(6deg); }
`;
const startle = keyframes`
    0% { transform: translateY(0) scale(1); }
    20% { transform: translateY(-8px) scale(1.12); }
    45% { transform: translateY(0) scale(0.95); }
    100% { transform: translateY(0) scale(1); }
`;
const tilt = keyframes`
    0%, 100% { transform: rotate(0); }
    30%, 70% { transform: rotate(9deg); }
`;
const tiltBack = keyframes`
    0%, 100% { transform: rotate(0); }
    30%, 70% { transform: rotate(-9deg); }
`;
const wiggle = keyframes`
    0%, 100% { transform: rotate(0); }
    20% { transform: rotate(-8deg) translateY(-2px); }
    40% { transform: rotate(8deg) translateY(-2px); }
    60% { transform: rotate(-6deg); }
    80% { transform: rotate(6deg); }
`;
const laugh = keyframes`
    from { transform: translateY(0) rotate(-3deg); }
    to { transform: translateY(-3px) rotate(3deg); }
`;
// the stuck in the dark car jump like mad: high, fast, flailing left and right (every one on his own beat, see delay)
const panicJump = keyframes`
    0%, 100% { transform: translateY(0) rotate(0deg); }
    25% { transform: translateY(-12px) rotate(-9deg); }
    50% { transform: translateY(0) rotate(0deg); }
    75% { transform: translateY(-12px) rotate(9deg); }
`;
const dizzy = keyframes`
    0% { transform: rotate(-14deg); }
    50% { transform: rotate(14deg); }
    100% { transform: rotate(-14deg); }
`;
const swing = keyframes`
    from { transform: translateY(-20px) rotate(-7deg); }
    to { transform: translateY(-22px) rotate(7deg); }
`;
// the delay differs per person so a crowd does not move in lockstep
const moodCss = ({ mood, seed }: { mood?: string; seed: number }) => {
    const delay = `animation-delay: var(--delay);`;
    switch (mood) {
        case "bored":
            return css`
                transform-origin: 50% 100%;
                animation: ${sway} 2.6s ease-in-out infinite alternate;
                ${delay}
            `;
        case "impatient":
            return css`
                animation: ${tap} 0.6s ease-in-out infinite;
                ${delay}
            `;
        case "annoyed":
            return css`
                animation: ${pace} 2.2s ease-in-out infinite alternate;
                ${delay}
            `;
        case "angry":
            return css`
                animation: ${shake} 0.14s linear infinite alternate;
                ${delay}
            `;
        case "lifted":
            // dangling in the air by the scruff of the neck
            return css`
                transform-origin: 50% 0;
                animation: ${swing} 0.5s ease-in-out infinite alternate;
                z-index: ${PERSON.lifted};
            `;
        case "surprised":
            return css`
                animation: ${startle} 0.7s ease-out 1;
            `;
        case "curious":
            return css`
                transform-origin: 50% 100%;
                animation: ${tilt} 1.6s ease-in-out 1;
            `;
        case "confused":
            return css`
                transform-origin: 50% 100%;
                animation: ${tiltBack} 1.6s ease-in-out 1;
            `;
        case "playful":
        case "flattered":
            return css`
                transform-origin: 50% 100%;
                animation: ${wiggle} 1s ease-in-out 2;
            `;
        case "amused":
            return css`
                animation: ${laugh} 0.22s ease-in-out infinite alternate;
            `;
        case "panic":
        case "crying":
            return css`
                transform-origin: 50% 100%;
                animation: ${panicJump} 0.46s ease-out infinite;
                ${delay}
            `;
        case "dizzy":
            return css`
                transform-origin: 50% 100%;
                animation: ${dizzy} 0.9s ease-in-out 2;
            `;
        case "irritated":
            return css`
                animation: ${tap} 0.5s ease-in-out infinite;
            `;
        case "unamused":
        case "eyeroll":
            return css`
                transform-origin: 50% 100%;
                animation: ${sway} 1.4s ease-in-out 2 alternate;
            `;
        case "disappointed":
            return css`
                transform-origin: 50% 100%;
                transform: scaleY(0.93) rotate(-5deg);
            `;
        case "frustrated":
            return css`
                animation: ${stomp} 0.7s ease-in-out infinite;
                ${delay}
            `;
        case "cheered":
            return css`
                animation: ${hop} 0.5s ease-out 2;
            `;
        case "scolding":
            return css`
                animation: ${tap} 0.35s ease-in-out 4;
            `;
        case "cursing":
            return css`
                animation: ${shake} 0.1s linear infinite alternate;
            `;
        case "furious":
            return css`
                transform-origin: 50% 100%;
                animation: ${rage} 0.55s linear infinite;
                ${delay}
            `;
        case "hopeful":
            return css`
                transform-origin: 50% 100%;
                animation: ${lean} 0.9s ease-in-out infinite alternate;
                ${delay}
            `;
        case "chatting":
            return css`
                animation: ${chat} 1s ease-in-out infinite;
                ${delay}
            `;
        case "relieved":
            return css`
                transform-origin: 50% 100%;
                animation: ${sigh} 2s ease-in-out 1;
            `;
        case "sleepy":
            return css`
                transform-origin: 50% 100%;
                animation: ${doze} 2.4s ease-in-out infinite alternate;
                ${delay}
            `;
        case "happy":
            return css`
                animation: ${hop} 0.5s ease-out 2;
                ${delay}
            `;
        default:
            return "";
    }
};

// ---- stairs ------------------------------------------------------------
// The stairs run along the left wall of the left lobby, one flight per floor,
// zig-zagging: even floors lean "/", odd floors "\\".
export const STAIR_X = 4;
/** the width of a flight of stairs, px: on a phone it shrinks with every car (the lobbies get smaller), in step with the shafts */
export const stairW = (): number =>
    typeof window !== "undefined" && window.innerWidth <= 820 ? 40 - 4 * (Math.min(4, Math.max(1, fleet.cars)) - 1) : 40; // 40 with one car, 28 with four

// the engineer steps off the stairs and walks to the elevator before he works
const walkToLift = keyframes`
    from { left: var(--from); }
    to { left: var(--to); }
`;
// where a flight starts at its bottom (frac 0): left end on even floors
const flightStartX = (floor: number) =>
    floor % 2 === 0 ? STAIR_X : STAIR_X + stairW();

// The jump over the railing: from the top of the flight on the first floor (the railing is at its end) down to the lobby.
// On the first floor the figure climbs onto the rail and falls out of the bottom of the floor; on the ground floor it falls in from the top,
// squashes, wobbles dizzily and walks out. (The floors cut off what is outside of them, so the two halves fit together.)
// The two halves are one fall: the floor sets --fh, the distance from the floor line of this floor to the floor line of the one below.
// On the first floor he falls until he is wholly below the line (46 px: taller than he is); on the ground floor he comes in from exactly that
// height, at about the same speed. So the figure never disappears and reappears: it is the same fall, seen through two floors.
const FALL_PX = 46;
const jumpOff = keyframes`
    0% { transform: translate(0, 0) rotate(0); animation-timing-function: ease-out; }
    24% { transform: translate(4px, -10px) rotate(4deg); animation-timing-function: ease-in-out; }
    42% { transform: translate(9px, -12px) rotate(10deg); animation-timing-function: ease-in; }
    100% { transform: translate(16px, ${FALL_PX}px) rotate(40deg); }
`;
const landFall = keyframes`
    0% { transform: translate(0, calc(${FALL_PX}px - var(--fh, 90px))) rotate(40deg); animation-timing-function: linear; }
    22% { transform: translate(0, 0) rotate(0); }
    34% { transform: translate(0, 0) scale(1.15, 0.72); }
    50% { transform: translate(0, 0) scale(0.97, 1.04); }
    100% { transform: translate(0, 0) scale(1); }
`;
// Power cut, doors open: out of the car and across the lobby to the stairs, starting exactly where the rider stood in the car.
const runTo = keyframes`
    from { left: var(--from); }
    to { left: var(--to); }
`;
// ---- coffee ------------------------------------------------------------
// The coffee corner stands at the far right end of the right lobby. People
// from the left lobby cross the shafts to get there.
const COFFEE_X = 30; // px from the right wall
// px from the right wall: the wall outlet, a little before the coffee corner (on a phone closer to the wall: the window is near)
export const socketX = () => (typeof window !== "undefined" && window.innerWidth <= 820 ? 48 : 74);
// the guest of the queue who opens a window: steps out of line (a third of the time), stands at the window looking at the sky, comes back to his place
const windowErrand = keyframes`
    0% { left: var(--ea); }
    33% { left: var(--eb); }
    70% { left: var(--eb); }
    100% { left: var(--ea); }
`;
// ---- where a person stands -------------------------------------------------
// Everything that changes from person to person (the place in the line, the car, the seat, how many cars are to the right...) is set inline
// on the element; the stylesheet only knows the fixed rules of every state (data-ls). A styled component that turned those numbers into CSS
// minted a new class for every new combination, and every new class is a stylesheet insertion that makes the browser work out the styles of
// the whole page again: the game got slower the longer it ran.
type PlaceProps = {
    lifeState: string;
    index: number;
    carWidth: string;
    carId: number | null;
    placeInCar: number | null;
    row?: number;
    depth?: number;
    fromCar?: number;
    carsToRight: number;
    mood?: string;
    seed: number;
    side: string;
    kind?: string;
    speaking?: number; // the layer of the bubble: the last to speak is on top
    dog?: boolean; // the dog walker (his dog must stay in sight)
    // true for the first moment of someone who has just come in from outside
    arriving?: boolean;
    // on the stairs: how far along the current flight (0..1) and which way
    // the flight leans (alternates with every floor)
    frac?: number;
    flip?: boolean;
    // the floor this person is on (to find the stairs entrance)
    atFloor?: number;
    // a guest of the queue who has gone to the window: how many seconds the walk lasts (--ea his place, --eb the window, set inline)
    errand?: number;
};

type PlaceStyle = React.CSSProperties & { [cssVar: string]: string | number | undefined };

const COFFEE_STATES = ["to-coffee", "at-coffee", "to-charge", "at-charge"];

/** the inline part of a person's place: left (and the variables the walks animate between), the layer, the walk-in from the outer wall */
export const placeStyle = (p: PlaceProps): PlaceStyle => {
    const { lifeState, carId, placeInCar, carsToRight, side, flip, atFloor, speaking, depth, fromCar } = p;
    const st: PlaceStyle = {};
    // the layer, in the order the rules used to override one another: the speaker on top, the lifted one, the dog walker,
    // then the cabin (the later somebody boarded, the more in front), and the engineer in front of the car he repairs
    let z = speaking || BUILDING.people;
    if (p.mood === "lifted") {
        z = BUILDING.lifted;
    }
    if (p.dog) {
        z = BUILDING.dogWalker;
    }
    if (lifeState === "get-into-car" || lifeState === "kill" || (lifeState === "in-car" && !speaking)) {
        z = (lifeState === "in-car" ? CABIN.riders : BUILDING.boarding) + (depth || 0);
    }
    if (lifeState === "repair") {
        z = BUILDING.repairing;
    }
    st.zIndex = z;
    const cw = carW();
    const sl = slot();
    const sw = stairW();
    const fx = flightStartX(atFloor || 0);
    // people line next to the shafts: left side stands left of them (the first in line closest to the doors), right side stands right of them
    const inLine = side === "right" ? "calc(10px + var(--spot15))" : "calc(100% - 24px - var(--spot15))";
    // seen from the right column the cars are to the left of its origin
    const fromRightToCar = `${-carsToRight * cw + 1 + CAR_PAD + sl * (placeInCar || 0)}px`;
    // the spot where the walk to the stairs ends (from the right lobby it is on the other side of the shafts)
    const atStairs = side === "right" ? `calc(-100% - ${carsToRight * cw}px + ${fx}px)` : `${fx}px`;
    if (COFFEE_STATES.includes(lifeState)) {
        const charge = lifeState === "to-charge" || lifeState === "at-charge";
        if (charge && socketSide.left) {
            // the socket is in the left lobby: the left lobby's people stand by it, the right lobby's cross the shafts to it
            const xl = SOCKET_LEFT - 24;
            st.left = side === "left" ? `${xl}px` : `calc(-100% - ${carsToRight * cw}px + ${xl}px)`;
        } else {
            // at the outlet the guest stands just left of it, so that the cable hangs between the two
            const x = charge ? `calc(100% - ${socketX() + 24}px)` : `calc(100% - ${COFFEE_X}px - var(--spot12))`;
            st.left = side === "right" ? x : `calc(100% + ${carsToRight * cw}px + ${x})`;
        }
    } else if (lifeState === "from-coffee" || lifeState === "from-charge") {
        st.left = inLine;
    } else if (lifeState === "wait-for-car" && p.arriving && fromCar !== undefined) {
        // he got out of a car into this line (the sleepwalker on the wrong floor): the first frame stands him in the car's doors, then he walks to the line
        st.left = side === "right" ? fromRightToCar : `calc(100% + ${4 + CAR_PAD}px + ${cw}px * ${fromCar} + ${sl}px * ${placeInCar || 0})`;
        st.marginLeft = "0px";
        st.opacity = 1;
    } else if (lifeState === "wait-for-car") {
        st.left = inLine;
        // new arrivals walk in from the edge of the building: they start just inside the outer wall, never behind it
        st.marginLeft = p.arriving ? (side === "right" ? "calc(100% - 26px - var(--spot15))" : "calc(-100% + 28px + var(--spot15))") : "0px";
        st.opacity = p.arriving ? 0 : 1;
    } else if (lifeState === "repair") {
        // he came by the stairs: he walks from them; he came up in a free car: he steps out of that car's doors and walks from there
        const half = Math.max(0, (cw - sl) / 2);
        st["--from"] = fromCar === undefined ? `${flip ? STAIR_X + sw : STAIR_X}px` : `calc(100% + ${4 + CAR_PAD}px + ${cw}px * ${fromCar} + ${half}px)`;
        st["--to"] = `calc(100% + ${4 + CAR_PAD}px + ${cw}px * ${carId || 0} + ${half}px)`;
        st.left = "var(--to)";
    } else if (lifeState === "give-up" || lifeState === "jump") {
        // walking from the line to the foot of the stairs (and the jump starts where that walk ended)
        st.left = atStairs;
    } else if (lifeState === "flee") {
        st["--from"] = `calc(100% + ${4 + CAR_PAD}px + ${cw}px * ${carId || 0} + ${sl}px * ${placeInCar || 0})`;
        st["--to"] = `${fx}px`;
        st.left = "var(--from)";
    } else if (lifeState === "landing") {
        st["--exit-from"] = `${STAIR_X + sw + 16}px`;
        st["--exit-to"] = `calc(${STAIR_X + sw + 22}px + var(--spot14))`;
        st["--exit-drift"] = `calc(-${STAIR_X + sw + 30}px - var(--spot14))`;
        st.left = "var(--exit-from)";
    } else if (lifeState === "exiting-stairs") {
        // arrived on foot: step off the stairs and wander into the lobby
        st["--exit-from"] = `${flip ? STAIR_X + sw : STAIR_X}px`;
        st["--exit-to"] = `calc(${STAIR_X + sw + 16}px + var(--spot14))`;
        st["--exit-drift"] = `calc(-${STAIR_X + sw + 26}px - var(--spot14))`;
        st.left = "var(--exit-from)";
    } else if (lifeState === "get-into-car" || lifeState === "kill") {
        // a place that is not known yet (no car or no seat) leaves the left as it was, as the old rule did (its calc was not valid then)
        if (side === "right") {
            st.left = fromRightToCar;
        } else if (carId !== null && placeInCar !== null) {
            st.left = `calc(100% + ${4 + CAR_PAD}px + ${p.carWidth} * ${carId} + ${sl}px * ${placeInCar})`;
        }
    } else if (lifeState === "in-car") {
        if (placeInCar !== null) {
            st.left = `calc(${CAR_PAD}px + ${sl}px * ${placeInCar})`;
        }
    } else if (lifeState === "exiting") {
        // starts exactly where the passenger stood in the car (so nothing jumps), steps out through the open door and wanders off to one side
        if (side === "right") {
            st["--exit-from"] = fromRightToCar;
            st["--exit-to"] = "calc(10px + var(--spot14))";
            st["--exit-drift"] = "calc(100% - 20px)";
        } else {
            st["--exit-from"] = `calc(100% + ${4 + CAR_PAD}px + ${cw}px * ${carId || 0} + ${sl}px * ${placeInCar || 0})`;
            st["--exit-to"] = "calc(100% - 24px - var(--spot14))";
            st["--exit-drift"] = "calc(-100% + 20px)";
        }
        st.left = "var(--exit-from)";
    }
    if (p.errand) {
        st["--er"] = `${p.errand}s`;
    }
    return st;
};

// the fixed rules of every state (later rules win, as the order of the old rules did)
const PersonBox = styled.div`
    position: absolute;
    bottom: 0;
    width: 10px;
    touch-action: none;
    cursor: grab;
    user-select: none;
    transition: 0.5s;
    &[data-lifted] {
        cursor: grabbing;
    }
    &[data-ls="to-coffee"],
    &[data-ls="to-charge"],
    &[data-ls="from-coffee"],
    &[data-ls="from-charge"] {
        transition: left 2.6s ease-in-out;
    }
    &[data-ls="at-coffee"],
    &[data-ls="at-charge"] {
        transition: left 0.2s ease-in-out;
    }
    &[data-ls="repair"] {
        transition: none;
        animation: ${walkToLift} 2.6s ease-in-out;
    }
    &[data-ls="give-up"] {
        transition: left 1.8s ease-in-out;
    }
    &[data-ls="give-up"][data-side="right"] {
        transition: left 4.2s ease-in-out;
    }
    /* power cut, doors open: out of the car and across the lobby to the stairs, starting exactly where the rider stood in the car */
    &[data-ls="flee"] {
        transition: none;
        animation: ${runTo} 3.8s ease-in-out forwards;
    }
    &[data-ls="jump"] {
        transform-origin: 50% 100%;
        transition: none;
        animation: ${jumpOff} 0.9s ease-in forwards;
    }
    &[data-ls="landing"] {
        transform-origin: 50% 100%;
        transition: none;
        animation: ${landFall} 0.9s ease-in both, ${dizzy} 0.9s ease-in-out 0.9s 2, ${walkAway} 5s linear 2.7s forwards;
    }
    /* on a flight: left / bottom are set inline (see StickMan), they change every frame */
    &[data-ls="stairs"] {
        transition: none;
    }
    &[data-ls="exiting-stairs"],
    &[data-ls="exiting"] {
        transition: none;
        animation: ${walkAway} 5s linear forwards;
    }
    /* the ones at the back of a crowded cabin stand higher: 5 px, the very last (four people) 10 px */
    &[data-ls="get-into-car"][data-row="1"],
    &[data-ls="kill"][data-row="1"],
    &[data-ls="in-car"][data-row="1"] {
        bottom: 5px;
    }
    &[data-ls="get-into-car"][data-row="2"],
    &[data-ls="kill"][data-row="2"],
    &[data-ls="in-car"][data-row="2"] {
        bottom: 10px;
    }
    /* in front of the shaft the one who takes a place at the back of the cabin already floats (a little late: first he walks in) */
    &[data-ls="get-into-car"][data-row],
    &[data-ls="kill"][data-row] {
        transition: 0.5s, bottom 0.4s ease-out 0.3s;
    }
    &[data-ls="kill"] {
        display: none;
    }
    &[data-ls="get-off-car"] {
        background-color: green;
    }
    &[data-ls="wait-for-car"] {
        transition: left 0.5s, margin-left 1.8s linear, opacity 0.5s;
    }
    &[data-errand] {
        animation: ${windowErrand} var(--er) ease-in-out both;
    }
    /* the hover beats every state (it did: it was the more specific rule) */
    &&:hover {
        bottom: 1px;
    }
`;

type ContainerProps = PlaceProps & Omit<React.HTMLAttributes<HTMLDivElement>, keyof PlaceProps> & { [data: string]: unknown };

export const Container: React.FC<ContainerProps> = ({
    lifeState,
    index,
    carWidth,
    carId,
    placeInCar,
    row,
    depth,
    fromCar,
    carsToRight,
    mood,
    seed,
    side,
    kind,
    speaking,
    dog,
    arriving,
    frac,
    flip,
    atFloor,
    errand,
    style,
    children,
    ...rest
}) => {
    const place = placeStyle({ lifeState, index, carWidth, carId, placeInCar, row, depth, fromCar, carsToRight, mood, seed, side, kind, speaking, dog, arriving, frac, flip, atFloor, errand });
    return (
        <PersonBox
            {...rest}
            data-ls={lifeState}
            data-side={side}
            data-row={row ? row : undefined}
            data-lifted={mood === "lifted" ? "" : undefined}
            data-errand={errand ? "" : undefined}
            style={{ ...place, ...style }}
        >
            {children}
        </PersonBox>
    );
};

// The body language (swaying, tapping, shaking) is on this wrapper, not on the container:
// whatever stands above the head (the speech bubble) must stay still, or it cannot be read.
export const MoodBody = styled.div<{ mood?: string; seed: number }>`
    position: relative;
    ${props => moodCss({ mood: props.mood, seed: props.seed })}
`;

// the head is a face: it shows what the person feels
// the music lover nods to the beat: two nods tilting to the right, then two to the left (the headphones and notes go with the head)
const headNod = keyframes`
    /* four even nods in a bar of 2.2 s (every 550 ms, on the beats of the music, see useSoundDirector): the head dips deep on the kicks (1 and 3)
       and a little on the claps (2 and 4), to the right in the first half of the bar and to the left in the second */
    0% { transform: rotate(2deg) translateY(0) scale(1.3); }
    12% { transform: rotate(12deg) translateY(2px) scale(1.3); }
    25% { transform: rotate(3deg) translateY(0) scale(1.3); }
    37% { transform: rotate(7deg) translateY(1px) scale(1.3); }
    50% { transform: rotate(0deg) translateY(0) scale(1.3); }
    62% { transform: rotate(-12deg) translateY(2px) scale(1.3); }
    75% { transform: rotate(-3deg) translateY(0) scale(1.3); }
    87% { transform: rotate(-7deg) translateY(1px) scale(1.3); }
    100% { transform: rotate(2deg) translateY(0) scale(1.3); }
`;
// laughing: the head jumps up and down
const headLaugh = keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2.5px); }
`;
// yawning: the head swells as the mouth opens wide, holds, then shrinks back
const headYawn = keyframes`
    0%, 100% { transform: scale(1); }
    30%, 65% { transform: scale(1.8) translateY(-1px); }
`;
// a yawn in the game has a sound of two parts, and the head follows it: it grows for the whole breath in, and shrinks for the whole breath out
const yawnIn = keyframes`
    from { transform: scale(1); }
    to { transform: scale(1.8) translateY(-1px); }
`;
const yawnOut = keyframes`
    from { transform: scale(1.8) translateY(-1px); }
    to { transform: scale(1); }
`;
// sneezing: the head swells while he draws breath (headWind, the last 0.6 s before the sneeze), and at the moment the face changes and the
// "choo" is heard it shrinks fast, bounces back a little too big and settles (headSneeze, the 1 s of the sneeze itself)
const headWind = keyframes`
    from { transform: scale(1); }
    to { transform: scale(1.8); }
`;
const headSneeze = keyframes`
    0% { transform: scale(1.8); }
    14% { transform: scale(0.78); }
    38% { transform: scale(1.15); }
    62%, 100% { transform: scale(1); }
`;
export const StickManHead = styled.div<{ nod?: boolean; laugh?: boolean; yawn?: boolean | { a: number; b: number; skip?: number }; sneeze?: boolean; wind?: boolean }>`
    ${props => (props.laugh ? css`animation: ${headLaugh} 0.28s ease-in-out infinite;` : "")}
    ${props =>
        props.yawn === true
            ? css`animation: ${headYawn} 2.6s ease-in-out infinite; transform-origin: 50% 100%;` /* the pictures of the catalog, which are silent */
            : props.yawn
            ? css`animation: ${yawnIn} ${props.yawn.a}s ease-in-out ${-(props.yawn.skip || 0)}s, ${yawnOut} ${props.yawn.b}s ease-in-out ${props.yawn.a - (props.yawn.skip || 0)}s forwards; transform-origin: 50% 100%;`
            : ""}
    ${props => (props.wind ? css`animation: ${headWind} 0.6s ease-in both; transform-origin: 50% 100%;` : "")}
    ${props => (props.sneeze ? css`animation: ${headSneeze} 1s ease-out both; transform-origin: 50% 100%;` : "")}
    ${props => (props.nod ? css`animation: ${headNod} 2.2s ease-in-out infinite; transform-origin: 50% 100%;` : "")}
    position: relative;
    width: 14px;
    height: 12px;
    margin-left: -2px;
    font-size: 12px;
    line-height: 12px;
    text-align: center;
    white-space: nowrap;
    /* the emoji is wider than the box and sticks out to the right: pulling it 1px back centres the face under the hat, which is centered on the box */
    text-indent: -1px;
    user-select: none;
    /* every head is 38% bigger (20%, and then 15% more): the drawn emoji grows upwards from the neck and the box (the layout) stays the same */
    /* isolation + z-index -1: the face is drawn BEHIND everything that is put on the head (the hats, caps, headphones, the lamp) and in front of nothing */
    isolation: isolate;
    img.emo {
        position: relative;
        z-index: ${PERSON.face};
        transform: scale(1.38);
        transform-origin: 50% 75%;
    }
    /* what a person holds (the briefcase, the camera...) is not a head: its size stays as it was */
    [data-prop] img.emo {
        z-index: auto;
        transform: none;
    }
`;

// (the glow is a layer of its own that fades in and out: animating a box-shadow itself repaints the person on every frame, for as long as he looks at the phone)
const phoneGlow = keyframes`
    from { opacity: 0.25; }
    to { opacity: 1; }
`;
// the phone in the hands, in front of the chest, turned about 45 degrees (the screen faces the face)
export const PhoneHeld = styled.i<{ left: boolean }>`
    position: absolute;
    top: 14px;
    ${props => (props.left ? "left: -4px;" : "left: 10px;")}
    width: 5px;
    height: 9px;
    border-radius: 1px;
    box-sizing: border-box;
    border: 1px solid #1c1f26;
    background: linear-gradient(#bfe6ff, #7fb8e0);
    transform: rotate(${props => (props.left ? -45 : 45)}deg);
    pointer-events: none;
    &::after {
        content: "";
        position: absolute;
        inset: -1px;
        border-radius: 1px;
        box-shadow: 0 0 6px rgba(160, 220, 255, 0.95);
        animation: ${phoneGlow} 0.9s ease-in-out infinite alternate;
    }
`;

// the shopping: two bags held in front of the body, one on each side, inside the outline of the body (10 px)
export const ShoppingBags = styled.i`
    position: absolute;
    left: 0;
    top: 19px;
    width: 10px;
    height: 9px;
    z-index: ${PERSON.worn};
    pointer-events: none;
    &::before,
    &::after {
        content: "";
        position: absolute;
        top: 0;
        width: 4px;
        height: 8px;
        box-sizing: border-box;
        background: #c28a54;
        border-top: 2px solid #8d5f33;
    }
    &::before {
        left: 0;
    }
    &::after {
        right: 0;
        background: #d7b35a;
        border-top-color: #9a7a22;
    }
`;

// the painter: a bucket in one hand, a brush in the other
export const PaintKit = styled.i`
    position: absolute;
    left: -6px;
    top: 20px;
    width: 18px;
    height: 12px;
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 3px;
        width: 7px;
        height: 7px;
        box-sizing: border-box;
        background: #8c939c;
        border-top: 2px solid #d32f2f;
        border-radius: 0 0 2px 2px;
    }
    &::after {
        content: "";
        position: absolute;
        right: 1px;
        top: 0;
        width: 3px;
        height: 11px;
        background: linear-gradient(#d32f2f 0 4px, #b08a4a 4px);
        transform: rotate(18deg);
    }
`;

export const StickManStyled = styled.div<{ color: string }>`
    width: 10px;
    height: 35px;
    &::before,
    &::after {
        content: "";
        width: 100%;
        height: 23px;
        display: block;
        border-radius: 5px 5px 0 0;
        border: 1px solid ${INK};
    }
    &::before {
        position: absolute;
        background-color: ${props => props.color};
        bottom: 0;
    }
    &::after {
        background-color: #555;
        margin-top: 2px;
    }
`;


// the face / feeling shown above somebody's head
// everything above a head stands in one column, so nothing covers anything:
// from the head up: patience bar, mood symbol, speech bubble
export const Above = styled.div`
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 1px;
    margin-bottom: 1px;
    pointer-events: none;
`;

export const MoodBubble = styled.span`
    font-size: 11px;
    line-height: 1;
    white-space: nowrap;
    pointer-events: none;
`;


const bob = keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2px); }
`;

// the body bobs while its owner is still walking in
export const Walk = styled.div<{ walking: boolean; climbing?: boolean }>`
    ${props =>
        props.climbing
            ? css`
                  animation: ${bob} 0.5s ease-in-out infinite;
              `
            : props.walking
            ? css`
                  animation: ${bob} 0.32s ease-in-out 6;
              `
            : ""}
`;


const pop = keyframes`
    from { transform: scale(0.4); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
`;

// a speech bubble above somebody's head
export const Say = styled.span<{ long?: boolean }>`
    padding: 1px 4px;
    border-radius: 6px;
    background: #fff;
    color: #222;
    font-size: 8px;
    line-height: 1.2;
    font-weight: 700;
    white-space: ${props => (props.long ? "normal" : "nowrap")};
    ${props => (props.long ? "width: max-content; max-width: 54px; text-align: center;" : "")}
    z-index: ${PERSON.speech};
    pointer-events: none;
    /* the edge is the color of the owner, more intense (see sayOrder) */
    border: 2px solid var(--say-edge, #8a8a8a);
    padding: 0 2px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
    animation: ${pop} 0.25s ease-out;
    /* the layout (sayLayout) lifts a bubble that would be covered by another one */
    position: relative;
    top: calc(var(--say-lift, 0px) * -1);
    transition: top 0.25s ease-out;
`;

// patience left, and how many kind words this person would still accept
export const PatienceBox = styled.div`
    position: relative;
    width: 18px;
    pointer-events: none;
    /* the bar is half as tall (2px) and faint; it sits just above the tallest hats (top hat, party hat: about 7px over the head), bubbles above move up with it */
    margin-bottom: 6px;
    opacity: 0.6;
`;

const blink = keyframes`
    from { opacity: 1; }
    to { opacity: 0.35; }
`;

export const PatienceBar = styled.div<{ nearEnd: boolean }>`
    height: 2px;
    border-radius: 1px;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55);
    transition: width 0.5s ease-out, background 0.5s;
    ${props =>
        props.nearEnd
            ? css`
                  animation: ${blink} 0.6s ease-in-out infinite alternate;
              `
            : ""}
`;

// kind words this person would still accept: a number next to the bar
// (nothing at all when there are none left)
export const Cheers = styled.span`
    position: absolute;
    left: 100%;
    top: -3px;
    margin-left: 2px;
    font-size: 9px;
    line-height: 1;
    font-weight: 800;
    text-shadow: 0 0 2px #000, 0 0 2px #000;
`;

const steam = keyframes`
    0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
    30% { opacity: 0.8; }
    100% { transform: translate(2px, -11px) scale(1.2); opacity: 0; }
`;

const sip = keyframes`
    0%, 55%, 100% { transform: rotate(0deg); }
    70%, 85% { transform: rotate(-28deg) translate(-1px, -1px); }
`;
// a coffee cup in the hand of somebody on a coffee break, with steam rising
export const Cup = styled.div`
    position: absolute;
    /* raised to the face: the hand holds it right beside the mouth and tilts it for a sip */
    left: 11px;
    top: 5px;
    z-index: ${PERSON.inFront};
    transform-origin: 50% 100%;
    animation: ${sip} 2s ease-in-out infinite;
    width: 6px;
    height: 5px;
    background: #f2efe4;
    border-radius: 0 0 3px 3px;
    border-top: 1px solid #7a4a22;
    pointer-events: none;
    /* the handle */
    &::after {
        content: "";
        position: absolute;
        right: -3px;
        top: 0;
        width: 3px;
        height: 3px;
        border: 1px solid #f2efe4;
        border-left: 0;
        border-radius: 0 3px 3px 0;
    }
    i {
        position: absolute;
        bottom: 5px;
        width: 2px;
        height: 4px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.75);
        animation: ${steam} 1.8s ease-out infinite;
    }
    i:nth-child(1) { left: 0; }
    i:nth-child(2) { left: 2px; animation-delay: 0.6s; }
    i:nth-child(3) { left: 4px; animation-delay: 1.2s; }
`;

// the wall outlet in the lobby: a small plate with two holes and, when somebody charges there, a pilot light
export const Socket = styled.div`
    position: absolute;
    ${() => (socketSide.left ? `left: ${SOCKET_LEFT}px;` : `right: ${socketX()}px;`)}
    bottom: 4px;
    width: 6px;
    height: 8px;
    box-sizing: border-box;
    background: #e9e6dc;
    border: 1px solid #8a8678;
    border-radius: 1px;
    pointer-events: none;
    z-index: ${BUILDING.wall};
    &::before,
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        width: 2px;
        height: 1px;
        background: #3a3a3a;
    }
    &::before { top: 1px; }
    &::after { top: 4px; }
    /* seven looks, one per floor: 0 cream plate, 1 white with round holes, 2 dark bakelite, 3 gray metal, 4 round, 5 double, 6 raised with an earth pin */
    &[data-v="1"] { background: #f6f5f0; border-color: #a9a79c; }
    &[data-v="1"]::before, &[data-v="1"]::after { height: 2px; width: 2px; left: 1.5px; border-radius: 50%; }
    &[data-v="2"] { background: #5b4a3d; border-color: #3a2e25; }
    &[data-v="2"]::before, &[data-v="2"]::after { background: #d9cfc0; }
    &[data-v="3"] { background: #b9bec3; border-color: #7b8187; }
    &[data-v="4"] { width: 8px; height: 8px; border-radius: 50%; background: #efece2; }
    &[data-v="4"]::before, &[data-v="4"]::after { top: 3px; left: 1px; width: 1px; height: 2px; }
    &[data-v="4"]::after { left: 4px; }
    &[data-v="5"] { height: 13px; }
    &[data-v="5"]::before { box-shadow: 0 5px 0 #3a3a3a; }
    &[data-v="6"] { background: #e2dccb; border-color: #7e786a; box-shadow: 1px 1px 0 rgba(0, 0, 0, 0.28); }
    &[data-v="6"]::after { top: 4px; left: 2px; width: 1px; height: 2px; box-shadow: 0 -3px 0 0 #3a3a3a; }
`;

// the current flows from the socket along the sagging cable into the phone
const cableFlash = keyframes`
    0% { left: 16px; top: 5px; opacity: 0; }
    8% { left: 15px; top: 6.1px; opacity: 1; }
    25% { left: 13px; top: 6.7px; }
    50% { left: 10px; top: 7px; }
    75% { left: 7px; top: 6.7px; }
    92% { left: 5px; top: 6.1px; opacity: 1; }
    100% { left: 4px; top: 5px; opacity: 0; }
`;
// a phone in the hand of somebody who charges it (the same phone as PhoneHeld), and the cable to the wall outlet (the socket itself is drawn by the floor)
export const ChargePhone = styled.div`
    position: absolute;
    left: 10px;
    bottom: 8px;
    width: 5px;
    height: 9px;
    pointer-events: none;
    z-index: ${PERSON.inFront};
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        width: 5px;
        height: 9px;
        box-sizing: border-box;
        border: 1px solid #1c1f26;
        border-radius: 1px;
        background: linear-gradient(#bfe6ff, #7fb8e0);
        transform: rotate(45deg);
        animation: ${phoneGlow} 0.9s ease-in-out infinite alternate;
    }
    /* the flash on the cable */
    &::after {
        content: "";
        position: absolute;
        width: 2px;
        height: 2px;
        margin: -1px 0 0 -1px;
        border-radius: 50%;
        background: #fff6b0;
        box-shadow: 0 0 2px #ffd24a;
        animation: ${cableFlash} 1.1s linear infinite;
    }
    /* the cable: sags between the phone and the socket (10 px to the right) */
    i {
        position: absolute;
        left: 4px;
        top: 2px;
        width: 12px;
        height: 6px;
        box-sizing: border-box;
        border-bottom: 2px solid #e4e4e4;
        border-radius: 0 0 60% 60%;
    }
`;

// the parent rocks the stroller back and forth (moves its left edge, so the mirrored stroller going left rocks the same)
const pramRock = keyframes`
    0%, 100% { left: 11px; }
    50% { left: 8px; }
`;
// what some people bring along: a wheelchair, a stroller, a cart
export const Gear = styled.div<{ kind: string; faceLeft?: boolean }>`
    position: absolute;
    pointer-events: none;
    z-index: ${PERSON.worn};
    /* mirrored around the person when he goes to the left */
    ${props =>
        props.faceLeft && props.kind === "wheelchair"
            ? "transform: scaleX(-1); transform-origin: 9px 50%;"
            : props.faceLeft && props.kind === "stroller"
            ? "transform: scaleX(-1); transform-origin: -6px 50%;"
            : ""}
    ${props =>
        props.kind === "wheelchair"
            ? css`
                  /* a wheelchair: a big wheel, the seat with a backrest, a caster
                     and a footrest, outlined so it reads on any wall color */
                  box-sizing: border-box;
                  left: -4px;
                  bottom: -1px;
                  width: 16px;
                  height: 16px;
                  border: 2px solid #d5dce2;
                  border-radius: 50%;
                  background: radial-gradient(circle, #d5dce2 0 1px, transparent 1.5px);
                  filter: drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);
                  /* the seat (bottom) and the backrest (left) */
                  &::before {
                      content: "";
                      position: absolute;
                      box-sizing: border-box;
                      left: 0;
                      top: -5px;
                      width: 14px;
                      height: 10px;
                      border-left: 2px solid #4b5560;
                      border-bottom: 2px solid #4b5560;
                  }
                  /* the front caster and the footrest */
                  &::after {
                      content: "";
                      position: absolute;
                      box-sizing: border-box;
                      left: 12px;
                      top: 8px;
                      width: 6px;
                      height: 6px;
                      border-radius: 50%;
                      border: 2px solid #d5dce2;
                      box-shadow: 0 -4px 0 -1px #4b5560;
                  }
              `
            : props.kind === "tech"
            ? css`
                  /* the toolbox */
                  left: 11px;
                  bottom: 2px;
                  width: 9px;
                  height: 6px;
                  background: #c0392b;
                  border: 1px solid #6e1f17;
                  &::before {
                      content: "";
                      position: absolute;
                      left: 2px;
                      top: -3px;
                      width: 3px;
                      height: 2px;
                      border: 1px solid #333;
                      border-bottom: 0;
                  }
              `
            : props.kind === "santa"
            ? css`
                  /* Santa's sack on his back: a round brown bag tied at the top with a cord, lumpy with presents (mirrored with him when he goes left) */
                  left: -10px;
                  bottom: 8px;
                  width: 13px;
                  height: 15px;
                  background: radial-gradient(circle at 35% 30%, #c9955a, #8c5f2e);
                  border: 1px solid #5c3d1f;
                  border-radius: 45% 45% 40% 40%;
                  transform-origin: 15px 50%;
                  ${props.faceLeft ? "transform: scaleX(-1);" : ""}
                  &::before {
                      content: "";
                      position: absolute;
                      left: 3px;
                      top: -4px;
                      width: 5px;
                      height: 5px;
                      border-radius: 50% 50% 0 0;
                      background: #8c5f2e;
                      border: 1px solid #5c3d1f;
                      border-bottom: 0;
                  }
                  &::after {
                      content: "";
                      position: absolute;
                      left: 2px;
                      top: 0;
                      width: 7px;
                      height: 2px;
                      background: #c8202a;
                      border-radius: 1px;
                  }
              `
            : props.kind === "elder"
            ? css`
                  /* a walking stick */
                  left: 12px;
                  bottom: 0;
                  width: 2px;
                  height: 15px;
                  background: #8b5a2b;
                  border-radius: 1px;
                  &::before {
                      content: "";
                      position: absolute;
                      left: -3px;
                      top: -1px;
                      width: 6px;
                      height: 4px;
                      border: 2px solid #8b5a2b;
                      border-bottom: 0;
                      border-radius: 4px 4px 0 0;
                  }
              `
            : props.kind === "kid"
            ? css`
                  /* the balloon is the OpenMoji emoji (the same file and the same warm filter as every emoji, see src/emoji.tsx), floating high above the heads of the people (nothing is drawn: no string, no lollipop) */
                  left: 4px;
                  bottom: 40px;
                  width: 22px;
                  height: 22px;
                  background: url("${emojiSrc("1f388")}") center / contain no-repeat;
                  filter: hue-rotate(-24deg) sepia(0.2) saturate(1.6) brightness(0.98);
                  transform: rotate(6deg);
                  transform-origin: bottom;
              `
            : props.kind === "stroller"
            ? css`
                  left: 11px;
                  animation: ${pramRock} 1.3s ease-in-out infinite;
                  bottom: 4px;
                  width: 12px;
                  height: 8px;
                  background: #e8a0b8;
                  border-radius: 0 0 6px 6px;
                  /* two wheels with light hubs, under the basket */
                  &::after {
                      content: "";
                      position: absolute;
                      left: 0;
                      bottom: -4px;
                      width: 12px;
                      height: 5px;
                      background: radial-gradient(circle, #e8eaee 0 0.8px, #26262c 1.1px 2.3px, transparent 2.6px) 0 0 / 5px 5px no-repeat,
                          radial-gradient(circle, #e8eaee 0 0.8px, #26262c 1.1px 2.3px, transparent 2.6px) 100% 0 / 5px 5px no-repeat;
                  }
                  &::before {
                      content: "";
                      position: absolute;
                      left: -1px;
                      top: -5px;
                      width: 7px;
                      height: 7px;
                      border-radius: 7px 7px 0 0;
                      background: #c97b97;
                  }
              `
            : css`
                  left: 11px;
                  bottom: 0;
                  width: 14px;
                  height: 13px;
                  background: #a8794a;
                  border: 1px solid #5c3d1f;
                  box-shadow: 0 3px 0 -1px #333;
                  &::before {
                      content: "";
                      position: absolute;
                      left: 2px;
                      top: 3px;
                      width: 8px;
                      height: 3px;
                      background: #f2efe4;
                  }
              `}
`;

// the ones who argue wear a flat cap (one red, one blue); the one who jumps over the railing a red headband
export const FlatCap = styled.i<{ tone: number; big?: boolean }>`
    position: absolute;
    margin-top: -3px; /* the head grew 38% upwards (crown at about y=-3.4) but the hats did not: 3px up covers the crown */
    left: ${props => (props.big ? 1 : 1.5)}px;
    top: ${props => (props.big ? -3 : -2)}px;
    width: ${props => (props.big ? 13 : 11)}px;
    height: ${props => (props.big ? 5 : 4)}px;
    border-radius: 6px 6px 0 0;
    background: ${props => ["#c0392b", "#2e86c1", "#f2b705", "#e8eef2", "#8d6e3f"][props.tone] || "#c0392b"};
    pointer-events: none;
    &::after {
        content: "";
        position: absolute;
        left: ${props => (props.big ? 6 : 5)}px;
        top: ${props => (props.big ? 4 : 3)}px;
        width: 8px;
        height: 2px;
        border-radius: 0 2px 2px 0;
        background: ${props => ["#8e281d", "#1b5a85", "#a37c00", "#aeb9c1", "#5d4627"][props.tone] || "#8e281d"};
    }
`;
// the courier: a parcel held in front of the chest
export const ParcelBox = styled.i`
    position: absolute;
    left: 0;
    top: 17px;
    width: 14px;
    height: 10px;
    box-sizing: border-box;
    background: #c9975a;
    border: 1px solid #8d6a38;
    pointer-events: none;
    z-index: ${PERSON.worn};
    &::after {
        content: "";
        position: absolute;
        left: 5px;
        top: 0;
        width: 2px;
        height: 100%;
        background: #f0e2c4;
    }
`;
// the guests of the office party: a striped cone with a pompom on the head, and a colorful bow tie
export const PartyHat = styled.i`
    position: absolute;
    margin-top: -3px; /* the head grew 38% upwards (crown at about y=-3.4) but the hats did not: 3px up covers the crown */
    left: 1px;
    top: -4px;
    width: 12px;
    height: 9px;
    background: radial-gradient(circle at 50% 1.5px, #4fc3f7 1.5px, transparent 2px);
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: 3px;
        top: 1.5px;
        width: 6px;
        height: 7px;
        background: repeating-linear-gradient(160deg, #e91e63 0 3px, #ffeb3b 3px 6px);
        clip-path: polygon(50% 0, 100% 100%, 0 100%);
    }
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        top: 19px;
        width: 12px;
        height: 5px;
        background: radial-gradient(circle at 25% 50%, #ff5252 45%, transparent 48%), radial-gradient(circle at 75% 50%, #4fc3f7 45%, transparent 48%);
    }
`;
// the cleaner in the elevator: a mop in one hand, the bucket in the other
export const CleanerKit = styled.i`
    position: absolute;
    left: -5px;
    top: 8px;
    width: 18px;
    height: 26px;
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: 12px;
        /* the pole starts below the chin (the head ends at 12 px of the figure = 4 px of this box): it must not cover the face */
        top: 7px;
        width: 8px;
        height: 17px;
        /* the pole, and the mop head at its foot (kept inside the box: nothing hangs below the floor) */
        background: linear-gradient(#b08a4a, #b08a4a) 50% 0 / 2px 14px no-repeat, linear-gradient(#cfd6dc, #cfd6dc) 0 100% / 8px 3px no-repeat;
    }
    &::after {
        content: "";
        position: absolute;
        left: 0;
        top: 17px;
        width: 8px;
        height: 8px;
        background: linear-gradient(#6fb6e8 0 2px, #8c939c 2px);
        clip-path: polygon(0 0, 100% 0, 85% 100%, 15% 100%);
    }
`;

// the engineer's hard hat
export const Hat = styled.i`
    position: absolute;
    margin-top: -3px; /* the head grew 38% upwards (crown at about y=-3.4) but the hats did not: 3px up covers the crown */
    left: 1.5px;
    top: -2px;
    width: 11px;
    height: 5px;
    border-radius: 6px 6px 0 0;
    background: #ffd21f;
    border-bottom: 1px solid #b38f00;
    pointer-events: none;
`;

// the concierge's hat from level 2: black and low, a short cylinder with a narrow brim (sits low: the patience bar stays visible)
export const ConciergeHat = styled.i`
    position: absolute;
    left: 2px;
    top: 0;
    width: 10px;
    height: 2px;
    border-radius: 1px;
    background: #111;
    pointer-events: none;
    &::before {
        content: "";
        position: absolute;
        left: 1.5px;
        top: -4px;
        width: 7px;
        height: 5px;
        border-radius: 1px 1px 0 0;
        background: #1a1a1a;
        border-bottom: 1px solid #555;
    }
`;

// Headgear of the people of the surprises: each role has its own, so that nobody is taken for an ordinary guest.
// Every hat sits low on the head and rises at most 3-4 px above it: the patience bar is drawn right over the head and must stay visible.
export type Gear = "sun" | "bowler" | "beanie" | "paper" | "top" | "chef" | "bucket";
export const HeadGear = styled.i<{ gear: Gear }>`
    position: absolute;
    margin-top: -3px; /* the head grew 38% upwards (crown at about y=-3.4) but the hats did not: 3px up covers the crown */
    pointer-events: none;
    ${props => {
        switch (props.gear) {
            case "sun": // wide straw brim with a red ribbon
                return css`
                    left: -0.5px;
                    top: 1px;
                    width: 15px;
                    height: 2px;
                    border-radius: 50%;
                    background: #e3c16f;
                    box-shadow: 0 1px 0 #a98a3c;
                    &::before {
                        content: "";
                        position: absolute;
                        left: 4.5px;
                        top: -4px;
                        width: 6px;
                        height: 5px;
                        border-radius: 5px 5px 0 0;
                        background: #ecd08a;
                        border-bottom: 2px solid #c0392b;
                    }
                `;
            case "bucket": // a khaki fisherman's hat with a floppy brim
                return css`
                    left: 0.5px;
                    top: 1px;
                    width: 13px;
                    height: 3px;
                    border-radius: 0 0 8px 8px;
                    background: #a8996a;
                    &::before {
                        content: "";
                        position: absolute;
                        left: 2.5px;
                        top: -3px;
                        width: 8px;
                        height: 4px;
                        border-radius: 6px 6px 0 0;
                        background: #c2b27d;
                        border-bottom: 1px solid #7d7048;
                    }
                `;
            case "bowler": // a dark round hat with a narrow brim
                return css`
                    left: 1px;
                    top: 2px;
                    width: 12px;
                    height: 2px;
                    background: #262626;
                    box-shadow: 0 0 0 0.75px #cfd3d8; /* a thin light outline: the black hat must not vanish on the dark catalog card */
                    &::before {
                        content: "";
                        position: absolute;
                        left: 2px;
                        top: -5px;
                        width: 8px;
                        height: 6px;
                        border-radius: 5px 5px 0 0;
                        background: #262626;
                        box-shadow: 0 0 0 0.75px #cfd3d8;
                    }
                `;
            case "top": // a tall top hat
                return css`
                    left: 1px;
                    top: 2px;
                    width: 12px;
                    height: 2px;
                    background: #151515;
                    &::before {
                        content: "";
                        position: absolute;
                        left: 2.5px;
                        top: -6px;
                        width: 7px;
                        height: 7px;
                        background: #151515;
                        border-bottom: 2px solid #b71c1c;
                    }
                `;
            case "beanie": // a knit hat with a bobble
                return css`
                    left: 1.5px;
                    top: -1px;
                    width: 11px;
                    height: 5px;
                    border-radius: 6px 6px 1px 1px;
                    background: #c8502a;
                    &::after {
                        content: "";
                        position: absolute;
                        left: 3.5px;
                        top: -2px;
                        width: 4px;
                        height: 4px;
                        border-radius: 50%;
                        background: #f4f1e8;
                    }
                `;
            case "paper": // a hat folded from a newspaper
                return css`
                    left: 2px;
                    top: -3px;
                    width: 10px;
                    height: 6px;
                    background: repeating-linear-gradient(0deg, #f2f2ee 0 1.5px, #bdbdb5 1.5px 2.2px);
                    clip-path: polygon(0 100%, 12% 25%, 50% 0, 88% 25%, 100% 100%);
                `;
            default: // a tall white chef's hat
                return css`
                    left: 2px;
                    top: -4px;
                    width: 10px;
                    height: 7px;
                    border-radius: 6px 6px 1px 1px;
                    background: #fafafa;
                    border-bottom: 2px solid #cfcfcf;
                `;
        }
    }}
`;

const trot = keyframes`
    from { transform: translateY(0); }
    to { transform: translateY(-1px); }
`;
const yap = keyframes`
    from { transform: translateY(0); }
    to { transform: translateY(-3px); }
`;
const woof = keyframes`
    0%, 100% { opacity: 0; transform: translate(0, 2px) scale(0.8); }
    25%, 70% { opacity: 1; transform: translate(0, 0) scale(1); }
`;
/** the bark: a small speech label over the dog */
export const Woof = styled.span`
    position: absolute;
    /* high above the heads (over the patience bars): the guests standing next to the owner must not cover it */
    left: 1px;
    top: -40px;
    z-index: ${PERSON.bark};
    padding: 0 2px;
    border-radius: 3px;
    background: #fff;
    color: #c0392b;
    font: 700 6px/8px Arial, sans-serif;
    white-space: nowrap;
    animation: ${woof} 0.9s ease-in-out infinite;
`;
// the dog of the dog walker: the OpenMoji dog on a red leash, at the feet of its owner, who stands to the left of it. The OpenMoji dog looks to the left:
// it is turned round, so the head is on the right (the way it walks) and the tail by its owner
export const DogPet = styled.i<{ barking?: boolean }>`
    position: absolute;
    left: 10px;
    top: 14.5px;
    width: 26px;
    height: 26px;
    pointer-events: none;
    animation: ${props => (props.barking ? yap : trot)} ${props => (props.barking ? "0.28s" : "0.35s")} ease-in-out infinite alternate;
    &::before {
        content: "";
        position: absolute;
        inset: 0;
        background: url("${emojiSrc("1f415")}") center / contain no-repeat;
        filter: hue-rotate(-24deg) sepia(0.2) saturate(1.6) brightness(0.98); /* as every emoji (index.css) */
        transform: scaleX(-1);
    }
    /* the leash: from the neck of the dog up and to the left, to the hand of its owner */
    s {
        position: absolute;
        left: 18px;
        top: -9px;
        width: 1px;
        height: 17.7px;
        background: #c0392b;
        transform: rotate(-73deg);
        transform-origin: 50% 100%;
    }
`;

// the music lover: big over-ear headphones, a band over the head and a cup on each ear (kept low: the patience bar is above)
export const Headphones = styled.i`
    position: absolute;
    left: 0;
    top: -1px;
    width: 14px;
    height: 9px;
    box-sizing: border-box;
    border: 2px solid #1d1d24;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    pointer-events: none;
    z-index: ${PERSON.worn};
    &::before,
    &::after {
        content: "";
        position: absolute;
        top: 4px;
        width: 5px;
        height: 7px;
        border-radius: 2px;
        background: #e0457b;
        box-shadow: inset 0 0 0 1px #1d1d24;
    }
    /* --cup: how far the cups stick out (wider when the head is bowed over the phone, so they stay off the face) */
    &::before {
        left: var(--cup, -4px);
    }
    &::after {
        right: var(--cup, -4px);
    }
`;

// notes drift out of the headphones, the same as out of the elevator music speaker (FloorStyled), one on each side of the head
const noteDrift = keyframes`
    0% { transform: translate(0, 4px); opacity: 0; }
    25% { opacity: 0.95; }
    100% { transform: translate(var(--nx, 0), -8px); opacity: 0; }
`;
export const MusicNotes = styled.i`
    position: absolute;
    left: 0;
    top: 0;
    width: 14px;
    height: 12px;
    pointer-events: none;
    z-index: ${PERSON.worn};
    span {
        position: absolute;
        top: 2px;
        font-size: 8px;
        line-height: 1;
        font-style: normal;
        color: #ffd27a;
        text-shadow: 0 0 2px rgba(0, 0, 0, 0.6);
        animation: ${noteDrift} 2.4s ease-out infinite;
    }
    span:first-child {
        left: -10px;
        --nx: -3px;
    }
    span + span {
        right: -10px;
        --nx: 3px;
        animation-delay: 1.2s;
    }
`;

// the green cloud the smelly guest leaves behind him: round soft blobs that puff out of him one after another (still = the catalog portrait)
const puffOut = keyframes`
    0% { opacity: 0; transform: translate(6px, 0) scale(0.15); }
    22% { opacity: 1; transform: translate(0, 0) scale(1); }
    70% { opacity: 0.85; }
    100% { opacity: 0; transform: translate(-6px, -5px) scale(1.7); }
`;
export const FartCloud = styled.i<{ still?: boolean; loop?: boolean }>`
    position: absolute;
    left: -24px;
    bottom: 3px;
    width: 26px;
    height: 20px;
    pointer-events: none;
    z-index: ${PERSON.effect};
    b {
        position: absolute;
        display: block;
        border-radius: 50%;
        /* gas, not a ball: dense in the middle, fading to nothing before the edge */
        background: radial-gradient(circle, rgba(170, 215, 90, 0.8) 0%, rgba(135, 190, 65, 0.55) 35%, rgba(115, 170, 50, 0.2) 62%, rgba(115, 170, 50, 0) 78%);
        filter: blur(1.5px);
        transform-origin: 100% 60%;
    }
    b:nth-child(1) { width: 17px; height: 15px; right: -3px; bottom: -2px; }
    b:nth-child(2) { width: 15px; height: 14px; right: 6px; bottom: 5px; }
    b:nth-child(3) { width: 14px; height: 12px; right: 13px; bottom: -1px; }
    ${props => props.still ? "" : css`
        b { animation: ${puffOut} 2.6s ease-out ${props.loop ? "infinite" : "both"}; }
        b:nth-child(2) { animation-delay: 0.18s; }
        b:nth-child(3) { animation-delay: 0.36s; }
    `}
`;

// the thermos is held in the hand, so it is NOT a child of the head (the head swells when yawning and would take it along):
// it stands in a holder of zero height right under the head box (the head is 12px high), 10px from the left edge of the body
export const ThermosHolder = styled.span`
    display: block;
    position: relative;
    height: 0;
    pointer-events: none;
`;
export const Thermos = styled.i`
    position: absolute;
    left: 10px;
    top: 7px;
    width: 4px;
    height: 9px;
    border-radius: 2px;
    background: linear-gradient(90deg, #b9c2cc, #e9eef2 45%, #8e98a3);
    border-top: 2px solid #d9534f;
    pointer-events: none;
    z-index: ${PERSON.worn};
`;
