import React, { useContext } from "react";
import { BuildingContext } from "../../context";
import { RoofWrap, RoofShape, Tab, Mast } from "./RoofStyled";

/**
 * The roof of the building is the main navigation: it switches between the
 * sandbox (build, automate, poke people) and the game (levels, score, shop).
 */
const Roof: React.FC = () => {
    const { gameIsOn, setGameIsOn } = useContext(BuildingContext);

    return (
        <RoofWrap>
            <Mast />
            <RoofShape>
                <Tab active={!gameIsOn} onClick={() => setGameIsOn(false)}>
                    Sandbox
                </Tab>
                <Tab active={gameIsOn} onClick={() => setGameIsOn(true)}>
                    Game
                </Tab>
            </RoofShape>
        </RoofWrap>
    );
};

export default Roof;
