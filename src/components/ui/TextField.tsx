import styled from "styled-components";
import { FS, R as RAD, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

// the one line of text to type in (the seed of a run)
export const TextField = styled.input`
    ${uiFont}
    ${focusRing}
    box-sizing: border-box;
    padding: ${SP[2]}px ${SP[2]}px;
    border-radius: ${RAD.sm}px;
    border: 1px solid ${T.line};
    background: #12141a;
    color: ${T.text};
    font-size: ${FS.md}px;
`;
