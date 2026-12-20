// THE TOOLBOX. The game steers the satisfaction bar with characters and events (the "tools"), not with hidden numbers.
// A tool has a GROUP (what it does to the bar), a GAP (how long before it may come again: its tolerance for repeating, drawn
// anew every time between 1 and 1+JITTER times the base, so never a fixed beat) and a short description of the effect.
//   dent   : shortens the bar (people lose patience, give up)
//   lift   : lengthens the bar (people calm down)
//   relief : clears the lobbies without a penalty (the fire alarm)
//   story  : only for the eyes and the story, no effect on the result
// The game picks the group from the bar: too green -> dents, too low -> lifts, a crowded building -> relief.

export type ToolGroup = "dent" | "lift" | "relief" | "story";

export interface ToolSpec {
    group: ToolGroup;
    gap: number; // seconds of tolerance before it may come again (base)
    jitter: number; // the real gap is gap * (1 + jitter * random)
    effect: string;
}

export const TOOLS: { [id: string]: ToolSpec } = {
    // dents
    dogwalker: { group: "dent", gap: 360, jitter: 0.6, effect: "The dog barks and the nearest guests go to the stairs: each counts as a give-up." },
    latecomer: { group: "dent", gap: 40, jitter: 1.5, effect: "Comes in a hurry: about 40% of the usual patience. More of them while the bar sits high." },
    gas: { group: "dent", gap: 260, jitter: 0.8, effect: "Neighbors in line lose a quarter of their patience." },
    quarrel: { group: "dent", gap: 110, jitter: 1.0, effect: "The line around the quarrel loses a fifth of its patience." },
    sniffle: { group: "dent", gap: 300, jitter: 0.8, effect: "Neighbors lose 15% of their patience." },
    railing: { group: "story", gap: 420, jitter: 0.8, effect: "None, it is only for the eyes." },
    inspector: { group: "dent", gap: 600, jitter: 0.6, effect: "For 40 s every complaint weighs 1.5 times as much." },
    vip: { group: "dent", gap: 40, jitter: 1.0, effect: "Slow and demanding: a VIP kept waiting hurts a lot." },
    // lifts
    oldman: { group: "lift", gap: 50, jitter: 1.2, effect: "Says 'no rush': the neighbors get 45% of their patience back." },
    joke: { group: "lift", gap: 120, jitter: 1.0, effect: "Two guests laugh and the neighbors calm down by 30%." },
    chat: { group: "lift", gap: 140, jitter: 1.0, effect: "A small talk calms the neighbors by 20%." },
    headphones: { group: "lift", gap: 200, jitter: 1.0, effect: "A guest puts on headphones and listens until he leaves: 50% more patience." },
    phone: { group: "story", gap: 70, jitter: 1.5, effect: "Common and harmless: only for the eyes." },
    // relief
    alarm: { group: "relief", gap: 330, jitter: 0.8, effect: "Everybody leaves the building by the stairs, without a penalty: the corridors are free again. Rare." },
    // story
    power: { group: "story", gap: 400, jitter: 0.5, effect: "Cars stop for a while: a survival moment." },
    shopper: { group: "story", gap: 110, jitter: 1.0, effect: "None." },
    courier: { group: "story", gap: 130, jitter: 1.0, effect: "None." },
    charger: { group: "story", gap: 240, jitter: 1.0, effect: "None." },
    nightshift: { group: "story", gap: 240, jitter: 1.0, effect: "None." },
    window: { group: "story", gap: 120, jitter: 1.0, effect: "None." },
    bulb: { group: "story", gap: 200, jitter: 1.0, effect: "None." },
    mop: { group: "story", gap: 480, jitter: 0.6, effect: "None." },
    plant: { group: "story", gap: 480, jitter: 0.6, effect: "None." },
    painter: { group: "story", gap: 1200, jitter: 0.5, effect: "None." }
};

/** a repeatable pseudo-random number in [0,1) from a seed (no state to carry around) */
export const frac = (seed: number): number => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
};

/** the gap this tool must wait after it last came at `lastAt` (seconds): its base, stretched by a random share that is fixed by that moment */
export const gapOf = (id: string, lastAt: number): number => {
    const s = TOOLS[id];
    return s ? s.gap * (1 + s.jitter * frac(lastAt)) : 0;
};

export const toolReady = (id: string, lastAt: number, t: number): boolean => t - lastAt >= gapOf(id, lastAt);

/** which tools belong to which group for the bar: the scheduler gives the dents a push while the bar is too green and the lifts while it is low */
export const groupWeight = (id: string, sat: number): number => {
    const g = TOOLS[id] ? TOOLS[id].group : "story";
    if (g === "dent") {
        return sat >= 80 ? 2.2 : sat >= 70 ? 1.3 : sat < 55 ? 0.35 : 1;
    }
    if (g === "lift") {
        return sat < 55 ? 2.5 : sat < 65 ? 1.5 : sat >= 80 ? 0.5 : 1;
    }
    return 1;
};

/** a crowded building with a low bar is when the alarm helps: how many times likelier it is then */
export const alarmRelief = (waiting: number, soft: number, sat: number): number => (waiting >= soft * 0.9 && sat < 60 ? 4 : waiting >= soft * 0.7 && sat < 70 ? 2 : 1);

const CATALOG_TOOL: { [catalogId: string]: string } = { late: "latecomer", bowler: "inspector", elder: "oldman" };
const GROUP_TEXT: { [g: string]: string } = { dent: "shortens the bar", lift: "lengthens the bar", relief: "clears the lobbies", story: "only for the story" };

/** the last paragraph of a catalog card: what this character or event does to the result of the game (undefined = not a tool) */
export const effectText = (catalogId: string): string | undefined => {
    const s = TOOLS[CATALOG_TOOL[catalogId] || catalogId];
    return s ? `Effect on the result (${GROUP_TEXT[s.group]}): ${s.effect}` : undefined;
};

// CHARACTERS AND BEHAVIOURS. A character is somebody with a body of his own (a kid, a dog walker, the caretaker, the inspector, the cleaner,
// a courier, a shopper: whoever arrives already carrying something stays that way, it is not a behaviour). A behaviour is what an ordinary
// guest in line can do for a while: the game takes a plain guest and puts the behaviour on him, nobody is loaded for it.
// A guest does one thing at a time (decisive, no changing of the occupation every few seconds), except the pairs listed in `together`.
export interface Behaviour {
    id: string; // the id in TOOLS
    seconds: number; // how long it lasts (0 = until he leaves the game)
    together: string[]; // the behaviours that may run on the same guest at once
    needs: "line" | "pair" | "wall" | "free-side" | "door";
}
export const BEHAVIOURS: Behaviour[] = [
    { id: "headphones", seconds: 0, together: ["phone"], needs: "line" },
    { id: "phone", seconds: 12, together: ["headphones"], needs: "line" }, // looking at the phone, not talking on it
    { id: "charger", seconds: 25, together: [], needs: "wall" },
    { id: "sniffle", seconds: 20, together: [], needs: "line" },
    { id: "gas", seconds: 3, together: [], needs: "door" },
    { id: "railing", seconds: 5, together: [], needs: "free-side" },
    { id: "quarrel", seconds: 30, together: [], needs: "pair" },
    { id: "joke", seconds: 15, together: [], needs: "pair" },
    { id: "chat", seconds: 15, together: [], needs: "pair" },
    { id: "oldman", seconds: 4, together: [], needs: "line" }, // "no rush": said by an elder (a character), the effect lands on the neighbors
    { id: "window", seconds: 10, together: [], needs: "free-side" }
];
/** can this behaviour start on a guest who already does `busy`? */
export const canStack = (id: string, busy: string[]): boolean => busy.every(b => (BEHAVIOURS.find(x => x.id === id) || { together: [] as string[] }).together.includes(b));

// SANTA CLAUS (December only, once an era). He is an ordinary guest with a body of his own (red, a sack, two places in a car), but a guest who is
// Santa does only what Santa would do. Everything below is forbidden for him: the engine and the surprises skip him (his kind is "santa", not
// "person"), the words he says are only Santa's (StickMan.tsx), and santa.test.ts checks that the list and the behaviours agree.
export const SANTA_FORBIDDEN: { id: string; why: string }[] = [
    { id: "quarrel", why: "never argues, scolds or curses: a cross Santa says 'Ho ho, patience...'" },
    { id: "joke", why: "tells no jokes of the neighbors' kind: he only says 'Ho ho ho!'" },
    { id: "chat", why: "no small talk with the line: he greets, and that is all" },
    { id: "gas", why: "no smells, no puffs" },
    { id: "sniffle", why: "no sneezing, no cold" },
    { id: "phone", why: "no phone: Santa has a list, not a phone" },
    { id: "headphones", why: "no headphones: he wants to hear the bells" },
    { id: "charger", why: "no outlet, no flat battery" },
    { id: "railing", why: "never jumps over the railing and never runs away from the line" },
    { id: "window", why: "does not stand at the window waiting" },
    { id: "oldman", why: "the 'no rush' speech belongs to the elder" },
    { id: "coffee", why: "no coffee break in the lobby" },
    { id: "pushy", why: "never squeezes into a full car" },
    { id: "late", why: "never sprints for closing doors" },
    { id: "fury", why: "never leaves angry: when the wait runs out he smiles and says 'It is nothing, I will take the stairs'; it costs no satisfaction and shows no bad face" }
];
/** may Santa do this? */
export const santaMay = (id: string): boolean => !SANTA_FORBIDDEN.some(f => f.id === id);
