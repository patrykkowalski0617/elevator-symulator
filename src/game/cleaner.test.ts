import { cleanerWalk, CleanerLeg, ENTER_LEFT, MOP_FLOORS } from "./cleaner";
import { GardenPoint, flightFoot } from "./gardener";

const stairs = { stairX: 4, stairW: 40 };
const DUR = { L: 9, R: 9, T: 10 };

// the whole job in a building of top floor 2, step after step, each from where the last one left him
const job = (floors: number) => {
    const legs: CleanerLeg[] = [];
    for (let f = 0; f < floors; f++) {
        legs.push({ floor: f, step: "L", spot: 40, dur: DUR.L, last: false });
        legs.push({ floor: f, step: "R", spot: 45, dur: DUR.R, last: f === floors - 1 });
        if (f < floors - 1) {
            legs.push({ floor: f, step: "T", spot: 0, dur: DUR.T, last: false });
        }
    }
    let at: GardenPoint | null = null;
    return legs.map(leg => {
        const pts = cleanerWalk(at, leg, stairs);
        const end = pts[pts.length - 1];
        at = end.o > 0 ? end : null;
        return { leg, pts };
    });
};

describe("the cleaner's walk", () => {
    const walk = job(3);
    it("is one man: every step begins exactly where the last one ended, in full view", () => {
        for (let i = 1; i < walk.length; i++) {
            const end = walk[i - 1].pts[walk[i - 1].pts.length - 1];
            const start = walk[i].pts[0];
            expect({ ...start, t: 0 }).toEqual({ ...end, t: 0 });
            expect(start.o).toBe(1);
        }
    });
    it("comes in from the street once, at the start, and is gone only at the end of the last lobby", () => {
        const all = walk.flatMap(w => w.pts);
        expect(all[0].o).toBe(0);
        expect(all[all.length - 1].o).toBe(0);
        expect(all.slice(1, -1).every(p => p.o === 1)).toBe(true);
        expect(all[0]).toMatchObject({ side: "left", y: 0 });
        // at the top he goes into the elevator queue, right by the shafts
        expect(all[all.length - 1]).toMatchObject({ side: "right", pct: 0, y: 2 });
    });
    it("climbs the flight of the floor, foot to top (the flights lean one way and the other)", () => {
        walk.filter(w => w.leg.step === "T").forEach(({ leg, pts }) => {
            const foot = pts[pts.length - 2];
            const top = pts[pts.length - 1];
            expect(foot).toMatchObject({ side: "left", pct: 0, px: flightFoot(leg.floor, stairs), y: leg.floor });
            expect(top).toMatchObject({ side: "left", pct: 0, px: flightFoot(leg.floor + 1, stairs), y: leg.floor + 1 });
        });
    });
    it("stands at his spot while he mops (24% to 78% of the lobby step), time only goes forward", () => {
        walk.filter(w => w.leg.step !== "T").forEach(({ leg, pts }) => {
            const at = pts.filter(p => p.pct === leg.spot);
            expect(at.map(p => p.t)).toEqual([+(leg.dur * 0.24).toFixed(3), +(leg.dur * 0.78).toFixed(3)]);
        });
        walk.forEach(({ leg, pts }) => {
            for (let i = 1; i < pts.length; i++) {
                expect(pts[i].t).toBeGreaterThanOrEqual(pts[i - 1].t);
            }
            expect(pts[pts.length - 1].t).toBe(leg.dur);
        });
    });
    it("after a fire alarm he comes back in at the edge of the lobby he goes on in, never out of thin air in the middle", () => {
        const back = cleanerWalk(null, { floor: 2, step: "R", spot: 40, dur: 9, last: false }, stairs);
        expect(back[0]).toMatchObject({ side: "right", pct: 93, o: 0 });
        // a step on another floor than where he stands is not a walk from there
        const far = cleanerWalk({ t: 0, side: "left", pct: 50, px: 0, y: 0, o: 1 }, { floor: 2, step: "L", spot: 40, dur: 9, last: false }, stairs);
        expect(far[0]).toMatchObject({ side: "left", pct: 3, y: 2, o: 0 });
    });
    it("in a building of one floor he walks out at the end instead", () => {
        const one = job(1);
        const end = one[one.length - 1].pts;
        expect(end[end.length - 1]).toMatchObject({ side: "right", pct: 93, o: 0 });
    });
});

describe("the cleaner's three floors higher up", () => {
    // he mops floors 2..4: from the street he takes the stairs of floors 0 and 1 without mopping
    const from = 2;
    const legs: CleanerLeg[] = [];
    for (let f = 0; f < from; f++) {
        legs.push({ floor: f, step: "T", spot: 0, dur: DUR.T, last: false, street: f === 0 });
    }
    for (let f = from; f < from + MOP_FLOORS; f++) {
        legs.push({ floor: f, step: "L", spot: 40, dur: DUR.L, last: false });
        legs.push({ floor: f, step: "R", spot: 45, dur: DUR.R, last: f === from + MOP_FLOORS - 1 });
        if (f < from + MOP_FLOORS - 1) {
            legs.push({ floor: f, step: "T", spot: 0, dur: DUR.T, last: false });
        }
    }
    let at: GardenPoint | null = null;
    const walk = legs.map(leg => {
        const pts = cleanerWalk(at, leg, stairs);
        const end = pts[pts.length - 1];
        at = end.o > 0 ? end : null;
        return { leg, pts };
    });
    it("comes in from the street at the left edge of the ground floor and walks to the stairs, no magic on a higher floor", () => {
        const first = walk[0].pts;
        expect(first[0]).toMatchObject({ side: "left", pct: ENTER_LEFT, y: 0, o: 0 });
        expect(first[first.length - 1]).toMatchObject({ side: "left", pct: 0, px: flightFoot(1, stairs), y: 1, o: 1 });
    });
    it("is one man up to his floors and through them, and goes to the elevator after the third", () => {
        for (let i = 1; i < walk.length; i++) {
            const end = walk[i - 1].pts[walk[i - 1].pts.length - 1];
            expect({ ...walk[i].pts[0], t: 0 }).toEqual({ ...end, t: 0 });
        }
        expect(walk.filter(w => w.leg.step !== "T").map(w => w.leg.floor)).toEqual([2, 2, 3, 3, 4, 4]);
        const all = walk.flatMap(w => w.pts);
        expect(all[all.length - 1]).toMatchObject({ side: "right", pct: 0, y: 4, o: 0 });
    });
});
