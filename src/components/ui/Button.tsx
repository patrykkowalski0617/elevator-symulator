import styled from "styled-components";
import { FS, H, R as RAD, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

export const Btn = styled.button<{ primary?: boolean; small?: boolean }>`
    ${uiFont}
    ${focusRing}
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${SP[1]}px;
    cursor: pointer;
    color: ${props => (props.primary ? T.lampInk : T.text)};
    background: ${props => (props.primary ? T.lamp : T.plate)};
    border: 1px solid ${props => (props.primary ? "#ffc878" : T.line)};
    box-sizing: border-box;
    border-radius: ${RAD.md}px;
    min-height: ${props => (props.small ? H.control + "px" : H.touch + "px")};
    padding: ${props => (props.small ? "0 " + SP[3] + "px" : "0 " + SP[4] + "px")};
    font-size: ${props => (props.small ? FS.md + "px" : FS.lg + "px")};
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    transition: background 0.15s, border-color 0.15s, transform 0.08s;
    /* only a real pointer hovers: on a touch screen :hover sticks to whatever the finger last left (e.g. after a swipe) */
    @media (hover: hover) {
        &:hover:not(:disabled) {
            background: ${props => (props.primary ? "#ffc268" : T.plateHi)};
            border-color: ${props => (props.primary ? "#ffd69b" : "#46505e")};
        }
    }
    &:active:not(:disabled) {
        transform: translateY(1px);
    }
    &:disabled {
        opacity: 0.45;
        cursor: default;
    }
`;

// a round button with just an icon
export const IconBtn = styled.button`
    ${uiFont}
    ${focusRing}
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: ${H.control}px;
    height: ${H.control}px;
    flex: none;
    cursor: pointer;
    color: ${T.text};
    background: ${T.plate};
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    &:hover {
        background: ${T.plateHi};
    }
`;

// a big pressable plate (a picture or a title, and a line under it): the sounds, the pieces of music. `on` = the chosen one, `lit` = pressed right now.
export const Tile = styled.button<{ on?: boolean; lit?: boolean }>`
    ${uiFont}
    ${focusRing}
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: ${SP[1]}px;
    padding: ${SP[3]}px ${SP[2]}px;
    border-radius: ${RAD.lg}px;
    background: ${props => (props.lit ? T.plateHi : T.plate)};
    border: 1px solid ${props => (props.on ? T.lamp : T.line)};
    box-shadow: ${props => (props.on ? `0 0 0 1px ${T.lamp}, 0 0 14px ${T.lampGlow}` : "none")};
    color: ${T.text};
    cursor: pointer;
    font: inherit;
    text-align: center;
    transition: background 0.15s, border-color 0.15s, transform 0.1s;
    transform: ${props => (props.lit ? "scale(0.97)" : "none")};
    &:disabled {
        cursor: default;
    }
`;

// a row that opens and closes a part of the page (the rules of the menu); `aria-expanded` turns the arrow
export const Disclosure = styled.button`
    ${uiFont}
    ${focusRing}
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin: 0;
    padding: ${SP[2]}px 0;
    background: none;
    border: 0;
    border-top: 1px solid ${T.line};
    color: ${T.text};
    font-size: ${FS.md}px;
    font-weight: 600;
    cursor: pointer;
    span {
        color: ${T.muted};
        transition: transform 0.2s;
    }
    &[aria-expanded="true"] span {
        transform: rotate(180deg);
    }
`;

// a thing in the building that can be pressed (the fuse box): a bare button with no look of its own, the picture inside is the thing. Its hit area
// is bigger than the picture (a finger must find a small box on the wall); it presses only while it is not disabled
export const Hotspot = styled.button`
    ${focusRing}
    position: absolute;
    margin: 0;
    padding: 0;
    background: none;
    border: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
    &::before {
        content: "";
        position: absolute;
        inset: -10px;
    }
    &:disabled {
        cursor: default;
    }
    &:disabled::before {
        display: none;
    }
`;
