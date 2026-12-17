import { createSim, spawn, step } from "../simulation/engine";
import { newGame } from "./game";
import { LEVELS } from "./levels";
import { coachText, newLearned } from "./coach";

const fresh = () => {
    const sim = createSim(5, 1);
    const g = newGame(LEVELS[0]);
    return { sim, g };
};

test("the opening says what to watch first, then teaches the cheer, and stops once it is done", () => {
    const { sim, g } = fresh();
    const learned = newLearned();
    expect(coachText(sim, g, 3, learned, false)).toMatch(/Residents call a car/);
    // somebody who has waited long and nobody has cheered them yet
    sim.cars[0].oos = true;
    spawn(sim, 0, 3, 1);
    const p = sim.passengers[sim.passengers.length - 1];
    p.arriveMs = 0;
    p.patienceMs = 10000;
    p.waitedMs = 8000;
    g.delivered = 1;
    expect(coachText(sim, g, 60, learned, false)).toMatch(/Click them/);
    expect(coachText(sim, g, 60, learned, true)).toMatch(/Tap them/);
    // after a cheer, that lesson is gone for good
    p.cheers = 1;
    expect(coachText(sim, g, 61, learned, false)).toBeNull();
    p.cheers = 0;
    expect(coachText(sim, g, 62, learned, false)).toBeNull();
    expect(learned.cheer).toBe(true);
});

test("no lessons after the first five minutes", () => {
    const { sim, g } = fresh();
    expect(coachText(sim, g, 301, newLearned(), false)).toBeNull();
    step(sim, 50);
});
