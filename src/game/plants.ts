// The plants of the building: they stand in some lobbies from the start, for the whole run, in random places.
// The gardener (the "plant" surprise) comes to one of them and waters it.

export const PLANT_MODELS = 4; // 0 leafy bush, 1 tall ficus, 2 cactus, 3 flowers in a blue pot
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

/** the plant of this lobby, or null; the same answer every time. The right lobby of the ground floor always has one, so the gardener always has work. */
export const plantIn = (floor: number, side: "left" | "right", demo = false): PlantSpot | null => {
    if (demo) {
        return floor === 1 && side === "right" ? { at: 62, model: 1 } : null;
    }
    const k = floor * 11 + (side === "left" ? 1 : 2) * 3;
    if (!(floor === 0 && side === "right") && rand(k) > PLANT_CHANCE) {
        return null;
    }
    // the left lobby has the stairs on its edge, the ground floor has the utility corner: the plant keeps clear of them
    const lo = floor === 0 ? 40 : side === "left" ? 30 : 10;
    return { at: Math.round(lo + rand(k + 1) * (88 - lo)), model: Math.floor(rand(k + 2) * PLANT_MODELS) % PLANT_MODELS };
};

/** the lobbies that have a plant */
export const plantLobbies = (floors: number): { floor: number; side: "left" | "right" }[] => {
    const out: { floor: number; side: "left" | "right" }[] = [];
    for (let f = 0; f < floors; f++) {
        (["left", "right"] as const).forEach(side => {
            if (plantIn(f, side)) {
                out.push({ floor: f, side });
            }
        });
    }
    return out;
};
