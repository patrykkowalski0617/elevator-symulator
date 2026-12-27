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

test("the drill costs only the line of its own lobby, and it can be ended (stopDrill: tests, lab)", () => {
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

test("it drips first; the plumber comes in later, takes the stairs to the leak and to the flat above, and rides down from the leak afterwards", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    expect(leakAt(sim, 2)).toBe(true);
    expect(sim.passengers.some(q => q.role === "plumber")).toBe(false); // called: not in yet
    run(sim, 9000);
    expect(sim.passengers.some(q => q.role === "plumber")).toBe(false);
    expect(run(sim, 3000, () => sim.passengers.some(q => q.role === "plumber"))).toBeGreaterThan(-1);
    const p = sim.passengers.find(q => q.role === "plumber")!;
    expect(offScore(p)).toBe(true);
    expect([p.from, p.to, p.upTo]).toEqual([0, 2, 3]);
    // up on foot, never in a car
    let rode = false;
    run(sim, 60000, () => {
        rode = rode || p.state === "riding" || p.state === "boarding";
        return p.state === "stairs" && p.from === 2;
    });
    expect(rode).toBe(false);
    expect(run(sim, 240000, () => sim.passengers.some(q => q.role === "plumberback"))).toBeGreaterThan(0);
    const back = sim.passengers.find(q => q.role === "plumberback")!;
    expect([back.from, back.to, back.side]).toEqual([2, 0, "left"]);
});

test("the cyclist is on (bot study s16cyc) and rides only in his commuting hours", () => {
    const sim = createSim(5, 1);
    expect(CYCLIST_ON).toBe(true);
    sim.clockH = 12;
    expect(canApplyCuriosity(sim, "cyclist")).toBe(false);
    sim.clockH = 23;
    expect(canApplyCuriosity(sim, "cyclist")).toBe(false);
});

// the two who hold hands keep together (SCENES_PLAN.md: holding hands)
const ready = (ps: Sim["passengers"]) =>
    ps.forEach(p => {
        p.arriveMs = 0;
        p.side = "left";
        p.patienceMs = 600000;
        p.phoneAt = -1;
        p.hopper = false;
    });

test("the two who hold hands never get in alone, and do not hold up the people behind them", () => {
    const sim = createSim(5, 1);
    sim.passengers.length = 0;
    spawn(sim, 0, 4, 3); // three fill the car up to one place
    spawn(sim, 0, 3, 2); // the pair
    spawn(sim, 0, 4, 1); // one more behind them
    ready(sim.passengers);
    const [a, b] = sim.passengers.slice(3, 5);
    const last = sim.passengers[5];
    a.hand = 0;
    b.hand = 1;
    expect(run(sim, 30000, () => sim.cars[0].phase !== "open" && sim.passengers.some(p => p.state === "riding"))).toBeGreaterThan(0);
    run(sim, 1500);
    // one place was left: the pair stays together in line and the one behind them got it
    expect([a.state, b.state]).toEqual(["waiting", "waiting"]);
    expect(last.carId).toBe(0);
    expect(last.state === "riding" || last.state === "boarding").toBe(true);
    // the next car takes both, and they get out on their floor one right after the other
    expect(run(sim, 120000, () => a.state === "riding" || b.state === "riding")).toBeGreaterThan(0);
    run(sim, 3000);
    expect([a.state, b.state]).toEqual(["riding", "riding"]);
    expect(run(sim, 60000, () => a.state === "exiting" && b.state === "exiting")).toBeGreaterThan(0);
});

test("the two who hold hands: when one of them is gone, the other one is an ordinary guest again; when one gives up, both go", () => {
    const sim = createSim(5, 1);
    sim.cars[0].oos = true; // no car comes
    sim.passengers.length = 0;
    spawn(sim, 2, 0, 2);
    ready(sim.passengers);
    const [a, b] = sim.passengers;
    a.hand = 0;
    b.hand = 1;
    // the player drops one of them on another floor: the hand lets go
    a.from = 4;
    run(sim, 200);
    expect(a.hand).toBeUndefined();
    expect(b.hand).toBeUndefined();
    // a new pair: one runs out of patience, the other goes up the stairs with him
    spawn(sim, 3, 0, 2);
    const [c, d] = sim.passengers.slice(2);
    ready([c, d]);
    c.hand = 0;
    d.hand = 1;
    c.patienceMs = 1000;
    const before = sim.gaveUp;
    expect(run(sim, 5000, () => c.state === "leaving")).toBeGreaterThan(-1);
    run(sim, 300);
    expect([c.state, d.state]).toEqual(["leaving", "leaving"]);
    expect(sim.gaveUp - before).toBe(2);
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

test("the sleepwalker gets out on the wrong floor, stands there swaying, and rides back home in the car", () => {
    const sim = createSim(5, 1);
    sim.clockH = 0;
    sim.passengers.length = 0;
    expect(sleeperOut(sim, () => 0.9)).toBe(true);
    const p = sim.passengers.find(q => q.role === "sleeper")!;
    const home = p.from;
    const wrong = p.to;
    p.arriveMs = 0;
    expect(run(sim, 60000, () => p.state === "waiting" && p.from === wrong)).toBeGreaterThan(-1);
    expect(p.to).toBe(home); // he never went into a flat there: he waits for the car home
    expect(p.swayMs).toBeGreaterThan(0);
    expect(run(sim, 90000, () => p.state === "exiting")).toBeGreaterThan(-1);
    expect(p.to).toBe(home);
});

test("the cyclist is cheered like anybody, twice at most, and thanks with his bell", () => {
    const sim = createSim(5, 1);
    sim.cars[0].oos = true;
    sim.passengers.length = 0;
    spawn(sim, 0, 3, 1);
    ready(sim.passengers);
    const p = sim.passengers[0];
    p.role = "cyclist";
    p.size = 2;
    expect(poke(sim, p.id, "click")).toBe("bell");
    expect(p.cheers).toBe(1);
    run(sim, 3000);
    expect(poke(sim, p.id, "click")).toBe("bell");
    expect(p.cheers).toBe(2);
    run(sim, 3000);
    expect(poke(sim, p.id, "click")).not.toBe("bell"); // used up: he scolds like anybody
    expect(p.cheers).toBe(2);
});

test("the plumber comes back even when his work ends in the hush of the night, and is called again if he is lost", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    leakAt(sim, 2);
    const is = (role: string) => () => sim.passengers.some(q => q.role === role);
    run(sim, 30000, is("plumber"));
    run(sim, 240000, () => !is("plumber")()); // he is upstairs, at work
    sim.clockH = 3; // the night has come
    expect(run(sim, 60000, is("plumberback"))).toBeGreaterThan(-1);
    expect(sim.leak).toBeUndefined();

    const lost = createSim(5, 1);
    leakAt(lost, 2);
    lost.later = [];
    expect(run(lost, 20000, () => lost.passengers.some(q => q.role === "plumber"))).toBeGreaterThan(-1);
});
