import styled from "styled-components";

export const BuildingStyled = styled.div<{ numberOfFloors: number }>`
    /* room above for the roof */
    height: calc(95vh - 40px);
    /* as wide as the space between the side panels allows */
    width: calc(100vw - 600px);
    max-width: 1000px;
    min-width: 600px;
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
        width: auto;
        min-width: 0;
        margin: 40px 16px 16px;
        max-width: none;
    }
`;
