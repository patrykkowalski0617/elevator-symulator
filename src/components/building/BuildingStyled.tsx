import styled from "styled-components";

export const BuildingStyled = styled.div`
    /* room above for the roof and its antenna */
    height: calc(95vh - 74px);
    max-width: 600px;
    min-width: 320px;
    margin: 74px auto 5vh;
    background: #222;
    position: relative;
    display: flex;
    flex-flow: row wrap;
    border-style: solid;
    border-color: #222;
    border-width: 6px 4px;
`;
