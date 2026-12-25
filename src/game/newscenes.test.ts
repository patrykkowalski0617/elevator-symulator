import { createSim, offScore, poke, spawn, step, Sim } from "../simulation/engine";
import { applyCuriosity, canApplyCuriosity, catComesHome, catHomeFloor, CYCLIST_ON, DRILL_MS, leakAt, setCatHome, sleeperOut, startDrill, stopDrill } from "./curiosities";

// THE NEW SCENES (SCENES_PLAN.md): what each of them does in the simulation

const run = (sim: Sim, ms: number, until?: () => boolean) => {
    for (let t = 0; t < ms; t += 100) {
        step(sim, 100);
        if (until && until()) {
            return t;
        }
    }
    return -1;
};

test("the pizza man rides up with the box and comes back down without it", () => {
    const sim = createSim(5, 1);
    sim.clockH = -1; // the catalog way: the costume goes on somebody who waits
    sim.passengers.length = 0;
    spawn(sim, 0, 3, 1);
    const p = sim.passengers[0];
    p.arriveMs = 0;
    p.hopper = false;
    expect(applyCuriosity(sim, "pizza")).toBe(true);
    expect(p.role).toBe("pizza");
    expect(run(sim, 120000, () => sim.passengers.some(q => q.role === "pizzaback"))).toBeGreaterThan(0);
    const back = sim.passengers.find(q => q.role === "pizzaback")!;
    expect([back.from, back.to]).toEqual([3, 0]);
});

test("the sleepwalker does not count, never gives up, and a click wakes him and sends him home", () => {
    const sim = createSim(5, 1);
    sim.clockH = 0;
    sim.cars[0].oos = true; // no car comes
    expect(sleeperOut(sim, () => 0.5)).toBe(true);
    const p = sim.passengers.find(q => q.role === "sleeper")!;
    expect(offScore(p)).toBe(true);
    expect(p.sleeping).toBe(true);
    const home = p.back!.to;
    run(sim, 90000);
    expect(p.state).toBe("waiting"); // a minute and a half without a car: he still sleeps on his feet
    expect(poke(sim, p.id, "click")).toBe("woke");
    expect(p.sleeping).toBe(false);
    expect(p.to).toBe(home);
});

test("the drill costs only the line of its own lobby, and a knock stops it", () => {
    const sim = createSim(5, 1);
    sim.cars[0].oos = true;
    spawn(sim, 2, 0, 1);
    spawn(sim, 3, 0, 1);
    const [a, b] = sim.passengers;
    [a, b].forEach(p => {
        p.arriveMs = 0;
        p.side = "left";
        p.patienceMs = 600000;
        p.phoneAt = -1;
    });
    startDrill(sim, 2, "left");
    run(sim, DRILL_MS + 500);
    expect(sim.drill).toBeUndefined();
    // the same wait, plus about 15% of the patience for the one who heard it
    expect(a.waitedMs - b.waitedMs).toBeGreaterThan(600000 * 0.12);
    expect(a.waitedMs - b.waitedMs).toBeLessThan(600000 * 0.18);
    startDrill(sim, 2, "left");
    stopDrill(sim);
    const w = a.waitedMs - b.waitedMs;
    run(sim, 3000);
    expect(a.waitedMs - b.waitedMs).toBeCloseTo(w, -2);
});

test("the plumber rides to the leak, climbs to the flat above, and rides down from the leak afterwards", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    expect(leakAt(sim, 2)).toBe(true);
    const p = sim.passengers.find(q => q.role === "plumber")!;
    expect(offScore(p)).toBe(true);
    expect([p.from, p.to, p.upTo]).toEqual([0, 2, 3]);
    expect(run(sim, 240000, () => sim.passengers.some(q => q.role === "plumberback"))).toBeGreaterThan(0);
    const back = sim.passengers.find(q => q.role === "plumberback")!;
    expect([back.from, back.to, back.side]).toEqual([2, 0, "left"]);
});

test("the cyclist stays switched off until the bot study", () => {
    const sim = createSim(5, 1);
    sim.clockH = 7;
    expect(CYCLIST_ON).toBe(false);
    expect(canApplyCuriosity(sim, "cyclist")).toBe(false);
});

test("the lost cat comes home: the people waiting on its floor are touched", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    setCatHome(3, 0);
    const home = catHomeFloor(sim.floors);
    expect(catComesHome(sim)).toBe(true);
    expect(canApplyCuriosity(sim, "cat")).toBe(false); // one cat on the screen at a time
    const c = sim.passengers[0];
    expect([c.from, c.to, c.pet]).toEqual([0, home, "cat"]);
    // somebody comes out on the lady's floor while the cat rides up
    expect(run(sim, 60000, () => c.state === "riding")).toBeGreaterThan(0);
    spawn(sim, home, 0, 1);
    const w = sim.passengers[sim.passengers.length - 1];
    w.arriveMs = 0;
    w.patienceMs = 600000;
    w.phoneAt = -1;
    const before = w.soothedMs;
    expect(run(sim, 60000, () => c.state === "exiting")).toBeGreaterThan(0);
    expect(w.soothedMs - before).toBeGreaterThanOrEqual(600000 * 0.3 - 1);
});
