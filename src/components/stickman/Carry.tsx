import React from "react";
import styled from "styled-components";
import { useWear } from "../../game/winterwear";
import { lookFor } from "../../game/variety";
import { HeadWear, Part } from "./Attrs";
import { PERSON } from "../../layers";
import { LINES, svgUrl } from "../../style_mixin/art";

// What an ordinary guest wears and carries, apart from the winter clothes: a backpack, a shoulder bag, glasses, a rolling suitcase, a badge on a lanyard
// (always the same for the same person: they are his things, picked by his number), and what the weather asks for: an umbrella in the rain, sunglasses in the
// sun (nothing falls inside: no snow on the head, no wind). The special characters (the engineer, the courier, the VIP...) have a body of their own and carry nothing of this.
// About half of the guests carry something; 7 kinds x 7 colors (game/variety.ts: "accessory", "accessorycolor", "umbrella").
export const ACCESSORIES = 7; // 0 backpack, 1 shoulder bag, 2 round glasses, 3 square glasses, 4 rolling suitcase, 5 badge on a lanyard, 6 a small satchel held in the hand
export const ACCESSORY_COLORS = ["#c0392b", "#2e86c1", "#3f8f5a", "#d69a22", "#7b4fa0", "#555b66", "#c8702a"];
const CARRY_SHARE = 0.5;

const hash = (n: number, salt: number): number => {
    const x = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
};

// the colour of a thing is a variable set on it (a colour or a side written into the styles would be a new rule for every guest: see Container)
export const tint = (c: string) => ({ "--c": c } as React.CSSProperties);

// x, y are from the top left of the head box; the body is 10 px wide from x=2 to x=12, the torso goes from y=12 down. `d` is 1 when the guest faces right
// (so his back is on the left), -1 when he faces left.
const Thing = styled.i`
    position: absolute;
    pointer-events: none;
    z-index: ${PERSON.held};
`;
export const Backpack = styled(Thing)`
    left: -0.5px;
    top: 14px;
    width: 5px;
    height: 9px;
    border-radius: 2px;
    background: ${svgUrl(0, 0, 5, 9, LINES.backpack)} 0 0 / 100% 100% no-repeat, var(--c);
    /* the strap over the shoulder and under the arm */
    &::before {
        content: "";
        position: absolute;
        left: 4.5px;
        top: 0.5px;
        width: 3px;
        height: 6.5px;
        box-sizing: border-box;
        border: 1px solid var(--c);
        border-left: none;
        border-radius: 0 3px 3px 0;
        filter: brightness(0.7);
    }
    &[data-d="-1"] {
        left: 9.5px;
    }
    &[data-d="-1"]::before {
        left: -2.5px;
        transform: scaleX(-1);
    }
`;
// worn across the body: the bag on the hip and the strap over the opposite shoulder, all of it on the torso (a thin dark edge: it may have the color of the clothes)
export const ShoulderBag = styled(Thing)`
    left: 5px;
    top: 24px;
    width: 6px;
    height: 5.5px;
    border-radius: 1px 1px 2px 2px;
    background: var(--c);
    box-shadow: inset 0 2px 0 rgba(0, 0, 0, 0.25), 0 0 0 0.5px rgba(0, 0, 0, 0.6);
    &::before {
        /* the strap, from the bag across the chest up to the far shoulder */
        content: "";
        position: absolute;
        left: 2.4px;
        top: -9.6px;
        width: 1.2px;
        height: 9.9px;
        background: var(--c);
        box-shadow: 0 0 0 0.4px rgba(0, 0, 0, 0.6);
        transform-origin: 50% 100%;
        transform: rotate(-29deg);
    }
    /* the clasp of the flap */
    &::after {
        content: "";
        position: absolute;
        left: 2.4px;
        top: 1.8px;
        width: 1.2px;
        height: 1.2px;
        border-radius: 0.3px;
        background: #f2d58a;
    }
    &[data-d="-1"] {
        left: 3px;
    }
    &[data-d="-1"]::before {
        transform: rotate(29deg);
    }
`;
export const Satchel = styled(Thing)`
    left: 11px;
    top: 24px;
    width: 7px;
    height: 5px;
    border-radius: 1px;
    background: ${svgUrl(0, 0, 7, 5, LINES.satchel)} 0 0 / 100% 100% no-repeat, var(--c);
    &::before {
        content: "";
        position: absolute;
        left: 1.5px;
        top: -2.5px;
        width: 4px;
        height: 3px;
        border: 1px solid var(--c);
        border-bottom: none;
        border-radius: 2px 2px 0 0;
        box-sizing: border-box;
    }
    &[data-d="-1"] {
        left: -5px;
    }
`;
export const Suitcase = styled(Thing)`
    left: 13px;
    top: 27px;
    width: 7px;
    height: 8px;
    border-radius: 1px;
    background: ${svgUrl(0, 0, 7, 8, LINES.suitcase)} 0 0 / 100% 100% no-repeat, var(--c);
    &::before {
        /* the pulled handle up to the hand */
        content: "";
        position: absolute;
        left: 0px;
        top: -9px;
        width: 1.4px;
        height: 9px;
        background: linear-gradient(#1d1d24 0 2px, #c3c8cf 2px); /* the grip and the light metal tube */
    }
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        bottom: -1px;
        width: 5px;
        height: 1.5px;
        background: radial-gradient(circle, #222 0 1px, transparent 1.2px) 0 0 / 3.5px 1.5px repeat-x;
    }
    &[data-d="-1"] {
        left: -8px;
    }
    &[data-d="-1"]::before {
        left: 6px;
    }
`;
const UmbrellaBox = styled.svg`
    position: absolute;
    left: 11.5px;
    top: 14.5px;
    z-index: ${PERSON.held};
    pointer-events: none;
    overflow: visible;
    transform-origin: 50% 20%;
    transform: rotate(7deg);
    &[data-d="-1"] {
        left: -6.5px;
        transform: scaleX(-1) rotate(7deg);
    }
`;
/** a closed umbrella, held by the handle: the wooden crook, the folded cloth in its color (wide and scalloped at the top, narrow at the bottom), its strap and the metal tip */
export const Umbrella: React.FC<{ "data-d": number; style?: React.CSSProperties }> = props => (
    <UmbrellaBox width="9" height="22" viewBox="0 0 9 22" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M4.5 18 V21.2" stroke="#2b2b31" strokeWidth="1.3" />
        <path d="M4.5 18.6 V21" stroke="#cfd5db" strokeWidth="0.6" />
        <path d="M4.5 7 V2.5 C4.5 0.2 7.9 0.2 7.9 2.5 V3.1" stroke="#4a2c10" strokeWidth="2" />
        <path d="M4.5 7 V2.5 C4.5 0.2 7.9 0.2 7.9 2.5 V3.1" stroke="#c98b45" strokeWidth="1.1" />
        <path d="M0.8 7.6 L2.6 6.1 L4.5 7.2 L6.4 6.1 L8.2 7.6 L5.3 18.6 H3.7 Z" stroke="#1d1d22" strokeWidth="0.7" style={{ fill: "var(--c)" }} />
        {/* the folds: one in the light, one in the shade */}
        <path d="M2.6 6.6 L4 18.2 L1.2 7.7 Z" fill="#fff" fillOpacity="0.35" />
        <path d="M6.4 6.6 L5 18.2 L7.8 7.7 Z" fill="#000" fillOpacity="0.28" />
        <path d="M4.5 7.4 V18" stroke="#000" strokeOpacity="0.45" strokeWidth="0.45" />
        <path d="M2.2 12.2 Q4.5 13.3 6.8 12.2" stroke="#1d1d22" strokeWidth="0.9" />
        <circle cx="4.5" cy="12.8" r="0.65" fill="#f2d58a" />
    </UmbrellaBox>
);
const Lanyard = styled.svg`
    position: absolute;
    left: 3px;
    top: 11.5px;
    z-index: ${PERSON.held};
    pointer-events: none;
`;

/** a badge on a lanyard (`c`: the color of the ribbon) */
export const Badge: React.FC<{ c: string }> = ({ c }) => (
    <Lanyard width="8" height="9" viewBox="0 0 8 9">
        <path d="M1.5 0 L4 6 L6.5 0" fill="none" stroke={c} strokeWidth="1" />
        <rect x="2.2" y="5.5" width="3.6" height="3.3" rx="0.4" fill="#f4f4f0" stroke="#55555c" strokeWidth="0.4" />
        {/* the photo and the name */}
        <rect x="2.7" y="6.1" width="1.2" height="1.4" fill="#e0a552" />
        <path d="M4.4 6.5 H5.3 M4.4 7.2 H5.3 M2.7 8.2 H5.3" stroke="#55555c" strokeWidth="0.35" />
    </Lanyard>
);

const Glasses: React.FC<{ look: number; sun: boolean }> = ({ look, sun }) => {
    const stroke = sun ? "#101014" : "#1b1b1b";
    const fill = sun ? "#101014" : "none";
    return (
        <svg width="14" height="12" viewBox="0 0 14 12" style={{ position: "absolute", left: -0.4, top: -0.6, zIndex: PERSON.inFront, pointerEvents: "none" }}>
            <g fill={fill} stroke={stroke} strokeWidth="0.9">
                {look === 3 || sun ? (
                    <>
                        <rect x="2.2" y="3.4" width="4.2" height="3.4" rx="0.6" />
                        <rect x="7.6" y="3.4" width="4.2" height="3.4" rx="0.6" />
                    </>
                ) : (
                    <>
                        <circle cx="4.7" cy="5.2" r="2" />
                        <circle cx="9.3" cy="5.2" r="2" />
                    </>
                )}
                <path d="M6.4 5 Q7 4.3 7.6 5" fill="none" />
            </g>
        </svg>
    );
};

/**
 * the things of an ordinary guest (plain: no character of his own) and what the weather adds. `side` is the side of the lobby: on the right he faces the shafts
 * (to the left), on the left he faces right. Everything on the head turns with it (bow, see HeadWear).
 */
export const Carry: React.FC<{ id?: number; plain: boolean; side?: string; bow?: React.CSSProperties; part?: Part }> = ({ id = 0, plain, side, bow, part }) => {
    const wear = useWear();
    if (!plain) {
        return null;
    }
    const d = side === "right" ? -1 : 1; // facing right (1) or left (-1)
    const carries = hash(id, 5) < CARRY_SHARE;
    const kind = carries ? lookFor("accessory", hash(id, 6)) % ACCESSORIES : -1;
    const c = ACCESSORY_COLORS[lookFor("accessorycolor", hash(id, 7)) % ACCESSORY_COLORS.length];
    // everybody in the building is about to go out or has just come in: dressed for the temperature and the sun, an umbrella in his hand when it rains; but no rain, snow or wind falls inside
    const umbrella = wear.rain && kind !== 4 && kind !== 6 && hash(id, 8) < 0.6; // (no third hand: not over a suitcase or a satchel)
    const sunglasses = wear.sun && !wear.rain && hash(id, 9) < 0.45;
    const specs = sunglasses || kind === 2 || kind === 3;
    return (
        <>
            {part === "head" ? null : (
                <>
            {kind === 0 ? <Backpack data-d={d} style={tint(c)} /> : null}
            {kind === 1 ? <ShoulderBag data-d={d} style={tint(c)} /> : null}
            {kind === 4 ? <Suitcase data-d={d} style={tint(c)} /> : null}
            {kind === 6 ? <Satchel data-d={d} style={tint(c)} /> : null}
            {kind === 5 ? <Badge c={c} /> : null}
            {umbrella ? <Umbrella data-d={d} style={tint(ACCESSORY_COLORS[lookFor("umbrella", hash(id, 10)) % ACCESSORY_COLORS.length])} /> : null}
                </>
            )}
            {specs && part !== "body" ? (
                <HeadWear bow={bow}>
                    {specs ? <Glasses look={kind} sun={sunglasses} /> : null}
                </HeadWear>
            ) : null}
        </>
    );
};
