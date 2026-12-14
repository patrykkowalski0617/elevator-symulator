import styled from "styled-components";

export const ShaftStyled = styled.div<{ carWidth: string }>`
    background-color: #444449;
    width: ${props => props.carWidth};
    position: relative;
    display: flex;
    align-items: flex-end;
    &::before,
    &::after {
        display: block;
        position: absolute;
        height: 2px;
        width: 100%;
        background: #222;
        content: "";
    }
    &::after {
        bottom: 0;
    }
    &::before {
        top: 0;
    }
`;

// the floors continue behind the cars
export const Slabs = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    z-index: 0;
`;

// dark recess in the wall where the car doors are when the car is elsewhere
export const ShaftDoor = styled.div`
    position: absolute;
    left: 4px;
    right: 4px;
    top: 10%;
    bottom: 0;
    background: rgba(0, 0, 0, 0.38);
    border-radius: 3px 3px 0 0;
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.6);
`;
