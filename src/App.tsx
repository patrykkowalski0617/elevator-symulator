import React from "react";
import Building from "./components/building/Building";
import BuildingContext from "./context/BuildingContext";
import { DeskVars } from "./components/game/GameStyled";
import Landscape from "./components/landscape/Landscape";
import Game from "./components/game/Game";
import ShaftContext from "./context/ShaftContext";
import { KeyframesUpFront } from "./style_mixin/keyframes";
import { FpsMeter, wantsFpsMeter } from "./components/game/FpsMeter";
import { useLang } from "./i18n";
import { levelAt } from "./game/director";

const App: React.FC = () => {
    useLang(); // a change of the language draws everything again
    const start = levelAt(0); // the building on the screen from the first paint is the one the game starts in
    return (
        <BuildingContext floors={start.floors} cars={start.cars}>
            {/* every @keyframes of the game is written while the page loads, never in the middle of a game (see style_mixin/keyframes) */}
            <KeyframesUpFront />
            <ShaftContext>
                {/* the place of the building: known from the first paint, so that it never jumps into its place */}
                <DeskVars />
                <Landscape />
                <Building />
                <Game />
            </ShaftContext>
            {/* ?fps in the address: the frame meter, to check a real phone */}
            {wantsFpsMeter() ? <FpsMeter /> : null}
        </BuildingContext>
    );
};

export default App;
