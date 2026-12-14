import styled from "styled-components";

// Sits on top of the building and sticks out on both sides. No z-index, so
// people on the top floor stay in front of it.
export const RoofWrap = styled.div`
    position: absolute;
    left: -30px;
    right: -30px;
    bottom: calc(100% - 2px);
    height: 30px;
    pointer-events: none;
    @media (max-width: 820px) {
        left: -12px;
        right: -12px;
    }
`;

// sloping roof with a hint of tiles
export const RoofShape = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 6px;
    background: repeating-linear-gradient(
            90deg,
            rgba(0, 0, 0, 0.12) 0 2px,
            transparent 2px 14px
        ),
        linear-gradient(#5b5b66, #3a3a44);
    clip-path: polygon(0 100%, 5% 0, 95% 0, 100% 100%);
`;

// the overhanging edge of the roof
export const Eave = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 8px;
    border-radius: 2px;
    background: linear-gradient(#2c2c33, #1b1b20);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
`;
