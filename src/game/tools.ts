// THE TOOLBOX. The game steers the satisfaction bar with characters and events (the "tools"), not with hidden numbers.
// A tool has a GROUP (what it does to the bar), a GAP (how long before it may come again: its tolerance for repeating, drawn
// anew every time between 1 and 1+JITTER times the base, so never a fixed beat) and a short description of the effect.
//   dent   : shortens the bar (people lose patience, give up)
//   lift   : lengthens the bar (people calm down)
//   relief : clears the lobbies without a penalty (the fire alarm)
//   story  : only for the eyes and the story, no effect on the result
// How often a tool comes is how often such a thing happens in life (the gap and the rarity of the catalog), NEVER what the bar says: the game does not
// punish a green bar or rescue a red one (no rubber band, GAME_PROFILE.md). What the player builds and does decides the bar.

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
    oldman: { group: "lift", gap: 150, jitter: 1.2, effect: "Says 'no rush': the neighbors get 45% of their patience back." },
    joke: { group: "lift", gap: 120, jitter: 1.0, effect: "Two guests laugh and the neighbors calm down by 30%." },
    chat: { group: "lift", gap: 140, jitter: 1.0, effect: "A small talk calms the neighbors by 20%." },
    headphones: { group: "lift", gap: 200, jitter: 1.0, effect: "A guest puts on headphones and listens until he leaves: 50% more patience." },
    phone: { group: "story", gap: 70, jitter: 1.5, effect: "Common and harmless: only for the eyes." },
    // relief
    alarm: { group: "relief", gap: 480, jitter: 0.8, effect: "Everybody leaves the building by the stairs, without a penalty: the corridors are free again. Rare." },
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
    painter: { group: "story", gap: 1200, jitter: 0.5, effect: "None." },
    // the new ones (SCENES_PLAN.md; the numbers are the lead's)
    drill: { group: "dent", gap: 400, jitter: 0.8, effect: "The line of that one lobby loses 15% of its patience over 15 seconds. It cannot be stopped: the neighbor drills until the job is done." },
    cat: { group: "lift", gap: 600, jitter: 0.8, effect: "Only in its third episode: when the cat is home, up to three people waiting on the lady's floor get 30% of their patience back." },
    pizza: { group: "story", gap: 140, jitter: 1.0, effect: "None." },
    hands: { group: "story", gap: 120, jitter: 1.0, effect: "They board and get out together: they wait for a car with two free places." },
    sleeper: { group: "story", gap: 600, jitter: 0.8, effect: "None: he never runs out of patience and is not counted." },
    cyclist: { group: "story", gap: 150, jitter: 1.0, effect: "None, but the bike takes a second place in the car." },
    leak: { group: "story", gap: 900, jitter: 0.6, effect: "None: the plumber is at work and is not counted." }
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

const CATALOG_TOOL: { [catalogId: string]: string } = { late: "latecomer", bowler: "inspector", elder: "oldman", plumber: "leak" };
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
    { id: "window", seconds: 10, together: [], needs: "free-side" },
    { id: "hands", seconds: 0, together: [], needs: "pair" } // two of one party, hand in hand from the door to their floor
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
    { id: "hands", why: "comes alone, with his sack: he holds nobody's hand in the line" },
    { id: "oldman", why: "the 'no rush' speech belongs to the elder" },
    { id: "coffee", why: "no coffee break in the lobby" },
    { id: "pushy", why: "never squeezes into a full car" },
    { id: "late", why: "never sprints for closing doors" },
    { id: "fury", why: "never leaves angry: when the wait runs out he smiles and says 'It is nothing, I will take the stairs'; it costs no satisfaction and shows no bad face" }
];
/** may Santa do this? */
export const santaMay = (id: string): boolean => !SANTA_FORBIDDEN.some(f => f.id === id);
