import React from "react";
import styled, { keyframes } from "styled-components";

// Life on the walls, in two kinds. Very subtle things (a crack, a stain, damp, scuffs, a flake of paint, a faded square, a grubby halo
// round the call panel): 1 or 2 on a floor. Less subtle things (a cobweb, a spider on its thread, a notice board, a fire extinguisher):
// none or 1 on a floor. They are drawn when the floor is built (a new game, or the building growing) and kept for as long as the
// floor stands, dealt from shuffled decks so that neighbouring floors never get the same thing, nor (for the louder ones) one that looks like it: a cobweb and a spider.
// Only the skirting board runs along every wall. Everything is static and painted in translucent dark or light, so it works
// on every wall hue, except the spider, who is the one thing that moves (a little, now and then).
// The lamp of every lobby is dealt the same way: a little weaker or stronger, and a slightly different shade of white.

export type WallKind = "cobweb" | "spider" | "crack" | "stain" | "damp" | "scuff" | "flake" | "faded" | "board" | "halo" | "extinguisher";
// a card of the deck: the kind and which of its variants (cracks and discolourations come in many, and so they are dealt more often)
export type Card = { kind: WallKind; n: number };
export const CRACKS = 5;
export const STAINS = 7;
const cards = (kind: WallKind, count: number): Card[] => Array.from({ length: count }, (_, n) => ({ kind, n }));
export const SUBTLE_CARDS: Card[] = [
    ...cards("crack", CRACKS),
    ...cards("stain", STAINS),
    ...(["damp", "scuff", "flake", "faded", "halo"] as WallKind[]).map(kind => ({ kind, n: 0 }))
];
export const SUBTLE_KINDS: WallKind[] = ["crack", "stain", "damp", "scuff", "flake", "faded", "halo"];
export const LOUDER_KINDS: WallKind[] = ["cobweb", "spider", "board", "extinguisher"];

type Pick = { kind: WallKind; n: number; side: "left" | "right"; u: number; v: number };

// a floor never gets the same thing as its neighbours, nor (for the louder ones) one that looks like it: a cobweb and a spider (webs, blotches)
const FAMILY: { [k: string]: string } = { cobweb: "web", spider: "web" };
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
            // of a few hundred shuffles take the one with the fewest neighbours that look alike (the seam to the last deck counts triple,
            // and the very same card next to itself is never accepted)
            let next = shuffle(deck);
            let best = Infinity;
            for (let tries = 0; tries < 300 && best > 0; tries++) {
                const cand = shuffle(deck);
                let bad = 0;
                cand.forEach((c, n) => {
                    const before = n === 0 ? seq[seq.length - 1] : cand[n - 1];
                    if (before && key(before) === key(c)) {
                        bad += 1000;
                    } else if (before && same(key(before), key(c))) {
                        bad += n === 0 ? 3 : 1;
                    }
                });
                if (bad < best) {
                    best = bad;
                    next = cand;
                }
            }
            seq.push(...next);
        }
        return seq[i];
    };
};
const newDecks = () => ({
    // two neighbours are never the same kind (two cracks in a row, even different ones, would look like one)
    subtle: deal<Card>(SUBTLE_CARDS, c => c.kind + c.n, (x, y) => x.replace(/\d+$/, "") === y.replace(/\d+$/, "")),
    louder: deal<Card>(LOUDER_KINDS.map(kind => ({ kind, n: 0 })), c => c.kind, (x, y) => fam(x) === fam(y))
});
let decks = newDecks();
const drawn = new Map<number, Pick[]>();

// the draw for one floor: 1 or 2 very subtle things and 0 or 1 less subtle one, the same for both of its lobbies. Two things never share
// a lobby when they can be on both (they alternate); the call panel is in the left lobby, so its grubby halo is too
export const wallPicks = (floor: number): Pick[] => {
    let list = drawn.get(floor);
    if (!list) {
        // two cards of the subtle deck are kept for every floor, one of the louder deck: by the number of the floor, not by the order of drawing
        const kinds: Card[] = [];
        const nSubtle = Math.random() < 0.6 ? 1 : 2;
        for (let j = 0; j < nSubtle; j++) {
            kinds.push(decks.subtle(floor * 2 + j));
        }
        if (Math.random() < 0.45) {
            kinds.push(decks.louder(floor));
        }
        let side: "left" | "right" = Math.random() < 0.5 ? "left" : "right";
        list = kinds.map(({ kind, n }) => {
            const at: "left" | "right" = kind === "halo" ? "left" : side;
            side = at === "left" ? "right" : "left";
            return { kind, n, side: at, u: Math.random(), v: Math.random() };
        });
        drawn.set(floor, list);
    }
    return list;
};

// the bulb of a floor: how strong its light is and what shade (rgb of the ceiling glow, and how far the lamp itself turns round the colour wheel), kept like the wall thing
export type Bulb = { k: number; rgb: string; hue: number };
// not many kinds, and not far from each other: the usual warm bulb (twice in the deck, so it is the most common), and four that are
// only a little weaker, stronger, paler or more orange
const BULBS: Bulb[] = [
    { k: 1, rgb: "255, 190, 105", hue: 0 },
    { k: 1, rgb: "255, 190, 105", hue: 0 },
    { k: 0.78, rgb: "255, 182, 98", hue: -4 }, // a little weaker
    { k: 1.25, rgb: "255, 198, 112", hue: 4 }, // a little stronger
    { k: 0.95, rgb: "255, 212, 150", hue: 12 }, // a little paler
    { k: 0.9, rgb: "255, 172, 84", hue: -10 } // a little more orange
];
const bulbKey = (b: Bulb) => [b.k, b.rgb, b.hue].join();
let bulbDeck = deal<Bulb>(BULBS, bulbKey, (x, y) => x === y);
// the two lobbies of a floor have a lamp each: half the time the same bulb, otherwise a different one
const rightBulbs = new Map<number, Bulb>();
export const bulbOf = (floor: number, side: "left" | "right" = "left"): Bulb => {
    const left = bulbDeck(floor);
    if (side === "left") {
        return left;
    }
    let right = rightBulbs.get(floor);
    if (!right) {
        const others = BULBS.filter(x => bulbKey(x) !== bulbKey(left));
        right = Math.random() < 0.5 ? left : others[Math.floor(Math.random() * others.length)];
        rightBulbs.set(floor, right);
    }
    return right;
};

// a new game: deal everything again
export const resetWalls = () => {
    drawn.clear();
    decks = newDecks();
    bulbDeck = deal<Bulb>(BULBS, bulbKey, (x, y) => x === y);
    rightBulbs.clear();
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
const WIDTH: { [k in WallKind]: number } = { cobweb: 22, spider: 22, crack: 46, stain: 40, damp: 50, scuff: 20, flake: 16, faded: 24, board: 32, halo: 40, extinguisher: 10 };

// five cracks: a branching one, a long diagonal hairline, a star where something hit the wall, one along the ceiling, one with a chipped bit
const CRACK_SHAPES: { w: number; h: number; d: string; light?: string; chip?: string }[] = [
    { w: 14, h: 40, d: "M7 0 L5 7 L8 13 L5 20 L7 24 M8 13 L12 18", light: "M8 0.5 L6 7.5 L9 13.5 L6 20.5" },
    { w: 14, h: 44, d: "M2 0 L5 9 L4 16 L9 27 L8 34 L12 44", light: "M3 0.5 L6 9.5 L5 16.5 L10 27.5" },
    { w: 16, h: 24, d: "M8 0 L8 10 M8 10 L2 16 M8 10 L14 17 M8 10 L7 22 M8 10 L11 6" },
    { w: 46, h: 10, d: "M0 2 L9 4 L15 2 L24 5 L31 3 L45 7 M24 5 L26 9", light: "M0 3 L9 5 L15 3 L24 6" },
    { w: 30, h: 32, d: "M0 0 L8 6 L12 14 L20 18 L22 30", light: "M1 1 L9 7 L13 15 L21 19", chip: "M10 8 L16 9 L17 15 L12 14 Z" }
];
const Crack = ({ n, at, scale }: { n: number; at: number; scale: React.CSSProperties }) => {
    const c = CRACK_SHAPES[n % CRACK_SHAPES.length];
    return (
        <svg width={c.w} height={c.h} viewBox={`0 0 ${c.w} ${c.h}`} style={{ top: 0, left: at + "%", ...scale }}>
            {c.chip ? <path d={c.chip} fill="rgba(255,255,255,0.08)" stroke="rgba(0,0,0,0.12)" strokeWidth="0.5" /> : null}
            <path d={c.d} fill="none" stroke="rgba(0,0,0,0.24)" strokeWidth="1" strokeLinejoin="round" />
            {c.light ? <path d={c.light} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" /> : null}
        </svg>
    );
};

// seven discolourations: a water stain, a tide mark, mould in the corner, soot over the lamp, a rust streak, a pale salt bloom, a repainted patch
const Stain = ({ n, at, side, scale }: { n: number; at: number; side: "left" | "right"; scale: React.CSSProperties }) => {
    const outer = side === "left" ? { left: 0 } : { right: 0 };
    switch (n % STAINS) {
        case 0:
            return <i style={{ top: 0, left: at + "%", width: 40, height: 22, background: "radial-gradient(ellipse at 50% 0%, rgba(70, 50, 20, 0.22), rgba(70, 50, 20, 0.09) 55%, rgba(70, 50, 20, 0) 75%)", ...scale }} />;
        case 1:
            return <i style={{ top: 0, left: at + "%", width: 34, height: 24, background: "radial-gradient(ellipse at 50% 0%, rgba(90, 65, 30, 0.05) 38%, rgba(90, 65, 30, 0.2) 56%, rgba(90, 65, 30, 0.07) 66%, rgba(90, 65, 30, 0) 74%)", ...scale }} />;
        case 2:
            return (
                <i
                    style={{
                        top: 0,
                        ...outer,
                        width: 30,
                        height: 26,
                        background: "radial-gradient(circle at 8% 0%, rgba(60, 95, 45, 0.3), rgba(60, 95, 45, 0.12) 45%, rgba(60, 95, 45, 0) 75%), radial-gradient(circle at 40% 30%, rgba(40, 70, 35, 0.16) 0 2px, transparent 3px), radial-gradient(circle at 20% 60%, rgba(40, 70, 35, 0.14) 0 2px, transparent 3px)",
                        transformOrigin: side === "left" ? "0% 0%" : "100% 0%",
                        transform: scale.transform
                    }}
                />
            );
        case 3:
            // over the lamp in the middle of the lobby
            return <i style={{ top: 0, left: "50%", marginLeft: -16, width: 32, height: 20, background: "radial-gradient(ellipse at 50% 0%, rgba(0, 0, 0, 0.17), rgba(0, 0, 0, 0.06) 55%, rgba(0, 0, 0, 0) 75%)", ...scale }} />;
        case 4:
            return <i style={{ top: "12%", left: at + "%", width: 5, height: 42, background: "linear-gradient(rgba(150, 80, 30, 0.28), rgba(150, 80, 30, 0.12) 60%, rgba(150, 80, 30, 0))", borderRadius: "40% 40% 50% 50%", ...scale }} />;
        case 5:
            return <i style={{ bottom: 3, left: at + "%", width: 38, height: 15, background: "radial-gradient(ellipse at 50% 100%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.06) 55%, rgba(255, 255, 255, 0) 76%)", transformOrigin: "50% 100%", transform: scale.transform }} />;
        default:
            // a patch that was painted over: a shade off, with a soft edge
            return <i style={{ top: "22%", left: at + "%", width: 34, height: 36, background: "rgba(255, 255, 255, 0.05)", boxShadow: "0 0 5px 1px rgba(255, 255, 255, 0.04), inset 0 0 0 1px rgba(255, 255, 255, 0.04)", borderRadius: 3, ...scale }} />;
    }
};

const Thing = ({
    p,
    side,
    w,
    s,
    windows,
    alarm
}: {
    p: Pick;
    side: "left" | "right";
    w: number;
    s: number;
    windows: number[];
    alarm: boolean;
}) => {
    // free places along the wall (in percent), not in the way of a window, the stairs, or the floor number
    const lo = side === "left" ? ((46 + 8) / w) * 100 : 8;
    // the whole thing must fit before the shaft: a smudge that runs into the edge of the lobby would be cut off in a straight line
    const hi = side === "left" ? Math.min(90, ((w - WIDTH[p.kind] * s - 10) / w) * 100) : 62;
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
        <>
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
            {k === "crack" ? <Crack n={p.n} at={at} scale={scale("50% 0%")} /> : null}
            {k === "stain" ? <Stain n={p.n} at={at} side={side} scale={scale("50% 0%")} /> : null}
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
                        right: 4,
                        width: 44,
                        height: 58,
                        background: "radial-gradient(ellipse 19px 26px at 58% 40%, rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.08) 55%, rgba(0, 0, 0, 0) 100%)",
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
        </>
    );
};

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
    // the size of this lobby in pixels, and where its windows are (percent of the width): the things are put where there is room
    width: number;
    height: number;
    windows: number[];
    alarm?: boolean;
}) => {
    const mine = wallPicks(floor).filter(p => p.side === side);
    const w = Math.max(60, width);
    const s = Math.min(1, Math.max(0.55, (height - 4) / 70));
    return (
        <Layer data-wall={mine.map(p => p.kind).join(" ")}>
            {mine.map(p => (
                <Thing key={p.kind + p.n} p={p} side={side} w={w} s={s} windows={windows} alarm={alarm} />
            ))}
        </Layer>
    );
};
