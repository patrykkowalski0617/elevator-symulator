import React from "react";
import styled, { keyframes } from "styled-components";

// Life on the walls. Every floor gets exactly ONE little thing, drawn from the pool below when the floor is built (a new game, or the
// building growing) and kept for as long as the floor stands; it is never the same as on the floor below. Only the skirting board
// runs along every wall. Everything is static and painted in translucent dark or light, so it works on every wall hue,
// except the spider, who is the one thing that moves (a little, now and then).
// The lamp of every floor is drawn the same way: a little weaker or stronger, and a slightly different shade of white.

export type WallKind = "cobweb" | "spider" | "crack" | "stain" | "damp" | "scuff" | "flake" | "faded" | "board" | "halo" | "extinguisher";
export const WALL_KINDS: WallKind[] = ["cobweb", "spider", "crack", "stain", "damp", "scuff", "flake", "faded", "board", "halo", "extinguisher"];

type Pick = { kind: WallKind; side: "left" | "right"; u: number; v: number };

// a floor never gets the same thing as its neighbours, nor one that looks much like it (webs, blotches)
const FAMILY: { [k: string]: string } = { cobweb: "web", spider: "web", stain: "blot", damp: "blot", halo: "blot", scuff: "blot" };
const fam = (k: string) => FAMILY[k] || k;
const shuffle = <T extends unknown>(a: T[]): T[] => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
};
// the cards are dealt from a shuffled deck by the number of the floor (not by the order the floors happen to be drawn in),
// so a kind comes back only after all the others have been dealt; the seam between two decks is checked too
const deal = <T extends unknown>(deck: T[], key: (t: T) => string, same: (a: string, b: string) => boolean) => {
    const seq: T[] = [];
    return (i: number): T => {
        while (seq.length <= i) {
            let next = shuffle(deck);
            for (let tries = 0; tries < 60; tries++) {
                const ok = next.every((c, n) => {
                    const before = n === 0 ? seq[seq.length - 1] : next[n - 1];
                    return !before || !same(key(before), key(c));
                });
                if (ok) {
                    break;
                }
                next = shuffle(deck);
            }
            seq.push(...next);
        }
        return seq[i];
    };
};
let wallDeck = deal<WallKind>(WALL_KINDS, k => k, (a, b) => fam(a) === fam(b));
const sides = new Map<number, Pick>();

// the draw for one floor: the same for both of its lobbies
export const wallPick = (floor: number): Pick => {
    let p = sides.get(floor);
    if (!p) {
        const kind = wallDeck(floor);
        // the hall call panel is in the left lobby, so its grubby halo is too
        p = { kind, side: kind === "halo" || Math.random() < 0.5 ? "left" : "right", u: Math.random(), v: Math.random() };
        sides.set(floor, p);
    }
    return p;
};

// the bulb of a floor: how strong its light is and what shade (rgb of the ceiling glow, and how far the lamp itself turns round the colour wheel), kept like the wall thing
export type Bulb = { k: number; rgb: string; hue: number };
const BULBS: Bulb[] = [
    { k: 1, rgb: "255, 190, 105", hue: 0 }, // the usual warm white
    { k: 0.55, rgb: "255, 176, 90", hue: -4 }, // a weak, tired bulb
    { k: 1.5, rgb: "255, 205, 125", hue: 6 }, // a strong one
    { k: 0.9, rgb: "255, 224, 170", hue: 14 }, // a paler, neutral white
    { k: 1.1, rgb: "205, 225, 255", hue: 170 }, // a cold, bluish tube
    { k: 0.85, rgb: "255, 165, 70", hue: -14 }, // an old orange bulb
    { k: 1.0, rgb: "230, 235, 150", hue: 32 } // a yellow-green one
];
let bulbDeck = deal<Bulb>(BULBS, b => b.rgb, (a, b) => a === b);
export const bulbOf = (floor: number): Bulb => bulbDeck(floor);

// a new game: deal everything again
export const resetWalls = () => {
    sides.clear();
    wallDeck = deal<WallKind>(WALL_KINDS, k => k, (a, b) => fam(a) === fam(b));
    bulbDeck = deal<Bulb>(BULBS, b => b.rgb, (a, b) => a === b);
};

const spiderDrop = keyframes`
    0%, 38% { transform: translateY(0); }
    52%, 70% { transform: translateY(11px); }
    86%, 100% { transform: translateY(0); }
`;

const Layer = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
    /* the skirting board: a dark line with a light edge above it */
    &::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: rgba(0, 0, 0, 0.16);
        border-top: 1px solid rgba(255, 255, 255, 0.07);
    }
    i {
        position: absolute;
        display: block;
        font-style: normal;
    }
    svg {
        position: absolute;
        overflow: visible;
    }
    .spider {
        position: absolute;
        top: 0;
        animation: ${spiderDrop} 16s ease-in-out infinite;
        u {
            position: absolute;
            left: 0;
            top: -14px;
            width: 1px;
            height: 17px;
            background: rgba(255, 255, 255, 0.3);
        }
        b {
            position: absolute;
            left: -2px;
            top: 3px;
            width: 5px;
            height: 4px;
            border-radius: 50%;
            background: rgba(20, 18, 22, 0.75);
            box-shadow: -2px 1px 0 -1px rgba(20, 18, 22, 0.6), 3px 1px 0 -1px rgba(20, 18, 22, 0.6);
        }
    }
`;

const Web = ({ right }: { right: boolean }) => (
    <svg width="22" height="22" viewBox="0 0 22 22" style={{ top: 0, [right ? "right" : "left"]: 0, transform: right ? "scaleX(-1)" : undefined }}>
        <g fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="0.7" strokeLinecap="round">
            <path d="M0 0 L21 3 M0 0 L16 14 M0 0 L4 21" />
            <path d="M10 1.4 Q9 6 7.6 7.6 Q5 9 1.4 10" />
            <path d="M15 2.2 Q12.5 9 8.5 11.5 Q6 13 3 15" />
            <path d="M19 3 Q15 11 11.5 15 Q8 18 4 19.5" />
        </g>
    </svg>
);

// the widest each thing is, in pixels (to keep it clear of the windows)
const WIDTH: { [k in WallKind]: number } = { cobweb: 22, spider: 22, crack: 14, stain: 40, damp: 50, scuff: 20, flake: 16, faded: 24, board: 32, halo: 40, extinguisher: 10 };

export const WallWear = ({
    floor,
    side,
    width,
    height,
    windows,
    alarm = false
}: {
    floor: number;
    side: "left" | "right";
    // the size of this lobby in pixels, and where its windows are (percent of the width): the thing is put where there is room
    width: number;
    height: number;
    windows: number[];
    alarm?: boolean;
}) => {
    const p = wallPick(floor);
    if (p.side !== side) {
        return <Layer />;
    }
    const w = Math.max(60, width);
    const s = Math.min(1, Math.max(0.55, (height - 4) / 70));
    // free places along the wall (in percent), not in the way of a window, the stairs, or the floor number
    const lo = side === "left" ? ((46 + 8) / w) * 100 : 8;
    const hi = side === "left" ? 90 : 62;
    const free: number[] = [];
    for (let x = Math.ceil(lo); x <= hi; x += 3) {
        const half = (WIDTH[p.kind] * s) / 2 + 4;
        if (windows.every(at => (Math.abs(x - at) * w) / 100 > 13 + half)) {
            free.push(x);
        }
    }
    const at = free.length ? free[Math.floor(p.u * free.length)] : lo;
    const k = p.kind;
    const scale = (origin: string): React.CSSProperties => ({ transform: `scale(${s})`, transformOrigin: origin });
    return (
        <Layer data-wall={k}>
            {k === "cobweb" ? <Web right={side === "right"} /> : null}
            {k === "spider" ? (
                <>
                    <Web right={side === "right"} />
                    <div className="spider" style={{ [side === "right" ? "right" : "left"]: 13 }}>
                        <u />
                        <b />
                    </div>
                </>
            ) : null}
            {k === "crack" ? (
                <svg width="14" height="40" viewBox="0 0 14 40" style={{ top: 0, left: at + "%", ...scale("50% 0%") }}>
                    <path d="M7 0 L5 7 L8 13 L5 20 L7 24 M8 13 L12 18" fill="none" stroke="rgba(0,0,0,0.24)" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M8 0.5 L6 7.5 L9 13.5 L6 20.5" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                </svg>
            ) : null}
            {k === "stain" ? (
                <i
                    style={{
                        top: 0,
                        left: at + "%",
                        width: 40,
                        height: 22,
                        background: "radial-gradient(ellipse at 50% 0%, rgba(70, 50, 20, 0.22), rgba(70, 50, 20, 0.09) 55%, rgba(70, 50, 20, 0) 75%)",
                        ...scale("50% 0%")
                    }}
                />
            ) : null}
            {k === "damp" ? (
                <i
                    style={{
                        bottom: 3,
                        left: at + "%",
                        width: 50,
                        height: 10,
                        background: "radial-gradient(ellipse at 50% 100%, rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0.08) 60%, rgba(0, 0, 0, 0) 78%)",
                        ...scale("50% 100%")
                    }}
                />
            ) : null}
            {k === "scuff" ? (
                <i
                    style={{
                        bottom: 6,
                        left: at + "%",
                        width: 20,
                        height: 6,
                        background: "radial-gradient(ellipse, rgba(0, 0, 0, 0.18), rgba(0, 0, 0, 0) 70%)",
                        transform: `rotate(${(p.v - 0.5) * 24}deg) scale(${s})`
                    }}
                />
            ) : null}
            {k === "flake" ? (
                <>
                    <i
                        style={{
                            top: "34%",
                            left: at + "%",
                            width: 16,
                            height: 11,
                            background: "rgba(225, 218, 200, 0.22)",
                            clipPath: "polygon(8% 30%, 40% 0, 78% 12%, 100% 55%, 70% 100%, 25% 88%, 0 60%)",
                            ...scale("0% 0%")
                        }}
                    />
                    <i style={{ bottom: 4, left: `calc(${at}% + 4px)`, width: 5, height: 3, borderRadius: "50% 40% 50% 40%", background: "rgba(235, 230, 215, 0.4)" }} />
                </>
            ) : null}
            {k === "faded" ? (
                <i
                    style={{
                        top: "28%",
                        left: at + "%",
                        width: 24,
                        height: 30,
                        background: "rgba(0, 0, 0, 0.1)",
                        boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.07)",
                        ...scale("0% 0%")
                    }}
                >
                    {/* the nail that is left */}
                    <i style={{ left: 11, top: -3, width: 2, height: 2, borderRadius: "50%", background: "rgba(30, 28, 26, 0.55)" }} />
                </i>
            ) : null}
            {k === "board" ? (
                <i
                    style={{
                        top: "30%",
                        left: at + "%",
                        width: 32,
                        height: 22,
                        boxSizing: "border-box",
                        border: "2px solid rgba(60, 42, 26, 0.6)",
                        background: "rgba(172, 134, 88, 0.55)",
                        ...scale("0% 0%")
                    }}
                >
                    <i style={{ left: 2, top: 2, width: 10, height: 8, background: "rgba(245, 240, 225, 0.8)", transform: "rotate(-4deg)" }} />
                    <i style={{ left: 14, top: 3, width: 8, height: 11, background: "rgba(240, 228, 150, 0.8)", transform: "rotate(3deg)" }} />
                    <i style={{ left: 23, top: 2, width: 5, height: 6, background: "rgba(245, 240, 225, 0.8)" }} />
                    <i style={{ left: 5, top: 1, width: 2, height: 2, borderRadius: "50%", background: "#c0392b" }} />
                    <i style={{ left: 17, top: 2, width: 2, height: 2, borderRadius: "50%", background: "#2e7d9a" }} />
                </i>
            ) : null}
            {k === "halo" ? (
                <i
                    style={{
                        top: "2%",
                        right: -6,
                        width: 44,
                        height: 58,
                        background: "radial-gradient(ellipse at 70% 40%, rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.08) 55%, rgba(0, 0, 0, 0) 78%)",
                        ...scale("100% 0%")
                    }}
                />
            ) : null}
            {k === "extinguisher" ? (
                <i style={{ bottom: 6, left: at + "%", width: 10, height: 20, ...scale("50% 100%") }} title="Fire extinguisher">
                    <i style={{ left: 3, top: -3, width: 4, height: 3, background: "#2b2b2b" }} />
                    <i style={{ left: 7, top: -1, width: 5, height: 2, background: "#2b2b2b", borderRadius: 1 }} />
                    <i
                        style={{
                            left: 0,
                            top: 0,
                            width: 10,
                            height: 20,
                            borderRadius: "3px 3px 2px 2px",
                            background: "#b3382c",
                            boxShadow: alarm ? "0 0 6px 1px rgba(255, 60, 40, 0.8)" : "inset -2px 0 0 rgba(0, 0, 0, 0.18)"
                        }}
                    />
                    <i style={{ left: 2, top: 8, width: 6, height: 5, background: "#eee6d2" }} />
                    <i style={{ left: -1, top: 4, width: 12, height: 1, background: "rgba(40,40,40,0.8)" }} />
                </i>
            ) : null}
        </Layer>
    );
};
