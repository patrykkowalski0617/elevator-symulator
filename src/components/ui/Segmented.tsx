import styled from "styled-components";
import { FS, R as RAD, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

// a set of choices side by side: the chosen one (class "on") is lit
export const Segmented = styled.div`
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: ${SP[1]}px;
    padding: ${SP[1]}px;
    background: #12141a;
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    button {
        ${uiFont}
        ${focusRing}
        cursor: pointer;
        padding: ${SP[2]}px ${SP[2]}px;
        border-radius: ${RAD.sm}px;
        border: 0;
        background: transparent;
        color: ${T.muted};
        font-size: ${FS.md}px;
        font-weight: 600;
        &:hover {
            color: ${T.text};
        }
        &.on {
            background: ${T.lamp};
            color: ${T.lampInk};
        }
    }
`;
