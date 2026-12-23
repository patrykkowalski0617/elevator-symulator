// THE place for the colors of the game. Define a color here, import it where it is used: do not type a hex / hsl literal into a component.
// (Older components still hold their own literals; move them here when you touch them.)

// ---- the interface: the control panel of an elevator ----------------------------------------------------------------------------
// A graphite plate, brushed text, and one lit lamp color (the amber of a floor indicator) that is used only for what matters right now:
// the numbers, the one thing you can do, the thing you can afford. Red (alarm) is only for danger.
export const T = {
    shaft: "#0f1115", // the deepest layer
    steel: "#181b21", // panels
    plate: "#21252d", // things on a panel
    plateHi: "#2a2f38",
    line: "#343a45",
    text: "#e9ebee",
    muted: "#a0a8b3",
    dim: "#6f7783",
    lamp: "#ffb347", // the lit floor indicator
    lampInk: "#1d1300",
    lampGlow: "rgba(255, 179, 71, 0.35)",
    good: "#5cc47a",
    caution: "#e6b035",
    alarm: "#e5604f",
    info: "#7fb0ff"
};

// ---- the building: the walls of the floors -----------------------------------------------------------------------------------------
// Hue runs from yellow (ground floor) through green, blue and violet to magenta (top floor) and stops there, so the top floor never looks like the ground floor again.
const START_HUE = 60;
const MAX_HUE = 270; // the span of the rainbow: 60 -> 330

/** how a wall is painted: dull (low saturation and lightness), a little see-through */
export const WALL = { s: 30, l: 30, a: 0.7 };
/** the edge of a wall, where the room falls into shadow: same hue, grayer and darker */
export const WALL_EDGE = { s: 65, l: 11, a: 0.9 };
/** the number stenciled on the wall: the hue of its wall, a step lighter (it is paint on the wall, not a sign in front of it) */
export const WALL_NUMBER = { s: 26, l: 50, a: 0.8 };
/** the lip of the stencil: a faint light edge below and a dark one above, so that the digits look pressed into the plaster */
export const WALL_NUMBER_EDGE = { light: "rgba(255, 255, 255, 0.12)", dark: "rgba(0, 0, 0, 0.32)" };

export const hueOf = (numberOfFloors: number, floorNumber: number) => START_HUE + (numberOfFloors > 1 ? (MAX_HUE / (numberOfFloors - 1)) * floorNumber : 0);

type Floor = { numberOfFloors: number; floorNumber: number };
const paint = ({ numberOfFloors, floorNumber }: Floor, c: { s: number; l: number; a: number }) =>
    `hsla(${hueOf(numberOfFloors, floorNumber)}, ${c.s}%, ${c.l}%, ${c.a})`;

export const floorColor = (f: Floor) => paint(f, WALL);
export const floorEdgeColor = (f: Floor) => paint(f, WALL_EDGE);
export const floorNumberColor = (f: Floor) => paint(f, WALL_NUMBER);

// ---- the people: the color of the floor they ride to -----------------------------------------------------------------------------
// One family with the faces. The faces are OpenMoji (yellow #fcea2b) under the warm filter of img.emo (index.css), which the screen shows
// as #fad514 (measured in Chrome). A person's body starts the same way: the hue of their wall at the saturation and lightness of the
// OpenMoji yellow, under the same filter. So the ground floor wears exactly the yellow of the face. The other floors keep that hue,
// but their lightness goes down floor by floor and their chroma stays high (OKLCH: no hue is washed out to a pastel or burns as neon),
// with a little of the face yellow mixed in.
/** the warm filter of the emoji (index.css, img.emo): keep the two in step */
export const EMOJI_FILTER = { hueRotate: -24, sepia: 0.2, saturate: 1.6, brightness: 0.98 };
/** the yellow of an OpenMoji face, before the filter */
export const OPENMOJI_YELLOW = "#fcea2b";
/** the other floors: OKLCH lightness of the first floor and of the top one, the chroma, the share of the face yellow, and over how many degrees of
 * the wall hue the face yellow of the ground floor turns into them */
export const PERSON = { lFirst: 0.72, lTop: 0.56, c: 0.22, face: 0.05, fade: 45 };

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const gam = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const rgbOf = (hex: string) => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255);
const toOklch = ([r, g, b]: number[]) => {
    const [R, G, B] = [lin(r), lin(g), lin(b)];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(A, Bb), h: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
};
const fromOklch = (L: number, C: number, h: number): number[] => {
    const a = C * Math.cos((h * Math.PI) / 180);
    const b = C * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam);
};
const hslRgb = (h: number, s: number, l: number) => {
    const a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => {
        const k = (n + h / 30) % 12;
        return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    });
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const apply = (m: number[], [r, g, b]: number[]) => [0, 3, 6].map(i => clamp01(m[i] * r + m[i + 1] * g + m[i + 2] * b));
/** the CSS filter of the emoji, worked out on one color (the matrices of the Filter Effects spec, in sRGB as the browser does it) */
const emojiFilter = (c: number[]) => {
    const { hueRotate, sepia, saturate, brightness } = EMOJI_FILTER;
    const cos = Math.cos((hueRotate * Math.PI) / 180);
    const sin = Math.sin((hueRotate * Math.PI) / 180);
    // prettier-ignore
    c = apply([
        0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
        0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
        0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072
    ], c);
    const p = 1 - sepia;
    // prettier-ignore
    c = apply([
        0.393 + 0.607 * p, 0.769 - 0.769 * p, 0.189 - 0.189 * p,
        0.349 - 0.349 * p, 0.686 + 0.314 * p, 0.168 - 0.168 * p,
        0.272 - 0.272 * p, 0.534 - 0.534 * p, 0.131 + 0.869 * p
    ], c);
    const q = saturate;
    // prettier-ignore
    c = apply([
        0.213 + 0.787 * q, 0.715 - 0.715 * q, 0.072 - 0.072 * q,
        0.213 - 0.213 * q, 0.715 + 0.285 * q, 0.072 - 0.072 * q,
        0.213 - 0.213 * q, 0.715 - 0.715 * q, 0.072 + 0.928 * q
    ], c);
    return c.map(v => clamp01(v * brightness));
};
const rgbHsl = ([r, g, b]: number[]) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l };
};
const FACE = rgbHsl(rgbOf(OPENMOJI_YELLOW));
const FACE_HUE_SHIFT = START_HUE - FACE.h;
/** the yellow of a face as the screen shows it */
const FACE_SHOWN = emojiFilter(rgbOf(OPENMOJI_YELLOW));
const FACE_OK = toOklch(FACE_SHOWN);
const hex = (c: number[]) => "#" + c.map(v => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");
/** the face yellow as #rrggbb */
export const PERSON_FACE = hex(FACE_SHOWN);

/** the color of a person riding to a floor whose wall has this hue (START_HUE ... START_HUE + MAX_HUE), as #rrggbb */
export const personColor = (wallHue: number): string => {
    const d = Math.max(0, Math.min(MAX_HUE, wallHue - START_HUE));
    const t = Math.min(1, d / PERSON.fade);
    const h = toOklch(emojiFilter(hslRgb(wallHue - FACE_HUE_SHIFT, FACE.s, FACE.l))).h;
    const lFloor = PERSON.lFirst + (PERSON.lTop - PERSON.lFirst) * Math.max(0, (d - PERSON.fade) / (MAX_HUE - PERSON.fade));
    const L = FACE_OK.L + (lFloor - FACE_OK.L) * t;
    const C = FACE_OK.C + (PERSON.c - FACE_OK.C) * t;
    const rgb = fromOklch(L, C, h).map(clamp01);
    return hex(rgb.map((v, i) => v * (1 - PERSON.face) + FACE_SHOWN[i] * PERSON.face));
};
