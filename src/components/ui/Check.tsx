import React from "react";
import styled from "styled-components";
import { FS, R, SP, T } from "../game/theme";

// The one checkbox of the game: a square plate like the buttons, a lamp-colored fill with a tick when it is on. The real input stays
// (invisible, but it keeps the keyboard, the focus and the screen reader).
const Label = styled.label`
    display: inline-flex;
    align-items: center;
    gap: ${SP[2]}px;
    min-height: 28px;
    cursor: pointer;
    color: ${T.text};
    &[data-off] {
        cursor: default;
        opacity: 0.45;
    }
    font-size: ${FS.md}px;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    input {
        position: absolute;
        opacity: 0;
        width: 0;
        height: 0;
    }
    span {
        flex: none;
        width: 20px;
        height: 20px;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: ${R.sm - 2}px;
        background: ${T.plate};
        border: 1px solid ${T.line};
        transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
    }
    svg {
        width: 14px;
        height: 14px;
        stroke: ${T.lampInk};
        stroke-width: 3;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-dasharray: 20;
        stroke-dashoffset: 20;
        transition: stroke-dashoffset 0.18s ease-out;
    }
    input:checked + span {
        background: ${T.lamp};
        border-color: #ffc878;
        box-shadow: 0 0 6px ${T.lampGlow};
    }
    input:checked + span svg {
        stroke-dashoffset: 0;
    }
    input:focus-visible + span {
        outline: 2px solid ${T.lamp};
        outline-offset: 2px;
    }
    @media (hover: hover) {
        &:hover input:not(:checked) + span {
            background: ${T.plateHi};
            border-color: #46505e;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        span,
        svg {
            transition: none;
        }
    }
`;

export const Check: React.FC<{ checked: boolean; onChange: (on: boolean) => void; title?: string; style?: React.CSSProperties; disabled?: boolean }> = ({ checked, onChange, title, style, disabled, children }) => (
    <Label title={title} style={style} data-off={disabled ? "" : undefined}>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
        <span>
            <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3.5 8.5 L6.8 11.8 L12.5 4.8" />
            </svg>
        </span>
        {children}
    </Label>
);
