import styled from "styled-components";

export const FloorWrapper = styled.div<{ floorWidth: string; side?: "left" | "right" }>`
    width: ${props => props.floorWidth};
    border-style: solid;
    border-color: #222;
    background: transparent;
    /* the outer edge of the building has a line, the side next to the shaft has none: the shaft is part of the floor */
    border-width: ${props => (props.side === "left" ? "0 0 0 2px" : props.side === "right" ? "0 2px 0 0" : "0 2px")};
`;
