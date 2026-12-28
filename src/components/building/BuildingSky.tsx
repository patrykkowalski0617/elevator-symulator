import React, { useContext } from "react";
import { BuildingContext, ShaftSlowContext } from "../../context";
import { hourAt } from "../../game/clock";
import { lampsOn } from "../../game/weather";
import { useWeather } from "../../game/weatherStore";

/**
 * The light of the hour as CSS variables. Day or night, nothing in between,
 * so the variables change only twice a day and nothing is repainted in between.
 */
const hexRgb = (s: string): number[] => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
/** the color of the sky in the windows by day, grayed by the weather (gloom 0..1: 0 = the clear blue) */
const grayed = (c: string, gloom: number): string => {
    if (gloom <= 0) {
        return c;
    }
    const [r, g, b] = hexRgb(c);
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const k = Math.min(1, gloom);
    // pearly, not gray: lighter and a little cool, with hardly any darkening
    const m = (v: number, t: number) => Math.min(255, Math.round((v + (t - v) * k) * (1 - 0.08 * k)));
    return `rgb(${m(r, l * 0.96 + 26)}, ${m(g, l + 30)}, ${m(b, l * 1.1 + 40)})`;
};

export const skyVars = (hour: number, gloom = 0, dayH?: number): React.CSSProperties => {
    if (hour < 0) {
        return {};
    }
    const dark = lampsOn(hour, dayH); // the sun is down: lamps on, gray windows
    return {
        "--sky-on": "block",
        "--night": dark ? 1 : 0,
        "--day": dark ? 0 : 1,
        "--lamp-bg": dark ? "#ffd98a" : "#3d3d46",
        "--lamp-glow": dark ? "0 0 7px 2px rgba(255, 205, 110, 0.85)" : "none",
        "--sky-top": dark ? "#222c48" : grayed("#4f93d2", gloom),
        "--sky-bot": dark ? "#38476a" : grayed("#a6cfee", gloom)
    } as React.CSSProperties;
};

/** the same, in a power cut: every lamp is dead (the lamp glow and the glow of the windows are gone with it) */
const deadVars: React.CSSProperties = {
    "--night": 0,
    "--day": 0,
    "--lamp-bg": "#2a2a31",
    "--lamp-glow": "none",
    "--xmas": 0
} as React.CSSProperties;

/** wraps the building: the whole house lights up and darkens with the hour, and goes dark in a power cut */
const BuildingSky: React.FC = ({ children }) => {
    const sim = useContext(ShaftSlowContext);
    const { isDemo } = useContext(BuildingContext);
    // the game's building before the first run (the menu) has no clock yet: it is drawn at the moment the game starts at, as the landscape
    // is, so that Start changes nothing on it (the windows and the hall lamps are drawn only with an hour)
    const clockH = !isDemo && sim.clockH < 0 ? hourAt(0) : sim.clockH;
    const timeS = !isDemo && sim.timeS < 0 ? 0 : sim.timeS;
    // the sky in the windows is as gray as the sky outside (only in a run: the little buildings of the catalog keep their blue sky, whatever the weather)
    const wx = useWeather(timeS);
    const gloom = timeS >= 0 ? Math.round(Math.min(1, wx.fx.gray * 1.1 + wx.fx.deck * 0.3 + wx.fx.dust * 0.3) * 4) / 4 : 0;
    const out = sim.powerMs > 0;
    // by day the windows (the sun) do not need power: only the lamps die, the daylight stays
    // the lamps follow the sky outside (the length of the day of the season), not the clock; the buildings of the catalog have no weather
    const dayH = timeS >= 0 ? wx.dayH : undefined;
    const daylight = clockH >= 0 && !lampsOn(clockH, dayH);
    return (
        <div style={{ display: "contents", ...skyVars(clockH, gloom, dayH), ...(out ? (daylight ? { ...deadVars, "--day": 1 } : deadVars) : null) }}>
            {children}
        </div>
    );
};

export default BuildingSky;
