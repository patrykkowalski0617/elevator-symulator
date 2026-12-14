import styled from "styled-components";

// The roof: a rounded cap in the colour of the building frame, sitting on
// top of it. No z-index, so people on the top floor stay in front of it.
export const RoofWrap = styled.div`
    position: absolute;
    top: -35px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    background-color: #222;
    border: 2px solid #222;
    border-bottom: none;
    border-radius: 30px 30px 0 0;
    overflow: hidden;
    white-space: nowrap;
`;

export const Tab = styled.button<{ active: boolean }>`
    font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    color: ${props => (props.active ? "#ffb347" : "#aaa")};
    background: ${props => (props.active ? "#2e2e34" : "inherit")};
    border: none;
    padding: 6px 24px 5px;
    &:hover {
        color: #ffb347;
        background-color: #272727;
    }
    &:focus {
        outline: none;
    }
`;
