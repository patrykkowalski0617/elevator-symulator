import React from "react";
import styled from "styled-components";
import { FS, R as RAD, SP, T } from "../game/theme";
import { focusRing, uiFont } from "./base";

const Box = styled.select`
    ${uiFont}
    ${focusRing}
    background: ${T.plate};
    color: ${T.text};
    border: 1px solid ${T.line};
    border-radius: ${RAD.md}px;
    padding: ${SP[2]}px ${SP[2]}px;
    font-size: ${FS.md}px;
    max-width: 100%;
    cursor: pointer;
`;

// the one drop-down list of the game: options are [value, name] pairs
export const Select: React.FC<{ value: string; options: Array<[string, string]>; onChange: (value: string) => void; label: string }> = ({ value, options, onChange, label }) => (
    <Box aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
        {options.map(([v, name]) => (
            <option key={v} value={v}>
                {name}
            </option>
        ))}
    </Box>
);
