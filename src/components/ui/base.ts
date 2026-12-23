import { css } from "styled-components";
import { BODY, T } from "../game/theme";

// The shared bits of every small control (button, slider, select, field...). Controls live in this folder and are taken from `./index`:
// do not draw a raw <button>, <input>, <select> or a one-off styled copy of one anywhere else.

// the universal reset of the page sets a face on every element, so the panels set theirs again inside
export const uiFont = css`
    &,
    & * {
        font-family: ${BODY};
    }
`;

export const focusRing = css`
    &:focus {
        outline: none;
    }
    &:focus-visible {
        outline: 2px solid ${T.lamp};
        outline-offset: 2px;
    }
`;
