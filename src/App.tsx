import React from "react";
import Building from "./components/building/Building";
import BuildingContext from "./context/BuildingContext";
import { DeskVars } from "./components/game/GameStyled";
import Landscape from "./components/landscape/Landscape";
import Game from "./components/game/Game";
import ShaftContext from "./context/ShaftContext";

const App: React.FC = () => {
    return (
        <BuildingContext>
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
