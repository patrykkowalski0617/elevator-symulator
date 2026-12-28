import { FADE_S, GardenPoint, flightFoot } from "./gardener";

// THE PAINTER'S WALK. He is one man (drawn once, over the building, components/floor/Painter.tsx): every flight of the stairs that he paints
// is one step of the same walk, from the top of the last one up the next.

/** where he walks during the painting of the flight above `floor`; `from` is where he stands now (null: he is not in the picture, he comes in) */
export const painterWalk = (from: GardenPoint | null, floor: number, dur: number, stairs: { stairX: number; stairW: number }): GardenPoint[] => {
    const at = (t: number, f: number, o = 1): GardenPoint => ({ t, side: "left", pct: 0, px: flightFoot(f, stairs), y: f, o });
    const here = !!from && from.o > 0 && Math.abs(from.y - floor) < 0.01;
    return here ? [at(0, floor), at(dur, floor + 1)] : [at(0, floor, 0), at(FADE_S, floor), at(dur, floor + 1)];
};
