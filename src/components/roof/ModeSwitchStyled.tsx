import styled from "styled-components";

// fixed in the top-left corner, above the sandbox / game panel; stays on top
// of the menu overlays so the mode can always be changed
export const Switch = styled.div`
    position: fixed;
    left: 14px;
    top: 14px;
    width: 236px;
    z-index: 90;
    display: flex;
    background: rgba(24, 24, 28, 0.95);
    border: 1px solid #3a3a42;
    border-radius: 10px;
    overflow: hidden;
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    @media (max-width: 1180px) {
        transform: scale(0.82);
        transform-origin: top left;
    }
    @media (max-width: 820px) {
        top: 7px;
        left: 8px;
        right: 8px;
        width: auto;
        transform: none;
        z-index: 84;
    }
`;

export const SwitchTab = styled.button<{ active: boolean }>`
    flex: 1;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    padding: 8px 0;
    border: none;
    color: ${props => (props.active ? "#1d1300" : "#bbb")};
    background: ${props => (props.active ? "#ffb347" : "transparent")};
    &:hover {
        filter: brightness(1.15);
    }
    &:focus {
        outline: none;
    }
`;
