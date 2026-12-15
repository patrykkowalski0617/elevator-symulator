import React, { useContext } from "react";
import { BuildingContext, ShaftContext } from "../../context";

/**
 * The light of the hour as CSS variables. Day or night, nothing in between,
 * so the variables change only twice a day and nothing is repainted in between.
 */
export const skyVars = (hour: number): React.CSSProperties => {
    if (hour < 0) {
        return {};
    }
    const dark = hour < 6.3 || hour >= 17.7; // the sun is down: lamps on, grey windows
    return {
        "--sky-on": "block",
        "--night": dark ? 1 : 0,
        "--lamp-bg": dark ? "#ffd98a" : "#3d3d46",
        "--lamp-glow": dark ? "0 0 7px 2px rgba(255, 205, 110, 0.85)" : "none",
        "--sky-top": dark ? "#3c3f46" : "#688498",
        "--sky-bot": dark ? "#555861" : "#98acb6"
    } as React.CSSProperties;
};

/** wraps the building: the whole house lights up and darkens with the hour */
const BuildingSky: React.FC = ({ children }) => {
    const { sim } = useContext(ShaftContext);
    const { gameIsOn } = useContext(BuildingContext);
    return <div style={{ display: "contents", ...skyVars(gameIsOn ? sim.clockH : -1) }}>{children}</div>;
};

export default BuildingSky;
