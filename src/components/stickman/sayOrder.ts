// Who spoke last stands in front: every new speech bubble gets a layer above
// all the earlier ones (the layers run in a small cycle, so they never climb
// over the panels and messages of the game).
import { hasSample, panOfPerson, playAt } from "../../game/sound";
import { Voice, speak } from "../../game/voice";
import { personColor } from "../../palette";
import { BUILDING, SPEECH_PRIORITY_SPAN, SPEECH_SPAN } from "../../layers";

const BASE = BUILDING.speech;
const SPAN = SPEECH_SPAN;
const LIVE_MS = 6000; // a bubble stays 5 s after the words

let counter = 0;
const stamps = new Map<number, { text: string; z: number; seen: number; tier: SayTier; zone?: string }>();

/** call while rendering somebody who is talking */
// A quarrel has priority: the bubbles of the people who argue are above everybody else's, and the one who speaks last is on top.
const PRIORITY_SPAN = SPEECH_PRIORITY_SPAN;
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

// ---- the dialogue manager -----------------------------------------------------
// The scenes and the surprises are what the player came to see: an ordinary remark must never get in their way. So every NEW bubble asks
// for a place first, and a bubble that would crowd the screen is not shown at all (nothing is switched off afterwards: a bubble that is
// on stays until it is finished).
//
// Three tiers of text:
//   1 SCENE    - the surprises and their reactions: a quarrel, a joke, the sneeze, the smelly guest, the dog, the balloon, the party, the
//                inspector... (also the role line of a surprise character when he walks in)
//   2 REACTION - how the building answers the player: stuck in the dark, out of patience, giving up, cursing, thanks for a cheer
//   3 CHATTER  - everything ordinary: "Wait!", "Hey, we were first!", "Made it!", the greetings of the elder, the kid, the VIP, a line joke
//
// Limits (live bubbles with text; the emoji symbols are not counted). A tier may start a bubble only while the number of bubbles that are
// already on stays BELOW its limit, so the higher the tier the more room it has:
//                 building   one floor / one cabin
//   SCENE            5              3        (a quarrel is two people, plus a witness)
//   REACTION         3              2
//   CHATTER          2              1        and none at all while a scene is on in the building
// One floor is narrow (the bubbles are wide and would cover the people), the whole screen can read about three things at once.
export type SayTier = 1 | 2 | 3;
const BUILDING_CAP: { [tier: number]: number } = { 1: 5, 2: 3, 3: 2 };
const ZONE_CAP: { [tier: number]: number } = { 1: 3, 2: 2, 3: 1 };

// the people of the surprises: whatever they say is a scene
const SCENE_KINDS = ["kid"]; // the child is a surprise of its own (the buttons, the balloon, the giggles)
const SCENE_LOOKS = ["quarrel0", "quarrel1", "hop", "party", "dog", "inspector", "music", "cleaner", "gas", "sniffle", "courier", "tourlead", "pizza", "pizzaback", "sleeper", "plumber", "plumberback", "cyclist", "catlady"];
const SCENE_MOODS = [
    "arguing", "glaring", "makeup", "joking", "talking", "laughing", "sneezing", "embarrassed", "offended", "stink", "toot",
    "balloon", "shush", "naughty", "jumper", "jumping", "dizzy", "cutting",
    "sleepwalk", "woke", "whisper", "aww", "catspot", "sniffing", "drilled", "drip", "bell"
];
const REACTION_MOODS = ["panic", "crying", "fleeing", "complaining", "cursing", "scolding", "cheered", "flattered", "quitting", "stormoff"];

export const tierOf = (voice?: Voice): SayTier => {
    if (!voice) {
        return 3;
    }
    if ((voice.look && SCENE_LOOKS.indexOf(voice.look) >= 0) || (voice.kind && SCENE_KINDS.indexOf(voice.kind) >= 0)) {
        return 1;
    }
    const mood = voice.mood || "";
    return SCENE_MOODS.indexOf(mood) >= 0 ? 1 : REACTION_MOODS.indexOf(mood) >= 0 ? 2 : 3;
};

/** may a new bubble of this tier start in this place now? (the bubbles of `self` do not count: they are being replaced) */
export const roomForSay = (tier: SayTier, zone: string | undefined, self: number): boolean => {
    const now = Date.now();
    let all = 0;
    let here = 0;
    let scene = false;
    stamps.forEach((s, id) => {
        if (id === self || now - s.seen >= LIVE_MS) {
            return;
        }
        all++;
        if (s.tier === 1) {
            scene = true;
        }
        if (zone !== undefined && s.zone === zone) {
            here++;
        }
    });
    if (tier === 3 && scene) {
        return false;
    }
    return all < BUILDING_CAP[tier] && (zone === undefined || here < ZONE_CAP[tier]);
};

/**
 * Call while rendering somebody who is talking. Returns the text that may be SHOWN: the same text when the bubble is on (or has just got
 * its place), nothing when the screen has no room for it now (it may come later, when the place is free, if the person still has it to say).
 * zone: the floor (or the cabin) the bubble is in.
 */
export const stampSay = (id: number, text: string | undefined, priority = false, voice?: Voice, zone?: string): string | undefined => {
    if (frozen && text) {
        const s = stamps.get(id);
        if (s && s.text === text) {
            s.seen = Date.now();
            return text;
        }
        // a NEW bubble (a purchase or the shop redraws the building behind it): it neither shows nor babbles until the game goes on
        return undefined;
    }
    if (!text) {
        // silent: when this person speaks again it is a new bubble, and it goes to the front
        stamps.delete(id);
        return undefined;
    }
    const now = Date.now();
    const s = stamps.get(id);
    if (!s || s.text !== text || now - s.seen > LIVE_MS) {
        const tier = tierOf(voice);
        if (!roomForSay(tier, zone, id)) {
            stamps.delete(id);
            return undefined;
        }
        counter = (counter % SPAN) + 1;
        priorityCounter = (priorityCounter % PRIORITY_SPAN) + 1;
        stamps.set(id, { text, z: priority ? BASE + SPAN + priorityCounter : BASE + counter, seen: now, tier, zone });
        // a new bubble: the person babbles it (nothing is heard while the page is silent)
        if (voice) {
            // the recorded "hello" is the concierge's alone (Floor.tsx); a child who walks in giggles (the child laughing sample); everything else is babbled
            if (voice.mood === "greeting" && voice.kind === "kid" && hasSample("laugh")) {
                playAt("laugh", panOfPerson(id));
            } else {
                speak(text, { ...voice, id, priority });
            }
        }
    } else {
        s.seen = now;
    }
    return text;
};

/** for the tests: forget every bubble */
export const resetSays = () => {
    stamps.clear();
};

/** the layer of a bubble that is on now (0: this person is not talking) */
export const sayZ = (id: number | undefined): number => {
    const s = id === undefined ? undefined : stamps.get(id);
    return s && Date.now() - s.seen < LIVE_MS ? s.z : 0;
};

// ---- the color of the edge: the owner's color, only more intense ------------
const owners = new Map<number, string>();

/** remember the color of the clothes of whoever speaks (the cabin draws the bubble far from the person) */
export const setSayOwner = (id: number, color: string) => {
    owners.set(id, color);
};

export const toHsl = (c: string): [number, number, number] | null => {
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
    const gray = s < 0.12;
    return `hsl(${Math.round(h)}, ${gray ? Math.round(s * 100) : Math.round(Math.min(0.9, s * 1.25 + 0.2) * 100)}%, ${gray ? 55 : Math.round(Math.min(0.58, Math.max(0.46, l + 0.12)) * 100)}%)`;
};

/** the color of a person: exactly the hue of the wall of their floor, saturated (palette.ts: personColor) */
export const lively = (color: string): string => {
    const hsl = toHsl(color);
    return hsl ? personColor(hsl[0]) : color;
};

/** the CSS variable of a bubble: the edge in the color of its owner */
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
    // a lone bubble has nobody to make way for: no measuring (reading the layout right after React wrote the DOM forces a whole layout pass)
    if (els.length === 1) {
        if (els[0].style.getPropertyValue("--say-lift") !== "") {
            els[0].style.removeProperty("--say-lift");
        }
        return;
    }
    const items = els.map(el => {
        const r = el.getBoundingClientRect();
        // where the bubble stands now: the elevator is the `top` of the element, so take it away to get the place it wants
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
    // the bubbles are arranged about 15 times a second, not every frame: that is plenty for a bubble to make way, and each pass costs a layout
    let lastRun = 0;
    const tick = (now: number) => {
        if (now - lastRun >= 66) {
            lastRun = now;
            layoutSays();
        }
        window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
}
