import React from "react";
import styled from "styled-components";
import { FS, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

// The one slider of the game: a slim track that fills with the lamp color up to the knob, as short as a slider should be (never the width of the page).
const Range = styled.input`
    ${focusRing}
    -webkit-appearance: none;
    appearance: none;
    flex: 1;
    min-width: 0;
    width: 100%;
    height: 20px;
    margin: 0;
    background: transparent;
    cursor: pointer;
    &:focus {
        outline: none;
    }
    &::-webkit-slider-runnable-track {
        height: 6px;
        border-radius: 3px;
        background: linear-gradient(to right, ${T.lamp} 0, ${T.lamp} var(--fill, 0%), ${T.line} var(--fill, 0%), ${T.line} 100%);
    }
    &::-moz-range-track {
        height: 6px;
        border-radius: 3px;
        background: ${T.line};
    }
    &::-moz-range-progress {
        height: 6px;
        border-radius: 3px;
        background: ${T.lamp};
    }
    &::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 16px;
        height: 16px;
        margin-top: -5px;
        border-radius: 50%;
        background: ${T.plateHi};
        border: 2px solid ${T.lamp};
        box-shadow: 0 0 6px ${T.lampGlow};
    }
    &::-moz-range-thumb {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: ${T.plateHi};
        border: 2px solid ${T.lamp};
        box-shadow: 0 0 6px ${T.lampGlow};
    }
    &:focus-visible::-webkit-slider-thumb {
        box-shadow: 0 0 0 3px ${T.lampGlow};
    }
    &:disabled {
        opacity: 0.45;
        cursor: default;
    }
`;

export const Slider: React.FC<{
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
    label: string; // for the screen reader
    disabled?: boolean;
    style?: React.CSSProperties;
}> = ({ value, min, max, step, onChange, label, disabled, style }) => (
    <Range
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        style={{ ["--fill" as any]: Math.round(((value - min) / (max - min)) * 100) + "%", ...style }}
        onChange={e => onChange(parseFloat(e.target.value))}
    />
);

const Field = styled.label`
    ${uiFont}
    display: flex;
    align-items: center;
    gap: ${SP[2]}px;
    font-size: ${FS.sm}px;
    color: ${T.muted};
    max-width: 100%;
    .caption,
    .readout {
        flex: none;
    }
    .readout {
        text-align: right;
    }
`;

// a slider with its name on the left and its value on the right (`readout` is the text of the value, as the player should read it)
export const SliderField: React.FC<{
    caption: React.ReactNode;
    readout: string;
    captionWidth?: number;
    readoutWidth?: number;
    style?: React.CSSProperties;
    ariaLabel: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}> = ({ caption, readout, captionWidth, readoutWidth = 44, style, ariaLabel, ...slider }) => (
    <Field style={style}>
        <span className="caption" style={captionWidth ? { width: captionWidth } : undefined}>
            {caption}
        </span>
        <Slider label={ariaLabel} {...slider} />
        <span className="readout" style={{ width: readoutWidth }}>
            {readout}
        </span>
    </Field>
);
