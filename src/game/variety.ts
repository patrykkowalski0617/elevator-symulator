// The variety manager: ONE list that says how many looks every thing of the building has, and why.
// The rule: the building must read as one building. What is the building's identity (doors, shafts, cabins, stairs, floor numbers, the
// call panels) looks the same everywhere: few looks (1-2). What is the little life of the place (a window, a puddle, a plant, a socket,
// a crack, a bulb) differs from floor to floor, but only subtly: many looks (7 and more is the target), dealt from a shuffled deck so that
// neighbors never match. Things in between (the signs, the extinguisher, the cobweb) have a few looks (3-4).
//
// Two different numbers, do not mix them up: `looks` is how many looks the CATALOG of the thing has (7 and more); `main` is how a BUILDING
// uses them in one run. At the start of a run the manager draws ONE main look for every thing. `main` is the share of that look among
// all the things of the building: 0.85 = nearly all of them look alike and only now and then comes another look (a consistent building);
// 0 = every look equally often (a place that has grown by accident). It is NOT a half and a half: a thing with little variety is
// 85% one look and the rest rare. A new game draws new main looks (resetVariety).
//
// `looks` is how many looks the code has NOW, `target` is how many it should have. The test (variety.test.ts) keeps the code and this list in step.
export type Tier = "many" | "some" | "few";

export const TIER_TARGET: { [t in Tier]: number } = { many: 7, some: 3, few: 1 };

export interface Variety {
    id: string;
    name: string;
    tier: Tier;
    looks: number; // how many the code has now
    main: number; // the share of the main look of this building (0.85: nearly all alike, the rest rare; 0: all looks equally often)
    target: number; // how many it should have (at least TIER_TARGET[tier] for "many"; "some" 3-4; "few" 1-2)
    note: string; // what differs between the looks, and what must stay the same
}

export const VARIETY: Variety[] = [
    // ---- many: the little life of the place (subtle differences, 7 and more) ----
    { id: "window", name: "Window", tier: "many", looks: 7, main: 0.8, target: 7, note: "frame color, glazing bars, tint of the glass, sill. Same size, same sash mechanism." },
    { id: "puddle", name: "Wet patch of the mop", tier: "many", looks: 7, main: 0.55, target: 7, note: "shape: pool, streak, blobs, drops, strokes. Same pale blue." },
    { id: "plant", name: "Potted plant", tier: "many", looks: 7, main: 0.4, target: 7, note: "species and pot. Same height class, always in the outer half of the lobby." },
    { id: "socket", name: "Wall outlet", tier: "many", looks: 7, main: 0.9, target: 7, note: "plate color and shape. Same size (6-8 px), same place." },
    { id: "crack", name: "Crack in the wall", tier: "many", looks: 7, main: 0, target: 7, note: "path of the crack. Same dark hairline." },
    { id: "stain", name: "Stain on the wall", tier: "many", looks: 7, main: 0, target: 7, note: "kind of discoloration. Always translucent." },
    { id: "bulb", name: "Hall lamp bulb", tier: "many", looks: 7, main: 0.75, target: 7, note: "strength and shade of white. Same dome." },
    { id: "winterhat", name: "Woolly hat (cold weather)", tier: "many", looks: 24, main: 0.15, target: 24, note: "only for those with no hat of their own: 6 shapes x 4 toppers (pom-pom, big pom-pom, tassel), a fold or not. No stripes." },
    { id: "winterrule", name: "Rule for matching a hat and a scarf to the person", tier: "many", looks: 7, main: 0.2, target: 7, note: "monochrome, two neighbors on the wheel, complementary, charcoal, camel, a third away. A set is always one color family." },
    { id: "scarf", name: "Scarf (cold weather)", tier: "many", looks: 14, main: 0.15, target: 14, note: "7 patterns x 2 lengths, in the colors of the set." },
    { id: "roofsnow", name: "Snow on the roof", tier: "many", looks: 22, main: 0, target: 22, note: "where the snow lies and its lumpy lower edge: 11 layouts (whole roof, a half, the middle, separate patches) x mirrored or not. One per building: this building's roof." },
    { id: "snowdrift", name: "Snowdrift at the foot", tier: "many", looks: 7, main: 0, target: 7, note: "the shape of the drift round the foot of the tower. One per building, drawn at the start of a run." },
    { id: "accessory", name: "What a guest carries (backpack, bag, glasses, suitcase, badge, satchel)", tier: "many", looks: 7, main: 0, target: 7, note: "ordinary guests only, about half of them carry something. The special characters carry nothing extra." },
    { id: "accessorycolor", name: "Color of a backpack, bag or suitcase", tier: "many", looks: 7, main: 0, target: 7, note: "seven muted colors." },
    { id: "umbrella", name: "Umbrella (rain)", tier: "many", looks: 7, main: 0, target: 7, note: "a closed one, seven colors; about 6 in 10 ordinary guests in the rain." },
    { id: "joke", name: "Jokes and chats", tier: "many", looks: 120, main: 0, target: 120, note: "the words only." },

    // ---- some: things people notice and compare (3-4 looks) ----
    { id: "wetsign", name: "Wet floor sign", tier: "some", looks: 1, main: 0, target: 3, note: "proposal: yellow triangle, A-frame, cone. Always yellow." },
    { id: "extinguisher", name: "Fire extinguisher", tier: "some", looks: 1, main: 0, target: 3, note: "proposal: red bottle, red with hose, small box on the wall." },
    { id: "cobweb", name: "Cobweb", tier: "some", looks: 1, main: 0, target: 3, note: "proposal: corner fan, strand, tangle." },
    { id: "board", name: "Notice board", tier: "some", looks: 1, main: 0, target: 4, note: "proposal: cork, whiteboard, a few notes, a single poster." },
    { id: "bench", name: "Lobby seating and coffee", tier: "some", looks: 1, main: 0, target: 3, note: "proposal: bench, two chairs, a stool by the machine." },
    { id: "speaker", name: "Elevator music speaker", tier: "some", looks: 1, main: 0, target: 2, note: "proposal: ceiling puck, wall box." },
    { id: "railing", name: "Railing paint", tier: "some", looks: 6, main: 0, target: 6, note: "bare, red, cream, green, yellow, blue: a story, not decoration." },

    // ---- few: the identity of the building (look the same everywhere) ----
    { id: "doors", name: "Car doors", tier: "few", looks: 4, main: 0, target: 4, note: "plain, silver, bright, gold: the upgrade level, not variety." },
    { id: "cabin", name: "Cabin", tier: "few", looks: 1, main: 0, target: 1, note: "one cabin; the express and service bands are information." },
    { id: "shaft", name: "Shaft", tier: "few", looks: 1, main: 0, target: 1, note: "must read as one machine." },
    { id: "stairs", name: "Stairs", tier: "few", looks: 1, main: 0, target: 1, note: "same flight on every floor." },
    { id: "floornumber", name: "Floor number", tier: "few", looks: 1, main: 0, target: 1, note: "stenciled, always readable." },
    { id: "callpanel", name: "Call panel and arrows", tier: "few", looks: 1, main: 0, target: 1, note: "the player reads it all the time." },
    { id: "hallindicator", name: "Hall indicator", tier: "few", looks: 3, main: 0, target: 3, note: "upgrade levels, not variety." },
    { id: "alarmlamp", name: "Fire alarm lamp", tier: "few", looks: 1, main: 0, target: 1, note: "a warning must look like a warning." },
    { id: "people", name: "Guests (body)", tier: "few", looks: 1, main: 0, target: 1, note: "the color is the floor they want; the hat is the story." }
];

/** the things that are still below their target: the work that is left */
export const VARIETY_TODO = (): Variety[] => VARIETY.filter(v => v.looks < v.target);

/** a deck of looks dealt in a shuffled order: every look comes once before any comes again, never the same look twice in a row */
export const lookDeck = (count: number, rand: () => number = Math.random) => {
    let bag: number[] = [];
    let last = -1;
    return (): number => {
        if (!bag.length) {
            bag = Array.from({ length: count }, (_, i) => i);
            for (let i = bag.length - 1; i > 0; i--) {
                const j = Math.floor(rand() * (i + 1));
                [bag[i], bag[j]] = [bag[j], bag[i]];
            }
            if (count > 1 && bag[bag.length - 1] === last) {
                bag.unshift(bag.pop() as number);
            }
        }
        last = bag.pop() as number;
        return last;
    };
};

// ---- the main looks of this run -------------------------------------------------------------------------------------------------
let mains: { [id: string]: number } = {};
const mainOf = (id: string, looks: number): number => {
    if (mains[id] === undefined) {
        mains[id] = Math.floor(Math.random() * looks);
    }
    return mains[id];
};
/** the look for a draw r (0..1): with the share `main` of this thing it is the main look of the building, otherwise one of the others (all equally likely) */
export const lookFor = (id: string, r: number): number => {
    const v = VARIETY.find(x => x.id === id);
    const looks = v ? v.looks : 1;
    const share = v ? v.main : 0;
    if (looks <= 1) {
        return 0;
    }
    const m = mainOf(id, looks);
    if (r < share) {
        return m;
    }
    const k = Math.min(looks - 2, Math.floor(((r - share) / (1 - share)) * (looks - 1)));
    return k >= m ? k + 1 : k;
};
const kept: { [key: string]: number } = {};
/** the look of the thing number `key` (a floor, a window...): drawn once and kept, so the building does not change under the player's eyes */
export const lookAt = (id: string, key: number): number => {
    const name = id + "#" + key;
    if (kept[name] === undefined) {
        kept[name] = lookFor(id, Math.random());
    }
    return kept[name];
};
/** the look of a thing that the building has only once (its roof snow, its drift): the main look of this run */
export const runLook = (id: string): number => {
    const v = VARIETY.find(x => x.id === id);
    return mainOf(id, v ? v.looks : 1);
};
/** a new game: new main looks, everything is drawn again */
export const resetVariety = () => {
    mains = {};
    Object.keys(kept).forEach(k => delete kept[k]);
};
