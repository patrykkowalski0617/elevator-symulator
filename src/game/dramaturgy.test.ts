import { createSim, spawn, sayNoRush, NO_RUSH_SHARE } from "../simulation/engine";
import { GROWTH_AT, growthAt, growthLate, deferGrowth, nearGrowth, resetGrowth, GROWTH_WAIT_S } from "./director";

test('the old man "no rush" gives the neighbours in the queue part of their patience back, and not himself', () => {
    const sim = createSim(5, 1);
    for (let i = 0; i < 4; i++) {
        spawn(sim, 0, 3, 1);
    }
    sim.passengers.forEach(p => {
        p.arriveMs = 0;
        p.side = "left";
        p.soothedMs = 0;
    });
    const elder = sim.passengers[1];
    const n = sayNoRush(sim, elder);
    expect(n).toBeGreaterThanOrEqual(2);
    expect(elder.soothedMs).toBe(0);
    const calmed = sim.passengers.filter(p => p !== elder && p.soothedMs > 0);
    expect(calmed.length).toBe(n);
    calmed.forEach(p => expect(p.soothedMs).toBeCloseTo(p.patienceMs * NO_RUSH_SHARE, 5));
});

test("a new floor waits for what must be finished, but never longer than GROWTH_WAIT_S", () => {
    resetGrowth();
    const at = GROWTH_AT[0];
    expect(growthAt(at + 1)).toBe(1); // nothing going on: the floor comes on time
    resetGrowth();
    deferGrowth(at + 1, true, 0);
    expect(growthAt(at + 2)).toBe(0); // an alarm: it waits
    deferGrowth(at + 10, true, 0);
    expect(growthAt(at + 11)).toBe(0);
    deferGrowth(at + 11, false, 0);
    expect(growthAt(at + 12)).toBe(1); // the alarm is over: now
    resetGrowth();
    for (let s = 1; s <= GROWTH_WAIT_S + 5; s++) {
        deferGrowth(at + s, true, 0);
    }
    expect(growthAt(at + GROWTH_WAIT_S + 4)).toBe(1); // it never waits for good
    expect(growthLate[0]).toBeLessThanOrEqual(GROWTH_WAIT_S + 2);
    resetGrowth();
});

test("nothing that blocks a floor starts in the last seconds before it", () => {
    resetGrowth();
    const at = GROWTH_AT[1];
    expect(nearGrowth(at - 20)).toBe(true);
    expect(nearGrowth(at - 40)).toBe(false);
    expect(nearGrowth(at + 5)).toBe(false);
});
