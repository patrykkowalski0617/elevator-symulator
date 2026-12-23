import React from "react";
import styled from "styled-components";
import { useWear } from "../../game/winterwear";
import { lookFor } from "../../game/variety";
import { HeadWear } from "./Attrs";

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

// x, y are from the top left of the head box; the body is 10 px wide from x=2 to x=12, the torso goes from y=12 down. `d` is 1 when the guest faces right
// (so his back is on the left), -1 when he faces left.
const Thing = styled.i`
    position: absolute;
    pointer-events: none;
    z-index: 1;
`;
const Backpack = styled(Thing)<{ c: string; d: number }>`
    left: ${props => (props.d > 0 ? -0.5 : 9.5)}px;
    top: 14px;
    width: 5px;
    height: 9px;
    border-radius: 2px;
    background: ${props => props.c};
    box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.22);
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        top: 4px;
        width: 3px;
        height: 3px;
        border-radius: 1px;
        background: rgba(255, 255, 255, 0.28);
    }
`;
const ShoulderBag = styled(Thing)<{ c: string; d: number }>`
    left: ${props => (props.d > 0 ? 10 : -4)}px;
    top: 23.5px;
    width: 6px;
    height: 5px;
    border-radius: 1px 1px 2px 2px;
    background: ${props => props.c};
    box-shadow: inset 0 1.5px 0 rgba(0, 0, 0, 0.22);
    &::before {
        /* the strap, from the far shoulder across the chest to the bag */
        content: "";
        position: absolute;
        left: ${props => (props.d > 0 ? -1 : 6)}px;
        top: -11px;
        width: 1px;
        height: 14px;
        background: ${props => props.c};
        transform-origin: 50% 100%;
        transform: rotate(${props => (props.d > 0 ? 38 : -38)}deg);
    }
`;
const Satchel = styled(Thing)<{ c: string; d: number }>`
    left: ${props => (props.d > 0 ? 11 : -5)}px;
    top: 24px;
    width: 7px;
    height: 5px;
    border-radius: 1px;
    background: ${props => props.c};
    box-shadow: inset 0 -1.5px 0 rgba(0, 0, 0, 0.2);
    &::before {
        content: "";
        position: absolute;
        left: 1.5px;
        top: -2.5px;
        width: 4px;
        height: 3px;
        border: 1px solid ${props => props.c};
        border-bottom: none;
        border-radius: 2px 2px 0 0;
        box-sizing: border-box;
    }
`;
const Suitcase = styled(Thing)<{ c: string; d: number }>`
    left: ${props => (props.d > 0 ? 13 : -8)}px;
    top: 27px;
    width: 7px;
    height: 8px;
    border-radius: 1px;
    background: ${props => props.c};
    box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.22);
    &::before {
        /* the pulled handle up to the hand */
        content: "";
        position: absolute;
        left: ${props => (props.d > 0 ? 0 : 6)}px;
        top: -9px;
        width: 1px;
        height: 9px;
        background: #55555c;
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
`;
const Umbrella = styled(Thing)<{ c: string; d: number }>`
    left: ${props => (props.d > 0 ? 12.5 : -4.5)}px;
    top: 16px;
    width: 3px;
    height: 17px;
    transform-origin: 50% 20%;
    transform: rotate(${props => props.d * 9}deg);
    /* a closed umbrella: the furled cloth in its color, a thin dark shaft below and the hook above */
    background: linear-gradient(${props => props.c} 0 55%, #3a3a42 55%) 50% 0 / 2px 100% no-repeat;
    border-radius: 1px;
    &::before {
        content: "";
        position: absolute;
        left: ${props => (props.d > 0 ? -1 : 0)}px;
        top: -2px;
        width: 4px;
        height: 3px;
        border: 1px solid #3a3a42;
        border-bottom: none;
        border-radius: 3px 3px 0 0;
        box-sizing: border-box;
    }
`;
const Lanyard = styled.svg`
    position: absolute;
    left: 3px;
    top: 11.5px;
    z-index: 1;
    pointer-events: none;
`;

const Glasses: React.FC<{ look: number; sun: boolean }> = ({ look, sun }) => {
    const stroke = sun ? "#101014" : "#1b1b1b";
    const fill = sun ? "#101014" : "none";
    return (
        <svg width="14" height="12" viewBox="0 0 14 12" style={{ position: "absolute", left: -0.4, top: -0.6, zIndex: 3, pointerEvents: "none" }}>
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
export const Carry: React.FC<{ id?: number; plain: boolean; side?: string; bow?: React.CSSProperties }> = ({ id = 0, plain, side, bow }) => {
    const wear = useWear();
    if (!plain) {
        return null;
    }
    const d = side === "right" ? -1 : 1; // facing right (1) or left (-1)
    const carries = hash(id, 5) < CARRY_SHARE;
    const kind = carries ? lookFor("accessory", hash(id, 6)) % ACCESSORIES : -1;
    const c = ACCESSORY_COLORS[lookFor("accessorycolor", hash(id, 7)) % ACCESSORY_COLORS.length];
    // everybody in the building is about to go out or has just come in: dressed for the temperature and the sun, an umbrella in his hand when it rains; but no rain, snow or wind falls inside
    const umbrella = wear.rain && hash(id, 8) < 0.6;
    const sunglasses = wear.sun && !wear.rain && hash(id, 9) < 0.45;
    const specs = sunglasses || kind === 2 || kind === 3;
    return (
        <>
            {kind === 0 ? <Backpack c={c} d={d} /> : null}
            {kind === 1 ? <ShoulderBag c={c} d={d} /> : null}
            {kind === 4 ? <Suitcase c={c} d={d} /> : null}
            {kind === 6 ? <Satchel c={c} d={d} /> : null}
            {kind === 5 ? (
                <Lanyard width="8" height="9" viewBox="0 0 8 9">
                    <path d="M1.5 0 L4 6 L6.5 0" fill="none" stroke={c} strokeWidth="1" />
                    <rect x="2.6" y="5.6" width="2.8" height="3.2" rx="0.4" fill="#f4f4f0" stroke="#55555c" strokeWidth="0.5" />
                </Lanyard>
            ) : null}
            {umbrella ? <Umbrella c={ACCESSORY_COLORS[lookFor("umbrella", hash(id, 10)) % ACCESSORY_COLORS.length]} d={d} /> : null}
            {specs ? (
                <HeadWear bow={bow}>
                    {specs ? <Glasses look={kind} sun={sunglasses} /> : null}
                </HeadWear>
            ) : null}
        </>
    );
};
