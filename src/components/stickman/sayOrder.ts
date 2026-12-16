// Who spoke last stands in front: every new speech bubble gets a layer above
// all the earlier ones (the layers run in a small cycle, so they never climb
// over the panels and messages of the game).
const BASE = 12;
const SPAN = 16;
const LIVE_MS = 6000; // a bubble stays 5 s after the words

let counter = 0;
const stamps = new Map<number, { text: string; z: number; seen: number }>();

/** call while rendering somebody who is talking */
// A quarrel has priority: the bubbles of the people who argue are above everybody else's, and the one who speaks last is on top.
const PRIORITY_SPAN = 6;
let priorityCounter = 0;

export const stampSay = (id: number, text: string | undefined, priority = false) => {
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
    } else {
        s.seen = now;
    }
};

/** the layer of a bubble that is on now (0: this person is not talking) */
export const sayZ = (id: number | undefined): number => {
    const s = id === undefined ? undefined : stamps.get(id);
    return s && Date.now() - s.seen < LIVE_MS ? s.z : 0;
};
