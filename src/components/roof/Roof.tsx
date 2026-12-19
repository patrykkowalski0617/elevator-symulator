import React, { useContext } from "react";
import { ShaftContext } from "../../context";
import { snowCover } from "../../game/weather";
import { useWeather } from "../../game/weatherStore";
import { runLook } from "../../game/variety";
import { RoofWrap, RoofShape, Eave, RoofSnow, RoofWet, Icicles } from "./RoofStyled";

/**
 * just a roof: wider than the building, with an overhanging eave. The weather is on it: snow lies on it in winter (more while it snows),
 * icicles hang from the eave in the cold, and the rain makes it dark. Each of them is one element that is only scaled or faded (nothing is repainted).
 */

// the lower edge of the snow in seven shapes: how deep every lump hangs (this roof has one of them for the whole run)
const LUMPS: number[][] = [
    [4, 6, 5, 6, 4], // 0 five smooth lumps
    [3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4], // 1 many small ones
    [5, 9, 5], // 2 two big drifts and a little
    [2, 3, 4, 5, 6, 7, 8], // 3 deeper to the left
    [8, 7, 6, 5, 4, 3, 2], // 4 deeper to the right
    [6, 2, 6, 2, 6, 2, 6, 2, 6], // 5 jagged
    [3, 3, 3, 3, 3, 3] // 6 an even thin edge
];
const snowPath = (look: number, down: number): string => {
    const lumps = LUMPS[look % LUMPS.length];
    const n = lumps.length;
    const x0 = 98.4;
    const x1 = 1.6;
    const step = (x0 - x1) / n;
    let d = `M5.2,${2 + down} C5.2,${0.2 + down} 6.8,${-0.8 + down} 9,${-0.8 + down} L91,${-0.8 + down} C93.2,${-0.8 + down} 94.8,${0.2 + down} 94.8,${2 + down} L${x0 + 0.2},${13 + down} L${x0},${15 + down}`;
    lumps.forEach((depth, i) => {
        const xa = x0 - step * i;
        const xb = x0 - step * (i + 1);
        d += ` Q${((xa + xb) / 2).toFixed(1)},${(15 + depth * 1.6 + down).toFixed(1)} ${xb.toFixed(1)},${15 + down}`;
    });
    return d + ` L${x1 - 0.2},${13 + down} L5.2,${2 + down} Z`;
};

const Roof: React.FC = () => {
    const { sim } = useContext(ShaftContext);
    const wx = useWeather(sim.timeS);
    const snow = snowCover(wx.season, wx.fx);
    const wet = Math.round(Math.min(1, wx.fx.rain * 1.2 + wx.fx.deck * 0.2) * 10) / 10;
    const ice = Math.round(Math.min(1, Math.max(0, (snow - 0.4) * 1.6, wx.fx.cold * 0.9)) * 10) / 10;
    return (
        <RoofWrap>
            <RoofShape>
                <RoofWet style={{ opacity: wet * 0.45 }} />
            </RoofShape>
            {snow > 0 ? (
                <RoofSnow viewBox="0 0 100 24" preserveAspectRatio="none" style={{ transform: `scaleY(${snow})` }}>
                    <defs>
                        <linearGradient id="roof-snow" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor="#ffffff" />
                            <stop offset="0.6" stopColor="#f2f8ff" />
                            <stop offset="1" stopColor="#d8e9fb" />
                        </linearGradient>
                        <filter id="roof-soft" x="-5%" y="-20%" width="110%" height="140%">
                            <feGaussianBlur stdDeviation="0.35 0.5" />
                        </filter>
                    </defs>
                    <g filter="url(#roof-soft)">
                        <path d={snowPath(runLook("roofsnow"), 1.4)} fill="#bcd8f6" />
                        <path d={snowPath(runLook("roofsnow"), 0)} fill="url(#roof-snow)" />
                    </g>
                </RoofSnow>
            ) : null}
            <Eave />
            <Icicles style={{ opacity: ice }} />
        </RoofWrap>
    );
};

export default Roof;
