import styled, { keyframes } from "styled-components";

const blink = keyframes`
    0%, 70% { opacity: 1; }
    100% { opacity: 0.25; }
`;

// sits on top of the building, above the shafts
export const RoofWrap = styled.div`
    position: absolute;
    left: -4px;
    right: -4px;
    bottom: 100%;
    height: 46px;
    z-index: 90;
`;

// the sloping roof itself
export const RoofShape = styled.div`
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 6px;
    padding-bottom: 6px;
    background: linear-gradient(#55555f, #36363f);
    clip-path: polygon(0 100%, 7% 12%, 93% 12%, 100% 100%);
`;

export const Tab = styled.button<{ active: boolean }>`
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.4px;
    cursor: pointer;
    padding: 5px 18px;
    border-radius: 6px;
    border: 1px solid ${props => (props.active ? "#ffb347" : "#55555f")};
    color: ${props => (props.active ? "#1d1300" : "#ddd")};
    background: ${props => (props.active ? "#ffb347" : "#30303a")};
    &:hover {
        filter: brightness(1.15);
    }
    &:focus {
        outline: none;
    }
`;

// an antenna with a blinking light, because a roof should have one
export const Mast = styled.div`
    position: absolute;
    right: 12%;
    bottom: calc(100% - 8px);
    width: 3px;
    height: 24px;
    background: #44444e;
    &::after {
        content: "";
        position: absolute;
        left: -2px;
        top: -5px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #ff4d3d;
        box-shadow: 0 0 6px 2px rgba(255, 77, 61, 0.7);
        animation: ${blink} 1.2s ease-in-out infinite alternate;
    }
`;
