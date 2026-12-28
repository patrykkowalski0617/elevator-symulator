import { createSim, offScore, step } from "../simulation/engine";
import { callCleaner, cleanerWalk, takeCleaner } from "./cleaner";

const ride = (sim: ReturnType<typeof createSim>) => {
    for (let ms = 0; ms < 120000; ms += 100) {
        step(sim, 100);
        const got = takeCleaner(sim);
        if (got) {
            return got;
        }
    }
    return null;
};

test("the cleaner walks in, rides up to his floor and leaves the simulation there, counted by nobody", () => {
    const sim = createSim(6, 1);
    expect(callCleaner(sim, 3, 5)).toBe(true);
    expect(offScore(sim.passengers[0])).toBe(true);
    expect(ride(sim)).toEqual({ floor: 3, end: 5, via: "lift" });
    expect(sim.passengers).toHaveLength(0);
    expect(sim.gaveUp).toBe(0);
});

test("with no elevator for long he takes the stairs", () => {
    const sim = createSim(6, 1);
    sim.cars[0].oos = true;
    callCleaner(sim, 2);
    expect(ride(sim)).toEqual({ floor: 2, end: undefined, via: "stairs" });
    expect(sim.gaveUp).toBe(0);
});

test("out of the elevator he is there at once, on the floor where the guest was", () => {
    const [first] = cleanerWalk(null, { floor: 3, step: "L", spot: 40, dur: 9, last: false, via: "lift" }, { stairX: 5, stairW: 40 });
    expect([first.y, first.o, first.pct]).toEqual([3, 1, 92]);
});
