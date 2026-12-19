import { lookFor } from "./variety";
// The plants of the building: they stand in some lobbies from the start, for the whole run, one in a lobby, in random places, never in line by the shafts.
// The gardener (the "plant" surprise) goes through the neighboring lobbies, up the building, and waters two to four of their plants, one after another.

export const PLANT_MODELS = 7; // 0 leafy bush, 1 tall ficus, 2 cactus, 3 flowers in a blue pot, 4 snake plant, 5 small palm, 6 rosette succulent
export interface PlantSpot {
    at: number; // percent of the lobby
    model: number;
}

const SALT = Math.random() * 1000; // new places every run (every page load)
const rand = (k: number): number => {
    const x = Math.sin(k * 12.9898 + SALT * 78.233) * 43758.5453;
    return x - Math.floor(x);
};
const PLANT_CHANCE = 0.45;

/** the plant of this lobby (or none); the same answer every time. Some lobbies have one, the right lobby of the ground floor always does, so the
 *  gardener always has work. The catalog building has a few of its own. */
export const plantIn = (floor: number, side: "left" | "right", demo = false): PlantSpot | null => {
    if (demo) {
        const at: { [key: string]: PlantSpot } = {
            "1right": { at: 72, model: 1 },
            "2left": { at: 40, model: 3 },
            "2right": { at: 76, model: 2 }
        };
        return at[floor + side] || null;
    }
    const k = floor * 11 + (side === "left" ? 1 : 2) * 3;
    if (!(floor === 0 && side === "right") && rand(k) > PLANT_CHANCE) {
        return null;
    }
    // the left lobby has the stairs on its edge, the ground floor has the utility corner: the plants keep clear of them. They also keep
    // out of the line: the people wait next to the shafts, up to the middle of the lobby (the left lobby has its shaft on the right, the
    // right lobby on the left), so the plants stand in the outer half.
    const QUEUE_EDGE = 56; // percent: the line never reaches past the middle
    const lo = Math.max(floor === 0 ? 40 : side === "left" ? 30 : 10, side === "right" ? QUEUE_EDGE : 0);
    const hi = side === "left" ? 100 - QUEUE_EDGE : 88;
    return { at: Math.round(lo + rand(k + 1) * (hi - lo)), model: lookFor("plant", rand(k + 2)) };
};

/** the plants of this lobby as a list (none or one) */
export const plantsIn = (floor: number, side: "left" | "right", demo = false): PlantSpot[] => {
    const p = plantIn(floor, side, demo);
    return p ? [p] : [];
};

/** the next lobby with a plant on the gardener's way up (the lobbies go: ground left, ground right, first left, ...): he may pass up to two
 *  lobbies without a plant; `gap` is how many lobbies he walks through to get there */
export const nextPlantLobby = (floor: number, side: "left" | "right", floors: number, demo = false): { floor: number; side: "left" | "right"; gap: number } | null => {
    const idx = floor * 2 + (side === "left" ? 0 : 1);
    for (let gap = 1; gap <= 3; gap++) {
        const i = idx + gap;
        const f = Math.floor(i / 2);
        const sd = i % 2 === 0 ? "left" : "right";
        if (f >= floors) {
            return null;
        }
        if (plantIn(f, sd, demo)) {
            return { floor: f, side: sd, gap };
        }
    }
    return null;
};

/** the lobbies the gardener may start from (those that have a plant and another one up the building; when there is no such pair, any lobby with a plant) */
export const plantLobbies = (floors: number): { floor: number; side: "left" | "right" }[] => {
    const out: { floor: number; side: "left" | "right" }[] = [];
    for (let f = 0; f < floors; f++) {
        (["left", "right"] as const).forEach(side => {
            if (plantIn(f, side) && nextPlantLobby(f, side, floors)) {
                out.push({ floor: f, side });
            }
        });
    }
    if (!out.length) {
        for (let f = 0; f < floors; f++) {
            (["left", "right"] as const).forEach(side => {
                if (plantIn(f, side)) {
                    out.push({ floor: f, side });
                }
            });
        }
    }
    return out;
};
