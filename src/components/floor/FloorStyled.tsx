import styled, { keyframes, css } from "styled-components";

export const FloorStyled = styled.div<{
    numberOfFloors: number;
    floorColor: string;
}>`
    height: ${props => 100 / props.numberOfFloors}%;
    border-style: solid;
    border-color: #222;
    border-width: 2px 0;
    background-color: ${props => props.floorColor};
    position: relative;
`;

export const CarInfo = styled.div`
    position: absolute;
    top: 0;
    display: flex;
    flex-wrap: wrap;
    align-content: center;
`;

export const CarInfoItem = styled.div`
    margin: 1px;
    color: #eee;
    border: none;
    width: 20px;
    height: 20px;
    font-size: 12px;
    > * {
        width: 100%;
        height: 100%;
        font-size: inherit;
        background-color: rgba(0, 0, 0, 0.5);
        opacity: 0.6;
        color: inherit;
        display: flex;
        justify-content: center;
        align-items: center;
    }
`;

export const CreateBtn = styled.button`
    cursor: pointer;
    border: none;
    line-height: 1;
    font-size: 18px;
    &:hover {
        background-color: rgba(0, 0, 0, 0.15);
        opacity: 0.8;
    }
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
    font-size: ${props => (90 / props.numberOfFloors) * 1.08}vh;
    /* phone: the building fills the screen between the two bars */
    @media (max-width: 820px) {
        font-size: calc((100vh - 160px) / ${props => props.numberOfFloors} * 1.08);
        font-size: calc((100dvh - 160px) / ${props => props.numberOfFloors} * 1.08);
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
