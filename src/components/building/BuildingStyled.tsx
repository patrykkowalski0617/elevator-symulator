import styled from "styled-components";

export const BuildingStyled = styled.div<{ numberOfFloors: number; demo?: number }>`
    /* room above for the roof */
    height: calc(95vh - 40px);
    /* as wide as the space between the side panels allows */
    width: calc(100vw - 600px);
    /* not too wide: people walk across the lobby to the coffee corner */
    max-width: 720px;
    min-width: 560px;
    margin: 40px auto 5vh;
    background: #222;
    position: relative;
    display: flex;
    flex-flow: row wrap;
    border-style: solid;
    border-color: #222;
    border-width: 6px 4px;

    /* phone: fills the space between the two bars, no scrolling */
    @media (max-width: 820px) {
        width: auto;
        height: 400px;
        height: calc(100vh - 160px);
        height: calc(100dvh - 160px);
        min-height: 300px;
        min-width: 0;
        margin: 36px 14px 6px;
        max-width: none;
    }
    /* a small copy of the same building, for the catalog: a fixed height */
    ${props =>
        props.demo
            ? `
        /* (&& so that it also wins over the phone rules above) */
        && {
        --floor-font: ${Math.round((props.demo / props.numberOfFloors) * 0.78)}px;
        height: ${props.demo}px;
        width: 100%;
        min-width: 0;
        max-width: none;
        min-height: 0;
        margin: 0;
        border-width: 4px;
        flex-flow: row wrap;
        }
    `
            : ""}
`;
