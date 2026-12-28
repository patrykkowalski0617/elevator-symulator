import { BowlerJob, BowlerLeg, BowlerMetrics, absX, addJob, bowlerAt, bowlerExit, bowlerLeg, nextJob } from "./bowler";

const m: BowlerMetrics = { lobbyW: 200, shaftW: 100, stairX: 5, stairW: 40, floorH: 60 };
const win: BowlerJob = { kind: "window", floor: 1, side: "right", at: 50 };
const lamp: BowlerJob = { kind: "bulb", floor: 3, side: "left", at: 50 };

/** no jumps: between two moments close together he has moved only a little */
const smooth = (leg: BowlerLeg) => {
    let prev = bowlerAt(leg, 0, m);
    for (let t = 0.05; t <= leg.total; t += 0.05) {
        const p = bowlerAt(leg, t, m);
        expect(Math.abs(p.x - prev.x)).toBeLessThan(5);
        expect(Math.abs(p.y - prev.y)).toBeLessThan(0.05);
        prev = p;
    }
};

test("the same job is taken once", () => {
    expect(addJob(addJob([], win), { ...win })).toHaveLength(1);
    expect(addJob([win], lamp)).toHaveLength(2);
});

test("he comes in, shuts the window, walks and takes the stairs to the lamp, and leaves: one unbroken walk", () => {
    const first = bowlerLeg(null, win, m);
    expect(bowlerAt(first, 0, m).o).toBe(0);
    smooth(first);
    const atWindow = bowlerAt(first, first.total, m);
    const second = bowlerLeg(atWindow, lamp, m);
    const start = bowlerAt(second, 0, m);
    expect(start.x).toBeCloseTo(atWindow.x, 3);
    expect(start.y).toBe(1);
    expect(start.o).toBe(1); // he does not appear again: he is there
    smooth(second);
    expect(second.effects.map(e => e.what)).toEqual(["ladder", "relit", "done"]);
    const atLamp = bowlerAt(second, second.total, m);
    const out = bowlerExit(atLamp, m);
    expect(bowlerAt(out, 0, m).x).toBeCloseTo(atLamp.x, 3);
    smooth(out);
    expect(bowlerAt(out, out.total, m).o).toBe(0);
});

test("a new route from the middle of a flight goes on from that very spot, up or down", () => {
    const leg = bowlerLeg(bowlerAt(bowlerLeg(null, win, m), 99, m), lamp, m);
    let mid = 0;
    for (let t = 0; t < leg.arrive; t += 0.1) {
        const y = bowlerAt(leg, t, m).y;
        if (y > 1.4 && y < 1.6) {
            mid = t;
        }
    }
    expect(mid).toBeGreaterThan(0);
    const from = bowlerAt(leg, mid, m);
    [win, lamp].forEach(job => {
        const next = bowlerLeg(from, job, m);
        expect(bowlerAt(next, 0, m).x).toBeCloseTo(from.x, 3);
        expect(bowlerAt(next, 0, m).y).toBeCloseTo(from.y, 3);
        smooth(next);
    });
    smooth(bowlerExit(from, m));
});

test("the nearest job comes first", () => {
    const here = { x: absX({ side: "right", pct: 80, px: 0 }, m), y: 1, o: 1 };
    expect(nextJob(here, [lamp, win], m)).toBe(win);
    expect(nextJob({ x: 20, y: 3, o: 1 }, [win, lamp], m)).toBe(lamp);
});

test("the walk ends where its clock ends (a point past the end would be dropped, and he would jump)", () => {
    for (let x = 20; x < 420; x += 0.7131) {
        const leg = bowlerExit({ x, y: 2, o: 1 }, m);
        expect(leg.points[leg.points.length - 1].t).toBeLessThanOrEqual(leg.total);
    }
});
