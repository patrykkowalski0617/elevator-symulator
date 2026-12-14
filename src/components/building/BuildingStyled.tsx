import styled from "styled-components";

export const BuildingStyled = styled.div<{ numberOfFloors: number }>`
    /* room above for the roof */
    height: calc(95vh - 40px);
    max-width: 600px;
    min-width: 320px;
    margin: 40px auto 5vh;
    background: #222;
    position: relative;
    display: flex;
    flex-flow: row wrap;
    border-style: solid;
    border-color: #222;
    border-width: 6px 4px;

    /* phone: the whole width, and a comfortable height for every floor
       (the page scrolls when there are many floors) */
    @media (max-width: 820px) {
        height: ${props => Math.max(props.numberOfFloors * 56, 330)}px;
        min-width: 0;
        margin: 40px 38px 16px;
        max-width: none;
    }
    @media (max-width: 480px) {
        margin: 40px 34px 16px;
    }
`;
