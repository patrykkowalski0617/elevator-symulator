import React from "react";
import Building from "./components/building/Building";
import BuildingContext from "./context/BuildingContext";
import { DeskVars } from "./components/game/GameStyled";
import Landscape from "./components/landscape/Landscape";
import Game from "./components/game/Game";
import ShaftContext from "./context/ShaftContext";
import { KeyframesUpFront } from "./style_mixin/keyframes";

const App: React.FC = () => {
    return (
        <BuildingContext>
            {/* every @keyframes of the game is written while the page loads, never in the middle of a game (see style_mixin/keyframes) */}
            <KeyframesUpFront />
            <ShaftContext>
                {/* the place of the building: known from the first paint, so that it never jumps into its place */}
                <DeskVars />
                <Landscape />
                <Building />
                <Game />
            </ShaftContext>
        </BuildingContext>
    );
};

export default App;
