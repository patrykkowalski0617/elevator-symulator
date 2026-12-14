import styled, { css, keyframes } from "styled-components";
import { CAR_W, SLOT, CAR_PAD } from "../../layout";

// people queue next to the shafts: left side stands left of them (the first
// in line closest to the doors), right side stands right of them
const waitForCarCass = ({
    index,
    side
}: {
    index: number;
    side: string;
}) =>
    side === "right"
        ? css`
              left: calc(10px + 15px * ${index});
          `
        : css`
              left: calc(100% - 24px - 15px * ${index});
          `;

const getIntoCss = ({
    lifeState,
    carWidth,
    carId,
    placeInCar,
    side,
    carsToRight
}: {
    lifeState: string;
    carWidth: string;
    carId: number | null;
    placeInCar: number | null;
    side: string;
    carsToRight: number;
}) => {
    const floorW = "100%";
    const carStartPos = `${4 + CAR_PAD}px`;
    const calcVal = `${floorW} + ${carStartPos} + ${carWidth} * ${carId} + ${SLOT}px * ${placeInCar}`;
    // seen from the right column the cars are to the left of its origin
    const left =
        side === "right"
            ? `${-carsToRight * CAR_W + 1 + CAR_PAD + SLOT * (placeInCar || 0)}px`
            : `calc(${calcVal})`;

    return css`
        left: ${left};
        ${lifeState === "kill" ? "display: none" : ""};
    `;
};

const getIntoFrame = keyframes`
    from{
        transform: scale(1);
    }
    to{
        transform: scale(0.9);
    }
`;

const inCarCss = ({ placeInCar }: { placeInCar: number | null }) => css`
    left: calc(${CAR_PAD}px + ${SLOT}px * ${placeInCar});
    /* animation: 0.2s ${getIntoFrame} forwards; */
`;

const getOffCss = ({
    index,
    lifeState
}: {
    index: number;
    lifeState: string;
}) => css`
    background-color: green;
`;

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

// Starts exactly where the passenger stood in the car (so nothing jumps),
// steps out through the open door and wanders off to one side.
const exitingCss = ({
    index,
    carsToRight,
    placeInCar,
    carId,
    side
}: {
    index: number;
    carsToRight: number;
    placeInCar: number | null;
    carId: number | null;
    side: string;
}) =>
    side === "right"
        ? css`
              --exit-from: ${-carsToRight * CAR_W + 1 + CAR_PAD + SLOT * (placeInCar || 0)}px;
              --exit-to: calc(10px + 14px * ${index});
              --exit-drift: calc(100% - 20px);
              left: var(--exit-from);
              transition: none;
              animation: ${walkAway} 5s linear forwards;
          `
        : css`
              --exit-from: calc(100% + ${4 + CAR_PAD}px + ${CAR_W}px * ${carId || 0} + ${SLOT}px * ${placeInCar || 0});
              --exit-to: calc(100% - 24px - 14px * ${index});
              --exit-drift: calc(-100% + 20px);
              left: var(--exit-from);
              transition: none;
              animation: ${walkAway} 5s linear forwards;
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
const dizzy = keyframes`
    0% { transform: rotate(-14deg); }
    50% { transform: rotate(14deg); }
    100% { transform: rotate(-14deg); }
`;
const swing = keyframes`
    from { transform: translateY(-20px) rotate(-7deg); }
    to { transform: translateY(-22px) rotate(7deg); }
`;
const stairs = keyframes`
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(-90px); opacity: 0; }
`;

// the delay differs per person so a crowd does not move in lockstep
const moodCss = ({ mood, seed }: { mood?: string; seed: number }) => {
    const delay = `animation-delay: ${-0.37 * seed}s;`;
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
                filter: drop-shadow(0 0 2px #f33);
                ${delay}
            `;
        case "lifted":
            // dangling in the air by the scruff of the neck
            return css`
                transform-origin: 50% 0;
                animation: ${swing} 0.5s ease-in-out infinite alternate;
                z-index: 5;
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
                filter: drop-shadow(0 0 2px #f33);
            `;
        case "furious":
            return css`
                transform-origin: 50% 100%;
                animation: ${rage} 0.55s linear infinite;
                filter: drop-shadow(0 0 3px #f22);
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

const stairsRight = keyframes`
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(90px); opacity: 0; }
`;

const giveUpCss = (side: string) => css`
    animation: ${side === "right" ? stairsRight : stairs} 1.8s ease-in forwards;
`;

// ---- stairs ------------------------------------------------------------
// The stairs run along the left wall of the left lobby, one flight per floor,
// zig-zagging: even floors lean "/", odd floors "\\".
export const STAIR_X = 4;
export const STAIR_W = 40;

// where a flight starts at its bottom (frac 0): left end on even floors
const flightStartX = (floor: number) =>
    floor % 2 === 0 ? STAIR_X : STAIR_X + STAIR_W;

// walking from the queue to the foot of the stairs
const toStairsCss = ({
    side,
    carsToRight,
    atFloor
}: {
    side: string;
    carsToRight: number;
    atFloor: number;
}) => {
    const x = flightStartX(atFloor);
    const target =
        side === "right"
            ? `calc(-100% - ${carsToRight * CAR_W}px + ${x}px)`
            : `${x}px`;
    return css`
        left: ${target};
        transition: left ${side === "right" ? 4.2 : 1.8}s ease-in-out;
    `;
};

// on a flight: x runs along the flight, y rises with it
const onStairsCss = () => {
    // left / bottom are set inline (see StickMan), they change every frame
    return css`
        transition: none;
    `;
};

// arrived on foot: step off the stairs and wander into the lobby
const exitStairsCss = ({ index, flip }: { index: number; flip: boolean }) => css`
    --exit-from: ${flip ? STAIR_X + STAIR_W : STAIR_X}px;
    --exit-to: ${STAIR_X + STAIR_W + 16 + index * 14}px;
    --exit-drift: -${STAIR_X + STAIR_W + 26 + index * 14}px;
    left: var(--exit-from);
    transition: none;
    animation: ${walkAway} 5s linear forwards;
`;

const waitForDead = ({ index }: { index: number }) => css``;

export const Container = styled.div<{
    lifeState: string;
    index: number;
    carWidth: string;
    carId: number | null;
    placeInCar: number | null;
    carsToRight: number;
    mood?: string;
    seed: number;
    side: string;
    // true for the first moment of someone who has just come in from outside
    arriving?: boolean;
    // on the stairs: how far along the current flight (0..1) and which way
    // the flight leans (alternates with every floor)
    frac?: number;
    flip?: boolean;
    // the floor this person is on (to find the stairs entrance)
    atFloor?: number;
}>`
    position: absolute;
    bottom: 0;
    z-index: 1;
    width: 10px;
    touch-action: none;
    cursor: ${props => (props.mood === "lifted" ? "grabbing" : "grab")};
    touch-action: none;
    user-select: none;
    transition: 0.5s;
    &:hover {
        bottom: 1px;
    }
    ${props => {
        const {
            index,
            lifeState,
            carWidth,
            carId,
            placeInCar,
            carsToRight,
            mood,
            seed,
            side,
            arriving,
            frac,
            flip,
            atFloor
        } = props;
        return lifeState === "wait-for-car"
            ? css`
                  ${waitForCarCass({ index, side })}
                  ${moodCss({ mood, seed })}
              `
            : lifeState === "give-up"
            ? toStairsCss({ side, carsToRight, atFloor: atFloor || 0 })
            : lifeState === "stairs"
            ? onStairsCss()
            : lifeState === "exiting-stairs"
            ? exitStairsCss({ index, flip: !!flip })
            : lifeState === "get-into-car" || lifeState === "kill"
            ? css`
                  ${getIntoCss({ lifeState, carWidth, carId, placeInCar, side, carsToRight })}
                  ${moodCss({ mood, seed })}
              `
            : lifeState === "in-car"
            ? css`
                  ${inCarCss({ placeInCar })}
                  ${moodCss({ mood, seed })}
              `
            : lifeState === "get-off-car"
            ? getOffCss({ index, lifeState })
            : lifeState === "exiting"
            ? exitingCss({ index, carsToRight, placeInCar, carId, side })
            : lifeState === "wait-for-dead"
            ? waitForDead({ index })
            : "";
    }}
    ${props =>
        props.lifeState === "wait-for-car"
            ? css`
                  /* new arrivals walk in from the edge of the building */
                  transition: left 0.5s, margin-left 1.8s linear,
                      opacity 0.5s;
                  margin-left: ${props.arriving
                      ? props.side === "right"
                          ? `calc(100% - 15px * ${props.index})`
                          : `calc(-100% + 4px + 15px * ${props.index})`
                      : "0px"};
                  opacity: ${props.arriving ? 0 : 1};
              `
            : ""}
`;

export const FloorInfo = styled.p`
    /* wider than the 10px stickman, centred above it, never wraps */
    width: 20px;
    margin: 0 0 1px -5px;
    font-size: 8px;
    line-height: 1;
    text-align: center;
    white-space: nowrap;
`;

// the head is a face: it shows what the person feels
export const StickManHead = styled.div`
    width: 14px;
    height: 12px;
    margin-left: -2px;
    font-size: 12px;
    line-height: 12px;
    text-align: center;
    white-space: nowrap;
    user-select: none;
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
        border: 2px solid;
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
export const MoodBubble = styled.span`
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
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
    from { transform: translateX(-50%) scale(0.4); opacity: 0; }
    to { transform: translateX(-50%) scale(1); opacity: 1; }
`;

// a speech bubble above somebody's head
export const Say = styled.span`
    position: absolute;
    bottom: calc(100% + 11px);
    left: 50%;
    transform: translateX(-50%);
    padding: 1px 4px;
    border-radius: 6px;
    background: #fff;
    color: #222;
    font-size: 8px;
    line-height: 1.2;
    font-weight: 700;
    white-space: nowrap;
    z-index: 6;
    pointer-events: none;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
    animation: ${pop} 0.25s ease-out;
`;

// VIP guests wear a crown above the destination number
export const Crown = styled.span`
    position: absolute;
    left: 50%;
    top: -20px;
    transform: translateX(-50%);
    font-size: 11px;
    line-height: 1;
    pointer-events: none;
    filter: drop-shadow(0 0 3px rgba(255, 200, 40, 0.9));
`;

// patience left, and how many kind words this person would still accept
export const PatienceBox = styled.div`
    position: absolute;
    left: 50%;
    bottom: calc(100% + 1px);
    width: 18px;
    margin-left: -9px;
    pointer-events: none;
`;

const blink = keyframes`
    from { opacity: 1; }
    to { opacity: 0.35; }
`;

export const PatienceBar = styled.div<{ nearEnd: boolean }>`
    height: 4px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55);
    transition: width 0.5s ease-out, background 0.5s;
    ${props =>
        props.nearEnd
            ? css`
                  animation: ${blink} 0.6s ease-in-out infinite alternate;
              `
            : ""}
`;

export const Cheers = styled.div`
    display: flex;
    justify-content: center;
    gap: 2px;
    margin-top: 2px;
    i {
        width: 4px;
        height: 4px;
        border-radius: 50%;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5);
    }
`;
