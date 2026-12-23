import React, { useContext } from "react";
import { ShaftSlowContext } from "../../context";
import { Resolved, snowCover } from "../../game/weather";
import { useWeather } from "../../game/weatherStore";
import { runLook } from "../../game/variety";
import { RoofWrap, RoofShape, Eave, RoofSnow, RoofWet, Icicles } from "./RoofStyled";

/**
 * just a roof: wider than the building, with an overhanging eave. The weather is on it: snow lies on it in winter (more while it snows),
 * icicles hang from the eave in the cold, and the rain makes it dark. Each of them is one element that is only scaled or faded (nothing is repainted).
 */

// The snow lies in one or more patches. A patch is [from, to, lumps]: where it starts and ends on the roof (0..100, from the LEFT), and how deep
// every lump of its lower edge hangs (listed left to right). Some looks cover the whole roof, others only a part of it (a half, the middle,
// a few separate patches). Every look can also be mirrored, so the roof has twice as many looks (this roof has one of them for the whole run).
type Patch = [number, number, number[]];
const SHAPES: Patch[][] = [
    [[0, 100, [9, 7, 5, 3, 2, 2, 1]]], // 0 a big heap on the left, thinning out to the right
    [[0, 100, [2, 3, 8, 9, 4, 2]]], // 1 a heap left of the middle
    [[0, 100, [3, 3, 2, 2, 6, 9, 5]]], // 2 a heap toward the right
    [[0, 100, [8, 3, 7, 2, 4]]], // 3 uneven drifts across the whole roof
    [[0, 100, [2, 3, 2, 9, 4, 2, 2]]], // 4 one mound just right of the middle
    [[0, 55, [7, 5, 8, 4, 3]]], // 5 only the left half
    [[60, 100, [4, 8, 6, 3]]], // 6 only the right 40%
    [[28, 72, [4, 7, 8, 5, 3]]], // 7 a patch in the middle
    [[0, 30, [8, 5, 3]], [55, 100, [3, 6, 9, 5, 4]]], // 8 a patch at the left edge and a bigger one on the right, bare between
    [[12, 38, [6, 8, 4]], [62, 88, [4, 7, 5]]], // 9 two clumps, the ridge bare at both ends
    [[0, 22, [9, 6]], [38, 52, [4, 5]], [70, 100, [2, 3, 2, 1]]] // 10 three small patches
];
export const ROOF_SNOW_LOOKS = SHAPES.length * 2;
const patchPath = (lo: number, hi: number, lumpsLR: number[], down: number): string => {
    const X = (x: number) => (lo + (x * (hi - lo)) / 100).toFixed(1);
    const lumps = [...lumpsLR].reverse(); // the path runs from the right edge to the left
    const n = lumps.length;
    const x0 = 98.4;
    const x1 = 1.6;
    const step = (x0 - x1) / n;
    let d = `M${X(5.2)},${2 + down} C${X(5.2)},${0.2 + down} ${X(6.8)},${-0.8 + down} ${X(9)},${-0.8 + down} L${X(91)},${-0.8 + down} C${X(93.2)},${-0.8 + down} ${X(94.8)},${0.2 + down} ${X(94.8)},${2 + down} L${X(x0 + 0.2)},${13 + down} L${X(x0)},${15 + down}`;
    lumps.forEach((depth, i) => {
        const xa = x0 - step * i;
        const xb = x0 - step * (i + 1);
        d += ` Q${X((xa + xb) / 2)},${(15 + depth * 1.6 + down).toFixed(1)} ${X(xb)},${15 + down}`;
    });
    return d + ` L${X(x1 - 0.2)},${13 + down} L${X(5.2)},${2 + down} Z`;
};
const snowPath = (look: number, down: number): string => {
    const mirrored = look >= SHAPES.length;
    const patches = SHAPES[look % SHAPES.length];
    return patches
        .map(([from, to, lumps]) => (mirrored ? patchPath(100 - to, 100 - from, [...lumps].reverse(), down) : patchPath(from, to, lumps, down)))
        .join(" ");
};

/** wx: the weather to show instead of the game's (the weather preview of the catalog) */
const Roof: React.FC<{ wx?: Resolved; compact?: boolean }> = ({ wx: given, compact }) => {
    const sim = useContext(ShaftSlowContext);
    const live = useWeather(sim.timeS);
    const wx = given || live;
    const snow = snowCover(wx.season, wx.fx);
    const wet = Math.round(Math.min(1, wx.fx.rain * 1.2 + wx.fx.deck * 0.2) * 10) / 10;
    const ice = Math.round(Math.min(1, Math.max(0, (snow - 0.4) * 1.6, wx.fx.cold * 0.9)) * 10) / 10;
    return (
        <RoofWrap compact={compact}>
            <RoofShape compact={compact}>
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
            <Eave compact={compact} />
            <Icicles compact={compact} style={{ opacity: ice }} />
        </RoofWrap>
    );
};

export default Roof;
