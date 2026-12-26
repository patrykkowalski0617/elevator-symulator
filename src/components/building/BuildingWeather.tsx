import React, { useContext, useEffect, useRef } from "react";
import styled from "styled-components";
import { ShaftSlowContext } from "../../context";
import { snowCover, roll } from "../../game/weather";
import { useWeather } from "../../game/weatherStore";
import { setWear } from "../../game/winterwear";
import { runLook } from "../../game/variety";
import { BUILDING } from "../../layers";

/**
 * The weather at the tower: a drift of snow at its foot, below the ground floor (the roof has its own weather, see Roof), and what the people wear.
 * Nothing of the weather is ever drawn in front of the inside of the building: no fog, no veil, no flash of lightning over the floors.
 */
const Drift = styled.div`
    position: absolute;
    left: -10px;
    right: -10px;
    bottom: -16px; /* under the ground floor, never over it */
    height: 16px;
    z-index: ${BUILDING.snowdrift};
    pointer-events: none;
    transform-origin: 50% 100%;
    transition: transform 1.2s ease-out;
    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;
/** the shape of the drift round the foot of the tower: one of the 7 looks of the run (see variety.ts), a row of soft mounds of different width and height */
const driftBackground = (look: number): string => {
    const count = 6 + (look % 3);
    const mounds = Array.from({ length: count }, (_, i) => {
        const x = ((i + 0.5) / count) * 100 + (roll(look + 11, i, 1) - 0.5) * 7;
        const w = 8 + roll(look + 11, i, 2) * 6;
        const h = 70 + roll(look + 11, i, 3) * 30;
        const col = i % 2 ? "#f2f8ff" : "#ffffff";
        return `radial-gradient(ellipse ${w.toFixed(1)}% ${h.toFixed(0)}% at ${x.toFixed(1)}% 100%, ${col} 0 60%, transparent 62%)`;
    });
    return [...mounds, "linear-gradient(0deg, #e2effd 0 40%, transparent 40%)"].join(", ");
};
const BuildingWeather: React.FC = () => {
    const sim = useContext(ShaftSlowContext);
    const wx = useWeather(sim.timeS);
    const f = wx.fx;
    const snow = snowCover(wx.season, f);
    // hats and scarves (the people ask winterwear.ts)
    // (and an umbrella in the rain, snow on the head, sunglasses in the sun: the same store)
    // by the data of the weather (wx.cond): an umbrella from a light rain up, snow on the head in a snowfall, sunglasses where the UV index is 6 or more; the cold
    // has a margin (puts on at feels-like 8 degrees or less, takes off above 10) so that the day's swing of a few degrees does not make everybody dress and undress
    const c = wx.cond;
    const coldOn = useRef(false);
    coldOn.current = coldOn.current ? c.feelsC <= 10 : c.feelsC <= 8;
    const rainy = c.precip === "rain" && c.precipLevel !== "drizzle";
    const snowy = c.precip === "snow";
    const sunny = c.sunny && c.uvIndex >= 6;
    const dressed = coldOn.current;
    useEffect(() => {
        setWear({ cold: dressed, rain: rainy, snow: snowy, sun: sunny });
    }, [dressed, rainy, snowy, sunny]);
    return (
        <>
            {snow > 0.2 ? <Drift style={{ transform: `scaleY(${0.35 + 0.65 * snow})`, background: driftBackground(runLook("snowdrift")) }} /> : null}
        </>
    );
};

export default BuildingWeather;
