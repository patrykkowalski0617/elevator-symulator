import React, { useContext, useRef } from "react";
import { ShaftContext } from "../../context";
import { Blackout } from "./BuildingStyled";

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
        "--day": dark ? 0 : 1,
        "--lamp-bg": dark ? "#ffd98a" : "#3d3d46",
        "--lamp-glow": dark ? "0 0 7px 2px rgba(255, 205, 110, 0.85)" : "none",
        "--sky-top": dark ? "#222c48" : "#4f93d2",
        "--sky-bot": dark ? "#38476a" : "#a6cfee"
    } as React.CSSProperties;
};

/** the same, in a power cut: every lamp is dead (the lamp glow and the glow of the windows are gone with it) */
const deadVars: React.CSSProperties = {
    "--night": 0,
    "--day": 0,
    "--lamp-bg": "#2a2a31",
    "--lamp-glow": "none"
} as React.CSSProperties;

/** wraps the building: the whole house lights up and darkens with the hour, and goes dark in a power cut */
const BuildingSky: React.FC = ({ children }) => {
    const { sim } = useContext(ShaftContext);
    const out = sim.powerMs > 0;
    // by day the windows (the sun) do not need power: only the lamps die, the daylight stays
    const daylight = sim.clockH >= 6.3 && sim.clockH < 17.7;
    // "": never was dark, "out": dark, "back": the power has come back (the lights flicker on)
    const state = useRef("");
    if (out) {
        state.current = "out";
    } else if (state.current === "out") {
        state.current = "back";
    }
    return (
        <div style={{ display: "contents", ...skyVars(sim.clockH), ...(out ? (daylight ? { ...deadVars, "--day": 1 } : deadVars) : null) }}>
            {children}
            <Blackout data-state={state.current} data-day={daylight ? "1" : undefined} />
        </div>
    );
};

export default BuildingSky;
