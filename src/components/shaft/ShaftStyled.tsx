import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { FloorStyled } from "../floor/FloorStyled";
import { DOOR_TOP } from "../cabin";
import { BUILDING } from "../../layers";

export const ShaftStyled = styled.div<{ carWidth: string }>`
    background-color: transparent;
    width: ${props => props.carWidth};
    position: relative;
    display: flex;
    align-items: flex-end;
    &::before,
    &::after {
        display: block;
        position: absolute;
        height: 2px;
        width: 100%;
        background: #222;
        content: "";
    }
    &::after {
        bottom: 0;
    }
    &::before {
        top: 0;
    }
`;

// the floors continue behind the cars
export const Slabs = styled.div`
    position: absolute;
    top: 0;
    /* a pixel under the neighbors on both sides: no dark seam at the edge of the shaft (the lobbies paint over it) */
    left: -1px;
    right: -1px;
    bottom: 0;
    display: flex;
    flex-direction: column;
    z-index: ${BUILDING.wall};
`;

// dark recess in the wall where the car doors are when the car is elsewhere
export const ShaftDoor = styled.div`
    position: absolute;
    left: 4px;
    right: 4px;
    top: ${DOOR_TOP};
    bottom: 0;
    background: rgba(0, 0, 0, 0.38);
    border-radius: 3px 3px 0 0;
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.6);
`;


// ---- fixed doors: one pair on every floor, the cabin travels behind them ----

// the floor color is translucent on purpose: the cabin and the people in it
// shine faintly through closed doors and walls
const solid = (color: string) => `background-color: ${color};`;

export const DoorLayer = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    z-index: ${BUILDING.wall};
`;

// one floor of the door layer: transparent, only the wall pieces and doors paint
export const DoorCell = styled(FloorStyled)`
    background-color: transparent;
`;

export const Wall = styled.div<{ color: string; part: "top" | "left" | "right" }>`
    position: absolute;
    ${props => solid(props.color)}
    ${props =>
        props.part === "top"
            ? `left: 0; right: 0; top: 0; height: ${DOOR_TOP};`
            : props.part === "left"
            ? "left: 0; width: 4px; top: 0; bottom: 0;"
            : "right: 0; width: 4px; top: 0; bottom: 0;"}
`;

// the door frame: a steel jamb round the opening, the doors sit inside it
export const DoorFrame = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: calc(${DOOR_TOP} - 2px);
    bottom: 0;
    box-sizing: border-box;
    border: solid rgba(88, 95, 103, 0.9);
    border-width: 2px 2px 0 2px;
    border-top-color: rgba(170, 177, 184, 0.95);
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
    pointer-events: none;
`;

// faster door operators: a metal trim on the doors, and they slide quicker
const TRIM = ["", "#aab4be", "#dde3e8", "#ffd27a"];

export const Leaf = styled.div<{ color: string; left?: boolean; open: boolean; fast?: number }>`
    position: absolute;
    top: ${DOOR_TOP};
    bottom: 0;
    ${props => (props.left ? "left: 2px;" : "right: 2px;")}
    width: ${props => (props.open ? "3px" : "calc(50% - 2px)")};
    transition: ${props => (1 - 0.2 * (props.fast || 0)).toFixed(2)}s 0.2s ease-in-out width;
    /* brushed steel: gray with a soft sheen, darkest at the outer edge; the seam where the leaves meet is a dark vertical line */
    background: ${props =>
        props.left
            ? "linear-gradient(90deg, rgba(110, 118, 126, 0.5), rgba(190, 198, 206, 0.28) 55%, rgba(160, 168, 176, 0.36))"
            : "linear-gradient(270deg, rgba(110, 118, 126, 0.5), rgba(190, 198, 206, 0.28) 55%, rgba(160, 168, 176, 0.36))"};
    border: 0 solid rgba(20, 24, 30, 0.5);
    border-width: 0 ${props => (props.left ? "1px" : "0")} 0 ${props =>
    props.left ? "0" : "1px"};
    ${props =>
        props.fast ? `border-top: 2px solid ${TRIM[Math.min(3, props.fast)]};` : ""}
`;

// the night tint and the daylight over the whole door cell (walls and doors alike), flat: one cell is one car wide,
// so a gradient would repeat in every shaft
export const ShaftTint = styled.div`
    position: absolute;
    top: ${DOOR_TOP};
    left: 2px;
    right: 2px;
    bottom: 0;
    pointer-events: none;
    background: linear-gradient(
            rgba(8, 12, 44, calc(var(--night, 0) * 0.2)),
            rgba(8, 12, 44, calc(var(--night, 0) * 0.2))
        ),
        linear-gradient(
            rgba(150, 195, 255, calc(var(--day, 0) * 0.025)),
            rgba(150, 195, 255, calc(var(--day, 0) * 0.025))
        );
`;

// travelling light: shows where the cabin is right now
export const Lamp = styled.div<{ lit: boolean }>`
    position: absolute;
    top: calc(${DOOR_TOP} - 8px);
    left: 50%;
    width: 6px;
    height: 3px;
    margin-left: -3px;
    border-radius: 2px;
    background: ${props => (props.lit ? "#ffb347" : "rgba(0, 0, 0, 0.35)")};
    box-shadow: ${props => (props.lit ? "0 0 5px 1px #ffb347" : "none")};
    transition: 0.15s;
`;

// the express car: a red lamp on the doors of the floors it serves, and a
// dark hatch over the doors of the floors it skips
export const ExpressMark = styled.div<{ skip: boolean }>`
    position: absolute;
    pointer-events: none;
    ${props =>
        props.skip
            ? `left: 2px; right: 2px; top: ${DOOR_TOP}; bottom: 0; background: repeating-linear-gradient(135deg, rgba(0,0,0,0.55) 0 3px, rgba(0,0,0,0.2) 3px 6px);`
            : `left: 50%; top: calc(${DOOR_TOP} - 8px); width: 4px; height: 3px; margin-left: 5px; border-radius: 2px; background: #ff3b30; box-shadow: 0 0 4px 1px #ff3b30;`}
`;

// the demand for the express car, above the doors: how many people would ride
// it to or from this floor (a long bar on a dark floor: worth a stop)
export const DemandBar = styled.div<{ level: number; hot: boolean }>`
    position: absolute;
    left: 14%;
    width: 72%;
    top: calc(${DOOR_TOP} + 10px);
    height: 3px;
    border-radius: 2px;
    background: rgba(0, 0, 0, 0.45);
    pointer-events: none;
    &::after {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: ${props => (props.level / 8) * 100}%;
        border-radius: 2px;
        background: ${props => (props.hot ? "#ffb347" : "#ff6a5f")};
    }
`;

// the name of the express car, on its doors of every floor (the bar is under it)
const turboShift = keyframes`
    from { background-position: 0% 0; }
    to { background-position: 200% 0; }
`;

export const ExpressLabel = styled.div<{ turbo?: boolean }>`
    position: absolute;
    left: 8%;
    width: 84%;
    top: calc(${DOOR_TOP} + 1px);
    height: 8px;
    border-radius: 2px;
    background: #d8352a;
    color: #fff;
    font: 700 5px/8px Arial, sans-serif;
    letter-spacing: 0.2px;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    pointer-events: none;
    /* level 2: the faster express car shines orange and runs a glint over the label three times */
    ${props =>
        props.turbo
            ? css`
                  background: linear-gradient(100deg, #d8352a 0%, #ff9d2e 25%, #fff0b8 40%, #ff9d2e 55%, #d8352a 100%);
                  background-size: 200% 100%;
                  color: #2a0a05;
                  box-shadow: 0 0 5px 1px rgba(255, 150, 40, 0.85);
                  animation: ${turboShift} 1.6s linear 3;
              `
            : ""}
`;
