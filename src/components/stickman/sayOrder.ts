// Who spoke last stands in front: every new speech bubble gets a layer above
// all the earlier ones (the layers run in a small cycle, so they never climb
// over the panels and messages of the game).
import { hasSample, play } from "../../game/sound";
import { Voice, speak } from "../../game/voice";

const BASE = 12;
const SPAN = 16;
const LIVE_MS = 6000; // a bubble stays 5 s after the words

let counter = 0;
const stamps = new Map<number, { text: string; z: number; seen: number }>();

/** call while rendering somebody who is talking */
// A quarrel has priority: the bubbles of the people who argue are above everybody else's, and the one who speaks last is on top.
const PRIORITY_SPAN = 6;
let priorityCounter = 0;

// While the game is frozen (paused, or the shop covers the building on a phone) the bubbles stay as they are and nobody babbles: the wall
// clock runs on, so after a long pause every bubble on show would look like a new one the moment the screen is drawn again (a purchase does it).
let frozen = false;
export const setSayFrozen = (on: boolean) => {
    frozen = on;
    if (!on) {
        const now = Date.now();
        stamps.forEach(s => {
            s.seen = now;
        });
    }
};

export const stampSay = (id: number, text: string | undefined, priority = false, voice?: Voice) => {
    if (frozen && text) {
        const s = stamps.get(id);
        if (s && s.text === text) {
            s.seen = Date.now();
            return;
        }
    }
    if (!text) {
        // silent: when this person speaks again it is a new bubble, and it goes to the front
        stamps.delete(id);
        return;
    }
    const now = Date.now();
    const s = stamps.get(id);
    if (!s || s.text !== text || now - s.seen > LIVE_MS) {
        counter = (counter % SPAN) + 1;
        priorityCounter = (priorityCounter % PRIORITY_SPAN) + 1;
        stamps.set(id, { text, z: priority ? BASE + SPAN + priorityCounter : BASE + counter, seen: now });
        // a new bubble: the person babbles it (nothing is heard while the page is silent)
        if (voice) {
            // the recorded "hello" is the concierge's alone (Floor.tsx); a child who walks in giggles (the child laughing sample); everything else is babbled
            if (voice.mood === "greeting" && voice.kind === "kid" && hasSample("laugh")) {
                play("laugh");
            } else {
                speak(text, { ...voice, id, priority });
            }
        }
    } else {
        s.seen = now;
    }
};

/** the layer of a bubble that is on now (0: this person is not talking) */
export const sayZ = (id: number | undefined): number => {
    const s = id === undefined ? undefined : stamps.get(id);
    return s && Date.now() - s.seen < LIVE_MS ? s.z : 0;
};

// ---- the colour of the edge: the owner's colour, only more intense ------------
const owners = new Map<number, string>();

/** remember the colour of the clothes of whoever speaks (the cabin draws the bubble far from the person) */
export const setSayOwner = (id: number, color: string) => {
    owners.set(id, color);
};

const toHsl = (c: string): [number, number, number] | null => {
    const h = /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i.exec(c);
    if (h) {
        return [+h[1], +h[2] / 100, +h[3] / 100];
    }
    const x = /^#([0-9a-f]{6})$/i.exec(c);
    if (!x) {
        return null;
    }
    const r = parseInt(x[1].slice(0, 2), 16) / 255;
    const g = parseInt(x[1].slice(2, 4), 16) / 255;
    const b = parseInt(x[1].slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) {
        return [0, 0, l];
    }
    const s = d / (1 - Math.abs(2 * l - 1));
    const hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(hue * 60 + 360) % 360, s, l];
};

/** the same hue, but livelier and bright enough to stand out of the dark clothes */
export const intense = (color: string): string => {
    const hsl = toHsl(color);
    if (!hsl) {
        return color;
    }
    const [h, s, l] = hsl;
    const grey = s < 0.12;
    return `hsl(${Math.round(h)}, ${grey ? Math.round(s * 100) : Math.round(Math.min(0.9, s * 1.25 + 0.2) * 100)}%, ${grey ? 55 : Math.round(Math.min(0.58, Math.max(0.46, l + 0.12)) * 100)}%)`;
};

/** the colour of a person: the hue of the wall, moderately lively (not pastel, not neon) */
export const lively = (color: string): string => {
    const hsl = toHsl(color);
    return hsl ? `hsl(${Math.round(hsl[0])}, 52%, 40%)` : color;
};

/** the CSS variable of a bubble: the edge in the colour of its owner */
export const sayEdge = (id: number | undefined): { [k: string]: string } => {
    const c = id === undefined ? undefined : owners.get(id);
    return c ? { "--say-edge": intense(c) } : {};
};

// ---- room for the bubbles ---------------------------------------------------
// A bubble that would be covered by another one moves up, until it is free.
// The front-most bubble (the last to speak) never moves, the others make way.
const GAP = 1;
const MAX_LIFT = 90;

export const layoutSays = () => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-say]"));
    if (!els.length) {
        return;
    }
    const items = els.map(el => {
        const r = el.getBoundingClientRect();
        // where the bubble stands now: the lift is the `top` of the element, so take it away to get the place it wants
        const shift = parseFloat(getComputedStyle(el).top) || 0;
        const id = Number(el.dataset.say);
        return { el, id, z: sayZ(id), left: r.left, right: r.right, top: r.top - shift, bottom: r.bottom - shift };
    });
    items.sort((a, b) => b.z - a.z || a.id - b.id);
    const placed: { left: number; right: number; top: number; bottom: number }[] = [];
    for (const it of items) {
        let lift = 0;
        for (let i = 0; i < 16 && lift < MAX_LIFT; i++) {
            const hit = placed.find(
                p =>
                    p.left < it.right + GAP &&
                    p.right > it.left - GAP &&
                    p.top < it.bottom - lift + GAP &&
                    p.bottom > it.top - lift - GAP
            );
            if (!hit) {
                break;
            }
            lift = it.bottom - hit.top + GAP;
        }
        lift = Math.min(lift, MAX_LIFT);
        placed.push({ left: it.left, right: it.right, top: it.top - lift, bottom: it.bottom - lift });
        const v = `${Math.round(lift * 2) / 2}px`;
        if (it.el.style.getPropertyValue("--say-lift") !== v) {
            it.el.style.setProperty("--say-lift", v);
        }
    }
};

if (typeof window !== "undefined" && process.env.NODE_ENV !== "test") {
    const tick = () => {
        layoutSays();
        window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
}
