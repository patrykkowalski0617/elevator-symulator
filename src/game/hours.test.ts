import { HOURS, inHours, offHours } from "./hours";
import { applyCuriosity, dressArrivals, newCuriosities, planCuriosity } from "./curiosities";
import { createSim, spawn, step } from "../simulation/engine";

test("the hours of a character, over midnight too", () => {
    expect(inHours([7, 20], 6.9)).toBe(false);
    expect(inHours([7, 20], 7)).toBe(true);
    expect(inHours([20, 8], 23)).toBe(true);
    expect(inHours([20, 8], 3)).toBe(true);
    expect(inHours([20, 8], 12)).toBe(false);
    // no stroller and no kid at one in the morning; no clock (the catalog, the lab): any hour
    expect(offHours("stroller", 1)).toBe(true);
    expect(offHours("kid", 1)).toBe(true);
    expect(offHours("stroller", -1)).toBe(false);
    expect(offHours("phone", 3)).toBe(false); // not in the table: anybody, any hour
    Object.values(HOURS).forEach(([a, b]) => expect(a !== b).toBe(true));
});

test("a curiosity outside its hours is never planned", () => {
    const st = newCuriosities();
    for (let t = 0; t < 4000; t += 1) {
        const id = planCuriosity(st, t, true, Math.random, 0, () => true, () => false, 70, 1.5);
        if (id) {
            expect(offHours(id, 1.5)).toBe(false);
        }
    }
});

test("a costume goes on a newcomer, never on somebody who already stands in line", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    spawn(sim, 0, 3, 1);
    const old = sim.passengers[0];
    old.arriveMs = 0; // already in line
    expect(applyCuriosity(sim, "courier")).toBe(true); // booked
    expect(dressArrivals(sim)).toBeNull();
    expect(old.parcel).toBe(false);
    spawn(sim, 0, 2, 1); // somebody walks in from the street
    const fresh = sim.passengers[sim.passengers.length - 1];
    expect(dressArrivals(sim)).toBe("courier");
    expect(fresh.parcel).toBe(true);
    expect(old.parcel).toBe(false);
    step(sim, 100);
});
