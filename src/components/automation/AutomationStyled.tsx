import styled from "styled-components";

// label + slider + value on one line
export const Control = styled.label`
    display: grid;
    grid-template-columns: 46px 1fr 48px;
    align-items: center;
    gap: 8px;
    margin: 7px 0;
    font-size: 13px;
    output {
        text-align: right;
        color: #ffb347;
        font-weight: 600;
    }
    input[type="range"] {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 18px;
        margin: 0;
        background: transparent;
        cursor: pointer;
        &:focus {
            outline: none;
        }
        &::-webkit-slider-runnable-track {
            height: 4px;
            border-radius: 2px;
            background: #4a4a55;
        }
        &::-moz-range-track {
            height: 4px;
            border-radius: 2px;
            background: #4a4a55;
        }
        &::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 14px;
            height: 14px;
            margin-top: -5px;
            border-radius: 50%;
            background: #ffb347;
            border: none;
        }
        &::-moz-range-thumb {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            background: #ffb347;
            border: none;
        }
    }
`;

export const Tips = styled.ul`
    margin: 10px 0 0;
    padding: 0 0 0 16px;
    font-size: 11.5px;
    line-height: 1.4;
    color: #aaa;
    li {
        margin: 3px 0;
    }
`;
