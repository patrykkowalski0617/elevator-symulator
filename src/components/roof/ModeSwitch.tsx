import React, { useContext } from "react";
import { BuildingContext } from "../../context";
import { Switch, SwitchTab } from "./ModeSwitchStyled";

/** the navigation of the app: sandbox or game */
const ModeSwitch: React.FC = () => {
    const { gameIsOn, setGameIsOn } = useContext(BuildingContext);
    return (
        <Switch>
            <SwitchTab active={!gameIsOn} onClick={() => setGameIsOn(false)}>
                Sandbox
            </SwitchTab>
            <SwitchTab active={gameIsOn} onClick={() => setGameIsOn(true)}>
                Game
            </SwitchTab>
        </Switch>
    );
};

export default ModeSwitch;
