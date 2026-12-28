import React from "react";
import styled, { css } from "styled-components";
import { useCold } from "../../game/winterwear";
import { lookFor } from "../../game/variety";
import { HeadWear, Part } from "./Attrs";
import { toHsl } from "./sayOrder";
import { PERSON } from "../../layers";

// The winter clothes: when the weather is cold (see isCold in game/weather.ts) people put on a scarf, and those who have no hat of their own
// put on a woolly one too. A hat and a scarf are ONE SET: the same color family, picked by one of seven rules that go with the color of the person
// (winterColors). The shapes are built from parts, so there are many of them:
//  hats:   6 shapes (beanie, slouchy, beret, ushanka, cone, earmuffs) x 4 toppers (none, pom-pom, big fluffy pom-pom, tassel) = 24 looks,
//          and the knit ones have a turned-up fold or not (by the number of the person) = more than 40 hats in all
//  scarves: 7 patterns (plain, darker, dark end, narrow stripes, wide stripes, plaid, two-tone) x 2 lengths (short, long) = 14 looks
// No stripes on the hats. Which look a person wears is fixed by his number, so he wears the same set all through the cold.
export const HAT_SHAPES = 6;
export const HAT_TOPPERS = 4;
export const WINTER_HATS = HAT_SHAPES * HAT_TOPPERS;
export const SCARF_PATTERNS = 7;
export const WINTER_SCARVES = SCARF_PATTERNS * 2;
export const WINTER_RULES = 7;

/**
 * a hat: its shape (0 beanie, 1 slouchy, 2 beret, 3 ushanka, 4 cone, 5 earmuffs) and, in the child element, its topper (see data-top).
 * Everything sits on the outline of the head: the crown of the head is at about -3.5 px, the crown of a hat is there too, and the toppers rise at most
 * 2 px above it (the patience bar floats 7 px over the head: nothing of a hat may come near it). Positions are from the top left of the head box.
 */
export const WinterHat = styled.i<{ shape: number; fold?: boolean }>`
    position: absolute;
    pointer-events: none;
    z-index: ${PERSON.worn};
    ${props => {
        const fold = props.fold ? "inset 0 -2px 0 var(--w3, #f4f1e8)" : "inset 0 -2px 0 var(--w2, #9c2d21)";
        switch (props.shape) {
            case 1: // slouchy: the crown slumps over to one side
                return css`
                    --cx: 6px;
                    left: 1px;
                    top: -3.5px;
                    width: 12px;
                    height: 7px;
                    border-radius: 5px 8px 2px 2px;
                    background: var(--w1, #c0392b);
                    box-shadow: ${fold};
                `;
            case 2: // beret: flat and round, with a little stalk
                return css`
                    --cx: 5.5px;
                    left: 0.5px;
                    top: -3px;
                    width: 13px;
                    height: 4px;
                    border-radius: 50% 50% 30% 30%;
                    background: var(--w1, #c0392b);
                    box-shadow: inset 0 -1px 0 var(--w2, #9c2d21);
                `;
            case 3: // ushanka: fur crown with the flaps down over the ears
                return css`
                    --cx: 5.5px;
                    left: 0.5px;
                    top: -3.5px;
                    width: 13px;
                    height: 6px;
                    border-radius: 6px 6px 2px 2px;
                    background: var(--w1, #c0392b);
                    box-shadow: inset 0 -1.5px 0 var(--w2, #9c2d21);
                    &::before,
                    &::after {
                        content: "";
                        position: absolute;
                        top: 4px;
                        width: 3px;
                        height: 6px;
                        border-radius: 0 0 2px 2px;
                        background: var(--w2, #9c2d21);
                    }
                    &::before {
                        left: 0;
                    }
                    &::after {
                        right: 0;
                    }
                `;
            case 4: // a short cone (the topper sits on its tip)
                return css`
                    --cx: -2px;
                    left: 7px;
                    top: -3px;
                    width: 0;
                    height: 0;
                    border-left: 5px solid transparent;
                    border-right: 5px solid transparent;
                    border-bottom: 6.5px solid var(--w1, #c0392b);
                    margin-left: -5px;
                `;
            case 5: // earmuffs: a thin band over the head and a puff on each ear
                return css`
                    --cx: 5px; /* earmuffs have no topper (the render sends data-top 0): the value is only a safe place */
                    left: 1px;
                    top: -3.5px;
                    width: 12px;
                    height: 6px;
                    border-radius: 6px 6px 0 0;
                    border-top: 1.5px solid var(--w2, #9c2d21);
                    box-sizing: border-box;
                    &::before,
                    &::after {
                        content: "";
                        position: absolute;
                        top: 2.5px;
                        width: 3.5px;
                        height: 5.5px;
                        border-radius: 50%;
                        background: var(--w1, #c0392b);
                    }
                    &::before {
                        left: -2px;
                    }
                    &::after {
                        right: -2px;
                    }
                `;
            default: // a beanie
                return css`
                    --cx: 4px;
                    left: 1.5px;
                    top: -3.5px;
                    width: 11px;
                    height: 5.5px;
                    border-radius: 6px 6px 1px 1px;
                    background: var(--w1, #c0392b);
                    box-shadow: ${fold};
                `;
        }
    }}
    /* the topper: 0 nothing, 1 a pom-pom, 2 a big fluffy pom-pom, 3 a tassel hanging at the side. None of them goes more than 2 px over the crown */
    b {
        display: none;
        position: absolute;
        left: var(--cx, 3.5px);
    }
    b[data-top="1"] {
        display: block;
        top: -1.5px;
        width: 3.5px;
        height: 3.5px;
        border-radius: 50%;
        background: var(--w3, #f4f1e8);
    }
    b[data-top="2"] {
        display: block;
        top: -2px;
        left: calc(var(--cx, 3.5px) - 1px);
        width: 5.5px;
        height: 5px;
        border-radius: 50%;
        background: var(--w3, #f4f1e8);
        box-shadow: inset 0 -1.5px 0 rgba(0, 0, 0, 0.12);
    }
    b[data-top="3"] {
        display: block;
        top: 2px;
        left: calc(var(--cx, 3.5px) + 5px);
        width: 1px;
        height: 5px;
        background: var(--w2, #9c2d21);
        &::after {
            content: "";
            position: absolute;
            left: -1px;
            bottom: -2px;
            width: 3px;
            height: 3px;
            border-radius: 0 0 50% 50%;
            background: var(--w3, #f4f1e8);
        }
    }
`;

/**
 * a scarf round the neck with an end hanging, in the colors of the set. look 0-6 is a short one, 7-13 a long one (the end hangs to the belt, the wrap is thicker);
 * the pattern is look % 7: 0 plain, 1 a darker plain, 2 the end in the dark shade, 3 narrow stripes, 4 wide stripes, 5 plaid, 6 two-tone halves
 */
export const Scarf = styled.i<{ look: number }>`
    position: absolute;
    left: 1px;
    top: ${props => (props.look >= 7 ? 10 : 10.5)}px;
    width: 12px;
    height: ${props => (props.look >= 7 ? 4 : 3)}px;
    border-radius: 2px;
    pointer-events: none;
    z-index: ${PERSON.inFront};
    ${props => {
        const bg = [
            "var(--w1, #c0392b)",
            "var(--w2, #9c2d21)",
            "var(--w1, #c0392b)",
            "repeating-linear-gradient(90deg, var(--w1, #c0392b) 0 2px, var(--w3, #f0ece0) 2px 4px)",
            "repeating-linear-gradient(90deg, var(--w1, #c0392b) 0 3px, var(--w2, #9c2d21) 3px 6px)",
            "linear-gradient(90deg, transparent 0 40%, rgba(255,255,255,0.25) 40% 55%, transparent 55%), linear-gradient(var(--w1, #c0392b), var(--w1, #c0392b))",
            "linear-gradient(90deg, var(--w1, #c0392b) 0 50%, var(--w2, #9c2d21) 50%)"
        ][props.look % 7];
        return css`
            background: ${bg};
        `;
    }}
    &::after {
        content: "";
        position: absolute;
        left: 7.5px;
        top: 2px;
        width: ${props => (props.look >= 7 ? 3.5 : 3)}px;
        height: ${props => (props.look >= 7 ? 12 : 6)}px;
        border-radius: 0 0 1px 1px;
        background: ${props => (props.look % 7 === 2 ? "var(--w2, #9c2d21)" : "inherit")};
    }
`;

/**
 * The colors of a set (a hat and a scarf in one color family) and how they go with the person. There are several rules for matching colors, so it is
 * not always "the same color as the person": 0 the same hue, deeper (monochrome), 1 a neighbor on the color wheel (+35), 2 a neighbor the other way (-35),
 * 3 the opposite color, softened (complementary), 4 a charcoal set (neutral), 5 a camel and cream set (neutral, warm), 6 a third of the wheel away (+120, muted).
 * The set is always one family: --w1 the main color, --w2 a darker shade, --w3 a pale accent of the same hue.
 */
export const winterColors = (body: string, rule: number): { [k: string]: string } => {
    const hsl = toHsl(body);
    const h = hsl ? hsl[0] : 210;
    const tone = (hue: number, sat: number, l: number) => {
        const hh = Math.round((hue + 360) % 360);
        return {
            "--w1": `hsl(${hh}, ${sat}%, ${l}%)`,
            "--w2": `hsl(${hh}, ${sat}%, ${Math.max(14, l - 14)}%)`,
            "--w3": `hsl(${hh}, ${Math.round(sat * 0.6)}%, ${Math.min(90, l + 30)}%)`
        };
    };
    switch (rule % WINTER_RULES) {
        case 1:
            return tone(h + 35, 62, 40);
        case 2:
            return tone(h - 35, 62, 40);
        case 3:
            return tone(h + 180, 46, 38);
        case 4:
            return tone(222, 9, 30);
        case 5:
            return tone(34, 40, 62);
        case 6:
            return tone(h + 120, 38, 42);
        default:
            return tone(h, 55, 28);
    }
};

// the color of the hat that a person wears all year round; his scarf is made in the same family
const OWN_HAT_COLOR: { [k: string]: string } = {
    tech: "#ffd21f",
    elder: "#2e86c1",
    santa: "#c8202a",
    bags: "#e3c16f",
    courier: "#f2b705",
    quarrel0: "#151515",
    quarrel1: "#c8502a",
    dog: "#a8996a",
    inspector: "#262626",
    party: "#4fc3f7",
    cleaner: "#e8eef2",
    music: "#1d1d24"
};
/** the colors of a scarf that goes with a hat of this color: the same hue (a dark or a pale hat gets a gray one, a neutral that goes with everything) */
export const scarfForHat = (hat: string): { [k: string]: string } => {
    const hsl = toHsl(hat);
    if (!hsl) {
        return winterColors(hat, 4);
    }
    const [h, sat, l] = hsl;
    if (sat < 0.14 || l < 0.2 || l > 0.85) {
        return winterColors(hat, 4);
    }
    const s = Math.round(Math.min(0.75, sat) * 100);
    const light = Math.round(Math.min(0.55, Math.max(0.36, l)) * 100);
    return {
        "--w1": `hsl(${Math.round(h)}, ${s}%, ${light}%)`,
        "--w2": `hsl(${Math.round(h)}, ${s}%, ${Math.max(14, light - 14)}%)`,
        "--w3": `hsl(${Math.round(h)}, ${Math.round(s * 0.6)}%, ${Math.min(90, light + 30)}%)`
    };
};

const hash = (n: number, salt: number): number => {
    const x = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
};

// those who wear something on the head all year round: the engineer's hard hat, the elderly regular's cap, the courier, the quarrelling neighbors, the shopper's
// straw hat, the dog walker, the inspector, the party guests, the cleaner and the music lover's headphones
// (the new characters too, SCENES_PLAN.md: the pizza cap, the bike helmet, the nightcap, the plumber's cap: a winter hat never goes over them)
const OWN_HEADWEAR = ["courier", "quarrel0", "quarrel1", "dog", "inspector", "party", "cleaner", "music", "pizza", "pizzaback", "cyclist", "sleeper", "plumber", "plumberback"];
export const hasOwnHeadwear = (d: { kind?: string; look?: string; bags?: boolean }): boolean =>
    d.kind === "tech" || d.kind === "elder" || d.kind === "santa" || !!d.bags || (!!d.look && OWN_HEADWEAR.indexOf(d.look) >= 0);

/** the winter clothes of a person (nothing when it is not cold): a scarf for everybody, a hat for those who have none of their own; `color` is the color of his body */
export const WinterWear: React.FC<{ id?: number; kind?: string; look?: string; bags?: boolean; bow?: React.CSSProperties; color?: string; part?: Part }> = ({ id = 0, kind, look, bags, bow, color = "#3a7bbf", part }) => {
    const cold = useCold();
    if (!cold) {
        return null;
    }
    // those who wear a hat all year round get only a scarf, in the color of that hat; the others get a hat and a scarf in one set, matched to the color of their body
    const own = hasOwnHeadwear({ kind, look, bags });
    const ownKey = kind === "tech" ? "tech" : kind === "elder" ? "elder" : kind === "santa" ? "santa" : bags ? "bags" : look || "";
    // (the headphones and the hats of a quarrel come on in the middle of a visit: the scarf he wears keeps its color)
    const set = (own && !["music", "quarrel0", "quarrel1"].includes(look || "") ? scarfForHat(OWN_HAT_COLOR[ownKey] || color) : winterColors(color, lookFor("winterrule", hash(id, 3)))) as React.CSSProperties;
    const hat = lookFor("winterhat", hash(id, 1));
    return (
        <>
            {part === "body" || hasOwnHeadwear({ kind, look, bags }) ? null : (
                <HeadWear bow={bow}>
                    <WinterHat shape={hat % HAT_SHAPES} fold={hash(id, 4) < 0.5} style={set}>
                        <b data-top={hat % HAT_SHAPES === 5 ? 0 : Math.floor(hat / HAT_SHAPES) % HAT_TOPPERS} />
                    </WinterHat>
                </HeadWear>
            )}
            {part === "head" ? null : <Scarf look={lookFor("scarf", hash(id, 2))} style={set} />}
        </>
    );
};
