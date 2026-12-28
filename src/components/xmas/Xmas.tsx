import React, { useContext, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { BUILDING, PANEL } from "../../layers";
import { t } from "../../i18n";

/**
 * Christmas decorations of the building: tangled strings of colored lights along the roof, down both outer walls and over the catalog buttons,
 * and a tree with presents by the stairs. They are there only in December (by the clock of the player's device), and the player can switch
 * them off (the checkbox in the catalog, on the Christmas tab). The lights follow the light of the building (BuildingSky): they glow stronger
 * after dark, and they go out in a power cut (BuildingSky sets --xmas to 0 then).
 */
const KEY = "lift-xmas-off";
const listeners = new Set<() => void>();
export const isDecember = (): boolean => new Date().getMonth() === 11;
/** December, and the player has not switched them off */
export const xmasOn = (): boolean => {
    try {
        return isDecember() && window.localStorage.getItem(KEY) !== "1";
    } catch (e) {
        return isDecember();
    }
};
export const xmasOff = (): boolean => {
    try {
        return window.localStorage.getItem(KEY) === "1";
    } catch (e) {
        return false;
    }
};
export const setXmasOff = (off: boolean) => {
    try {
        window.localStorage.setItem(KEY, off ? "1" : "0");
    } catch (e) {
        // private mode: the choice is not kept
    }
    listeners.forEach(f => f());
};
/** are the decorations on (rerenders the component when the player switches them) */
/** a part of the page that never has decorations (the little tower of the weather preview) */
export const NoXmas = React.createContext(false);
export const useXmas = (): boolean => {
    const none = useContext(NoXmas);
    const [on, setOn] = useState(xmasOn);
    useEffect(() => {
        const f = () => setOn(xmasOn());
        listeners.add(f);
        f();
        return () => {
            listeners.delete(f);
        };
    }, []);
    return on && !none;
};

const COLORS = ["#ff3b3b", "#ffd23b", "#3bd16f", "#3b9bff", "#ff5fd0", "#ff9a2e"];
const twinkle = keyframes`
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
`;
// the same dice every time, so that a string never changes its tangle between two renders
const dice = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** one bulb with a socket, hanging off the wire at an angle of its own; the glass has a highlight and glows (stronger at night) */
const Bulb = styled.i`
    position: absolute;
    display: block;
    width: 6px;
    height: 12px;
    margin-left: -3px;
    transform-origin: 50% 0;
    pointer-events: none;
    /* the glass */
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 3px;
        width: 6px;
        height: 8px;
        border-radius: 50% 50% 55% 55% / 40% 40% 60% 60%;
        background: radial-gradient(ellipse 28% 24% at 32% 30%, rgba(255, 255, 255, 0.95) 0 70%, transparent 100%), radial-gradient(circle at 50% 60%, var(--c), color-mix(in srgb, var(--c) 70%, #000));
        box-shadow: 0 0 calc(2px + var(--night, 0) * 6px) calc(var(--night, 0) * 1.5px) var(--c);
    }
    /* the socket: a dark cap with a ridge */
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        top: 0;
        width: 4px;
        height: 3.5px;
        border-radius: 1px 1px 0 0;
        background: repeating-linear-gradient(180deg, #4a4a4a 0 1px, #1f1f1f 1px 2px);
    }
`;

/** the twinkling is done by three groups of bulbs, not by every bulb: three animated layers per string instead of dozens */
const Phase = styled.div`
    position: absolute;
    inset: 0;
    will-change: opacity;
    animation: ${twinkle} 1.7s ease-in-out infinite;
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const Layer = styled.div.attrs({ "data-probe": "xmas" })`
    position: absolute;
    pointer-events: none;
    opacity: var(--xmas, 1);
    transition: opacity 0.25s;
    svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
    }
`;

/**
 * A tangled string of lights: the bulbs are scattered around the line the string follows (a little off it, hanging at their own angles), and the wire runs
 * through all of them in uneven arcs with a loop here and there. The picture is drawn in a w x h box (about pixels) that is stretched over its layer.
 */
const Garland: React.FC<{ w: number; h: number; line: [number, number][]; n: number; seed: number; scatter: number; loops?: number; scale?: number }> = React.memo(({
    w,
    h,
    line,
    n,
    seed,
    scatter,
    loops = 0.25,
    scale = 1
}) => {
    const { pts, path, rot } = useMemo(() => {
        const rnd = dice(seed);
        // the line, measured: where each bulb sits along it
        const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
        const total = lens.reduce((a, b) => a + b, 0);
        const at = (d: number): [number, number] => {
            let k = 0;
            while (k < lens.length - 1 && d > lens[k]) {
                d -= lens[k++];
            }
            const t = lens[k] ? Math.min(1, d / lens[k]) : 0;
            return [line[k][0] + (line[k + 1][0] - line[k][0]) * t, line[k][1] + (line[k + 1][1] - line[k][1]) * t];
        };
        const pts: [number, number][] = Array.from({ length: n }, (_, i) => {
            const [x, y] = at(((i + 0.5 + (rnd() - 0.5) * 0.7) / n) * total);
            return [x + (rnd() - 0.5) * 2 * scatter, y + (rnd() - 0.5) * 2 * scatter];
        });
        let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let i = 1; i < pts.length; i++) {
            const [px, py] = pts[i - 1];
            const [qx, qy] = pts[i];
            const dx = qx - px;
            const dy = qy - py;
            const len = Math.hypot(dx, dy) || 1;
            const tx = dx / len;
            const ty = dy / len;
            const nx = -ty;
            const ny = tx;
            const sag = (rnd() - 0.35) * 2 * scatter + 2;
            if (rnd() < loops) {
                // overshoot on both ends: the wire curls into a loop
                const o = len * 0.9 + scatter;
                d += ` C${(px + tx * o + nx * sag * 1.6).toFixed(1)} ${(py + ty * o + ny * sag * 1.6).toFixed(1)} ${(qx - tx * o + nx * sag * 1.6).toFixed(1)} ${(qy - ty * o + ny * sag * 1.6).toFixed(1)} ${qx.toFixed(1)} ${qy.toFixed(1)}`;
            } else {
                d += ` Q${((px + qx) / 2 + nx * sag).toFixed(1)} ${((py + qy) / 2 + ny * sag).toFixed(1)} ${qx.toFixed(1)} ${qy.toFixed(1)}`;
            }
        }
        // each bulb hangs at an angle of its own
        const rot = pts.map(() => Math.round((rnd() - 0.5) * 110));
        return { pts, path: d, rot };
    }, [w, h, line, n, seed, scatter, loops]);
    return (
        <>
            <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
                <path d={path} fill="none" stroke="#10231a" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
                <path d={path} fill="none" stroke="rgba(120,170,130,0.35)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </svg>
            {[0, 1, 2].map(g => (
                <Phase key={g} style={{ animationDelay: `${-g * 0.57}s` }}>
                    {pts.map(([x, y], i) =>
                        i % 3 !== g ? null : (
                <Bulb
                    key={i}
                    style={
                        {
                            left: `${(x / w) * 100}%`,
                            top: `${(y / h) * 100}%`,
                            transform: `rotate(${rot[i]}deg) scale(${scale})`,
                            ["--c" as any]: COLORS[(i + seed) % COLORS.length]
                        } as React.CSSProperties
                    }
                />
                        )
                    )}
                </Phase>
            ))}
        </>
    );
});

// the same box as the roof (see RoofWrap), so that the lights lie exactly on it
const RoofLayer = styled(Layer)`
    z-index: ${BUILDING.garland};
    left: -30px;
    right: -30px;
    bottom: calc(100% - 2px);
    height: 30px;
    @media (max-width: 820px) {
        left: -12px;
        right: -12px;
    }
`;
const WallLayer = styled(Layer)`
    z-index: ${BUILDING.garland};
    top: -6px;
    bottom: -6px;
    width: 18px;
    &[data-side="left"] {
        left: -14px;
    }
    &[data-side="right"] {
        right: -14px;
    }
    @media (max-width: 820px) {
        width: 10px;
        &[data-side="left"] {
            left: -6px;
        }
        &[data-side="right"] {
            right: -6px;
        }
    }
`;

const ROOF_RIDGE: [number, number][] = [[0, 24], [35, 4], [665, 4], [700, 24]];
const ROOF_EAVE: [number, number][] = [[0, 24], [700, 24]];
/** lights along the roof: one string over the ridge and the slopes, one along the eave */
export const XmasRoof: React.FC = React.memo(() => (
    <RoofLayer>
        <Garland w={700} h={30} line={ROOF_RIDGE} n={30} seed={3} scatter={3.5} />
        <Garland w={700} h={30} line={ROOF_EAVE} n={34} seed={11} scatter={2.5} loops={0.3} />
    </RoofLayer>
));

/** lights down the outer walls: a string on each side, tangled */
export const XmasWalls: React.FC<{ numberOfFloors: number }> = React.memo(({ numberOfFloors }) => {
    const h = numberOfFloors * 70;
    const line = useMemo<[number, number][]>(() => [[11, 2], [11, h - 2]], [h]);
    return (
        <>
            {(["left", "right"] as const).map((side, s) => (
                <WallLayer key={side} data-side={side}>
                    <Garland w={18} h={h} line={line} n={numberOfFloors * 4 + 2} seed={5 + s * 7} scatter={4} loops={0.3} />
                </WallLayer>
            ))}
        </>
    );
});

const ButtonLayer = styled(Layer)`
    inset: 0;
    z-index: ${PANEL.garland};
    overflow: hidden;
`;
const BTN_LINE: [number, number][] = [[2, 4], [118, 4]];
const BTN_LINE2: [number, number][] = [[2, 28], [118, 28]];
/** a small string over a button (inside it, along its edges); the button must be position: relative */
export const XmasButton: React.FC<{ seed?: number }> = ({ seed = 2 }) => {
    const on = useXmas();
    return on ? (
        <ButtonLayer aria-hidden>
            <Garland w={120} h={32} line={BTN_LINE} n={6} seed={seed} scatter={2} loops={0.2} scale={0.6} />
            <Garland w={120} h={32} line={BTN_LINE2} n={6} seed={seed + 4} scatter={2} loops={0.2} scale={0.6} />
        </ButtonLayer>
    ) : null;
};

// ---- the tree ------------------------------------------------------------
const TreeSvg = styled.svg`
    position: absolute;
    bottom: 1px;
    height: 74%;
    max-height: 58px;
    aspect-ratio: 40 / 48;
    z-index: ${BUILDING.onFloor};
    pointer-events: none;
    overflow: visible;
    g[data-b] {
        animation: ${twinkle} 1.5s ease-in-out infinite;
        opacity: var(--xmas, 1);
    }
    @media (prefers-reduced-motion: reduce) {
        g[data-b] {
            animation: none;
        }
    }
`;

/** the tree by the foot of the stairs, with a star, lights, and presents under it */
export const XmasTree: React.FC<{ style?: React.CSSProperties }> = React.memo(({ style }) => (
    <TreeSvg viewBox="0 0 40 48" style={style} aria-label={t("Christmas tree")} data-probe="xmas">
        <title>{t("Christmas tree")}</title>
        {/* the trunk and the three tiers */}
        <rect x="17" y="40" width="6" height="8" fill="#6b4422" />
        <polygon points="20,7 9,22 31,22" fill="#2f8a4a" />
        <polygon points="20,14 6,32 34,32" fill="#27763e" />
        <polygon points="20,23 3,44 37,44" fill="#1f6633" />
        {/* a string of lights zigzagging down it */}
        <path d="M14 18 L26 18 M11 27 L29 27 M8 37 L32 37" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" fill="none" />
        {[
            [16, 15], [24, 20], [20, 11], [13, 26], [27, 28], [19, 30], [10, 36], [22, 37], [31, 40], [16, 42], [26, 43], [20, 21]
        ].reduce<number[][][]>((g, p, i) => (g[i % 2].push([...p, i]), g), [[], []]).map((grp, g) => (
            <g key={g} data-b style={{ animationDelay: `${-g * 0.75}s` }}>
                {grp.map(([x, y, i]) => (
                    <circle key={i} cx={x} cy={y} r="1.6" fill={COLORS[i % COLORS.length]} />
                ))}
            </g>
        ))}
        {/* the star */}
        <polygon points="20,0.5 21.4,4.2 25.3,4.4 22.2,6.8 23.3,10.6 20,8.4 16.7,10.6 17.8,6.8 14.7,4.4 18.6,4.2" fill="#ffd23b" stroke="#e0a800" strokeWidth="0.4" />
        {/* the presents */}
        <rect x="1" y="41" width="9" height="7" fill="#d93a3a" />
        <rect x="4.6" y="41" width="1.8" height="7" fill="#ffe27a" />
        <rect x="1" y="44" width="9" height="1.6" fill="#ffe27a" />
        <rect x="30" y="43" width="8" height="5" fill="#3b7bd9" />
        <rect x="33.1" y="43" width="1.8" height="5" fill="#fff" />
    </TreeSvg>
));
