import styled, { css } from "styled-components";

const buttonCss = css`
    color: #eee;
    border: none;
    padding: 5px 20px;
    background: inherit;
    white-space: nowrap;
    cursor: pointer;
    &:hover {
        background-color: #272727;
        color: orange;
    }
    &:focus {
        outline: none;
    }
    &:disabled {
        background-color: #323232;
        color: #666;
    }
`;

export const AutomationWrapper = styled.div`
    position: absolute;
    background-color: #222;
    top: -35px;
    right: 50%;
    transform: translateX(50%);
    white-space: nowrap;
    border: 2px solid #222;
    display: flex;
    border-radius: 30px 30px 0px 0px;
    overflow: hidden;
`;

export const Button = styled.button`
    ${buttonCss}
`;


export const Control = styled.label`
    ${buttonCss}
    display: flex;
    align-items: center;
    cursor: default;
    padding: 5px 10px;
    font-size: 13px;
    &:hover {
        background-color: inherit;
        color: #eee;
    }
    input {
        width: 80px;
        margin: 0 8px;
        cursor: pointer;
    }
    output {
        min-width: 1.6em;
        text-align: right;
        color: orange;
    }
`;
