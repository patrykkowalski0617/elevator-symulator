import React, { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { ShaftSlowContext } from "../../context";
import { snowCover, roll } from "../../game/weather";
import { lastStrike, onStrike, useWeather } from "../../game/weatherStore";
import { setWear } from "../../game/winterwear";
import { runLook } from "../../game/variety";
import { BUILDING } from "../../layers";

/**
 * The weather on the body of the tower (the roof has its own, see Roof): a drift of snow at its foot and a veil over the whole house (fog, the gray of rain, the glare of a heat wave,
 * the ochre of dust, the frost on the edges). Both are single elements that are only faded or scaled, and they are
 * drawn only while there is something to show; the numbers come in steps of a tenth, so a change of weather is about ten small updates.
 */
const Veil = styled.div`
    position: absolute;
    inset: 0;
    z-index: ${BUILDING.veil};
    pointer-events: none;
    transition: opacity 1.2s linear;
    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;
const Drift = styled.div`
    position: absolute;
    left: -10px;
    right: -10px;
    bottom: -9px;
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
// the whole house is lit for a moment by a stroke of lightning (a light, cold flash over it)
const lit = keyframes`
    0% { opacity: 0; }
    4% { opacity: 0.38; }
    11% { opacity: 0.08; }
    17% { opacity: 0.3; }
    34% { opacity: 0.05; }
    100% { opacity: 0; }
`;
const Lit = styled.div`
    position: absolute;
    inset: 0;
    z-index: ${BUILDING.lightning};
    pointer-events: none;
    opacity: 0;
    background: rgba(214, 224, 255, 1);
    animation: ${lit} 1.05s linear forwards;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
        display: none;
    }
`;
const tenth = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 10) / 10;

const BuildingWeather: React.FC = () => {
    const sim = useContext(ShaftSlowContext);
    const wx = useWeather(sim.timeS);
    const f = wx.fx;
    const [strokeN, setStrokeN] = useState(() => (lastStrike() ? -1 : 0)); // (a stroke from before this house was drawn does not flash it)
    useEffect(() => onStrike(s => setStrokeN(s.n)), []);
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
    const layers: string[] = [];
    const fog = tenth(f.fog);
    const gray = tenth(f.rain * 0.9 + f.deck * 0.35);
    const haze = tenth(f.haze);
    const dust = tenth(f.dust);
    const cold = tenth(f.cold + f.snow * 0.4);
    if (fog > 0) {
        layers.push(`linear-gradient(0deg, rgba(222, 228, 236, ${0.4 * fog}), rgba(222, 228, 236, ${0.2 * fog}))`);
    }
    if (gray > 0) {
        layers.push(`linear-gradient(180deg, rgba(110, 160, 215, ${0.1 * gray}), rgba(150, 190, 235, ${0.05 * gray}))`);
    }
    if (haze > 0) {
        layers.push(`linear-gradient(0deg, rgba(255, 226, 170, ${0.16 * haze}), rgba(255, 240, 205, ${0.08 * haze}))`);
    }
    if (dust > 0) {
        layers.push(`linear-gradient(0deg, rgba(232, 190, 118, ${0.22 * dust}), rgba(238, 200, 136, ${0.14 * dust}))`);
    }
    return (
        <>
            {snow > 0.2 ? <Drift style={{ transform: `scaleY(${0.35 + 0.65 * snow})`, background: driftBackground(runLook("snowdrift")) }} /> : null}
            {layers.length || cold > 0 ? (
                <Veil style={{ background: layers.join(", ") || undefined, boxShadow: cold > 0 ? `inset 0 0 ${10 + 14 * cold}px rgba(225, 238, 255, ${0.45 * cold})` : undefined }} />
            ) : null}
            {strokeN > 0 && f.bolt > 0.5 ? <Lit key={strokeN} /> : null}
        </>
    );
};

export default BuildingWeather;
