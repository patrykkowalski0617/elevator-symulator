import { GardenPoint, Side, flightFoot } from "./gardener";
import { Sim, spawn } from "../simulation/engine";
// THE CLEANER'S WALK. He is one man (drawn once, over the lobbies and the shafts, see components/floor/Cleaner.tsx). The lobbies keep the
// clock of his job (components/floor/scenes.tsx: the left lobby, the right one, the stairs, the next floor) and tell him every step; here
// is where he walks during a step, from where the last one left him. The walk is pure: a list of points on the clock of the step.
//
// Upstairs he goes like anybody else: he walks in from the street, waits for an elevator (or takes the stairs when it is too long) and rides
// to the first floor of his job (callCleaner); there the guest is taken out of the simulation and the one who mops takes over (takeCleaner).

/** how many floors next to each other he mops on one visit (any three: the first is chosen in curiosities.ts sceneTarget) */
export const MOP_FLOORS = 3;
export const FADE_S = 0.4;
export const ENTER_LEFT = 3; // he comes in from the street at the left edge (percent of the lobby)
export const ENTER_RIGHT = 93;
export const STAIR_WALK = 0.4; // the share of the stairs step spent crossing the hall to the foot of the flight (the rest is the flight)

export interface CleanerLeg {
    floor: number;
    step: "L" | "R" | "T"; // the left lobby, the right lobby, up the stairs
    spot: number; // where he mops (percent of the lobby)
    dur: number;
    last: boolean; // the last lobby: from here he goes to the elevator (or out, in a building of one floor)
    via?: "lift" | "stairs"; // the first lobby of a job upstairs: he has just got out of the elevator, or come up the stairs
}

/** he walks in from the street to go up to `floor` and mop from there to `end`; false: no room in the lobby just now */
export const callCleaner = (sim: Sim, floor: number, end?: number): boolean => {
    if (!spawn(sim, 0, floor, 1)) {
        return false;
    }
    const p = sim.passengers[sim.passengers.length - 1];
    p.role = "mopup"; // at work: not a guest who is delivered or gives up (offScore)
    p.cleaner = true; // (drawn with his mop and bucket)
    p.side = "left";
    p.exitSide = "left";
    p.hopper = false;
    p.phoneAt = -1;
    p.upTo = end;
    return true;
};

/** the cleaner who has just got to his floor, by elevator or on foot: he leaves the simulation and starts to work (null: nobody has) */
export const takeCleaner = (sim: Sim): { floor: number; end?: number; via: "lift" | "stairs" } | null => {
    const i = sim.passengers.findIndex(p => p.role === "mopup" && p.state === "exiting" && !p.evac && p.to > 0);
    if (i < 0) {
        return null;
    }
    const [p] = sim.passengers.splice(i, 1);
    return { floor: p.to, end: p.upTo, via: p.viaStairs ? "stairs" : "lift" };
};

/** where he walks during this step; `from` is where he stands now (null: he is not in the picture, he comes in) */
export const cleanerWalk = (from: GardenPoint | null, leg: CleanerLeg, stairs: { stairX: number; stairW: number }): GardenPoint[] => {
    const { floor, step, spot, dur } = leg;
    const pts: GardenPoint[] = [];
    const put = (t: number, side: Side, pct: number, px: number, y: number, o = 1) => pts.push({ t: +t.toFixed(3), side, pct, px, y, o });
    const here = from && from.o > 0 && Math.abs(from.y - floor) < 0.01 ? from : null;
    // where he starts: where he is, or he comes in (from the street in the left lobby; in the right one or on the stairs, after a fire
    // alarm, from the edge of the lobby he goes back to)
    const enter =
        step === "R" ? { side: "right" as Side, pct: ENTER_RIGHT, px: 0 } : step === "L" ? { side: "left" as Side, pct: ENTER_LEFT, px: 0 } : { side: "right" as Side, pct: 0, px: 0 };
    // from the elevator or off the stairs he is simply there, on the spot where the guest was: nothing fades in
    const arrived = !here && leg.via ? (leg.via === "lift" ? { side: "left" as Side, pct: 92, px: 0 } : { side: "left" as Side, pct: 0, px: flightFoot(floor, stairs) }) : null;
    const s = here || { ...(arrived || enter), y: floor };
    put(0, s.side, s.pct, s.px, floor, here || arrived ? 1 : 0);
    if (!here && !arrived) {
        put(FADE_S, s.side, s.pct, s.px, floor);
    }
    if (step === "T") {
        // across the hall, in front of the elevators, to the foot of the flight, and up it to the next floor
        const walk = dur * STAIR_WALK;
        put(walk, "left", 0, flightFoot(floor, stairs), floor);
        put(dur, "left", 0, flightFoot(floor + 1, stairs), floor + 1);
        return pts;
    }
    // to his spot, where he mops (the bucket on the floor beside him), then on: from the left lobby across to the right one; from the
    // right one back towards the elevators (the stairs are on the left); from the last one into the elevator queue, or out of the building
    const side: Side = step === "L" ? "left" : "right";
    put(Math.max(pts[pts.length - 1].t, dur * 0.24), side, spot, 0, floor);
    put(dur * 0.78, side, spot, 0, floor);
    if (step === "L") {
        put(dur, "right", 0, 0, floor);
    } else if (!leg.last) {
        put(dur, "right", 0, 0, floor);
    } else {
        const out = floor === 0 ? ENTER_RIGHT : 0;
        put(dur - FADE_S, "right", out, floor === 0 ? 0 : 4, floor);
        put(dur, "right", out, floor === 0 ? 0 : 4, floor, 0);
    }
    return pts;
};
