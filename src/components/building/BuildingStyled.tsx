import styled from "styled-components";

export const BuildingStyled = styled.div`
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
`;
