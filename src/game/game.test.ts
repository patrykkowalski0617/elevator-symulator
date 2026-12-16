import {
    createSim,
    step,
    spawn,
    holdDoors,
    spawnLatecomer,
    moodOf,
    poke,
    patienceLeft,
    Sim,
    SimEvent
} from "../simulation/engine";
import { OLD_LEVELS as LEVELS } from "./fixtures";
import { newGame, applyEvent, checkEnd, newArrival, perksFor, minDelivered, priceOf, UPGRADES, crowdAt } from "./game";

const run = (sim: Sim, ms: number, each?: (s: Sim) => void) => {
    for (let t = 0; t < ms; t += 33) {
        step(sim, 33);
        if (each) {
            each(sim);
        }
    }
};

test("the simulation reports deliveries and give-ups only when asked", () => {
    const quiet = createSim(6, 1);
    spawn(quiet, 0, 3, 1);
    run(quiet, 30000);
    expect(quiet.log).toHaveLength(0);

    const sim = createSim(6, 1);
    sim.collect = true;
    spawn(sim, 0, 3, 1);
    run(sim, 30000);
    expect(sim.log.map(e => e.kind)).toEqual(["delivered"]);

    const lonely = createSim(6, 0);
    lonely.collect = true;
    spawn(lonely, 1, 4, 1, true);
    run(lonely, 200000);
    const e = lonely.log[0] as Extract<SimEvent, { kind: "gaveup" }>;
    expect(e.kind).toBe("gaveup");
    expect(e.vip).toBe(true);
});

test("holding the doors keeps them open, then needs time to recover", () => {
    const sim = createSim(5, 1);
    spawn(sim, 0, 3, 1);
    // wait for the doors to open on the ground floor
    run(sim, 6000, s => undefined);
    const car = sim.cars[0];
    // find a moment when the doors are open
    let guard = 0;
    while (car.phase !== "open" && guard++ < 2000) {
        step(sim, 33);
    }
    expect(car.phase).toBe("open");
    expect(holdDoors(sim, 0)).toBe(true);
    // right away it cannot be held again
    expect(holdDoors(sim, 0)).toBe(false);
    const heldAt = sim.time;
    run(sim, 4000);
    expect(car.phase === "open" || car.phase === "opening").toBe(true);
    run(sim, 20000);
    expect(sim.time - heldAt).toBeGreaterThan(20000);
    expect(car.holdCd).toBe(0);
});

test("a kind word forgives some waiting, but only twice", () => {
    const sim = createSim(5, 0);
    spawn(sim, 0, 3, 1);
    const p = sim.passengers[0];
    run(sim, 30000);
    const bar = patienceLeft(p, sim);
    poke(sim, p.id, "click");
    expect(p.cheers).toBe(1);
    const afterOne = patienceLeft(p, sim);
    expect(afterOne).toBeGreaterThan(bar + 0.1);
    poke(sim, p.id, "click");
    expect(p.cheers).toBe(2);
    const afterTwo = patienceLeft(p, sim);
    expect(afterTwo).toBeGreaterThan(afterOne);
    poke(sim, p.id, "click"); // no more kind words: they scold
    expect(p.cheers).toBe(2);
    expect(patienceLeft(p, sim)).toBeLessThanOrEqual(afterTwo);
});

test("a kind word visibly refills the patience bar", () => {
    const sim = createSim(6, 0);
    spawn(sim, 0, 3, 1);
    const p = sim.passengers[0];
    run(sim, 20000);
    const before = patienceLeft(p, sim);
    poke(sim, p.id, "click");
    expect(patienceLeft(p, sim)).toBeGreaterThan(before + 0.05);
});

test("VIPs are impatient", () => {
    const sim = createSim(8, 0);
    spawn(sim, 0, 5, 1);
    spawn(sim, 0, 5, 1, true);
    const [normal, vip] = sim.passengers;
    expect(vip.vip).toBe(true);
    expect(vip.patienceMs).toBeLessThan(normal.patienceMs);
});

test("scoring: quick deliveries please the guests, give-ups do not", () => {
    const level = LEVELS[0];
    const g = newGame(level);
    const start = g.satisfaction;
    applyEvent(g, { kind: "delivered", time: 0, id: 1, waitedMs: 5000, rideMs: 5000, vip: false });
    expect(g.satisfaction).toBeGreaterThan(start);
    expect(g.coins).toBeGreaterThan(40);
    const mid = g.satisfaction;
    const fb = applyEvent(g, { kind: "gaveup", time: 0, id: 2, vip: true, angry: true, floors: 6 });
    expect(fb && fb.tone).toBe("bad");
    expect(g.satisfaction).toBeLessThan(mid - 15);
    expect(g.vipLost).toBe(1);
});

test("game ends: fed-up guests lose, deliveries at the end win with stars", () => {
    const level = LEVELS[0];
    const lost = newGame(level);
    lost.satisfaction = 0;
    checkEnd(lost, level, 10);
    expect(lost.status).toBe("lost");

    const won = newGame(level);
    won.delivered = level.goal;
    checkEnd(won, level, level.durationS - 1);
    expect(won.status).toBe("playing");
    checkEnd(won, level, level.durationS);
    expect(won.status).toBe("won");
    expect(won.stars).toBeGreaterThanOrEqual(2);

    const short = newGame(level);
    short.delivered = minDelivered(level) - 1;
    checkEnd(short, level, level.durationS);
    expect(short.status).toBe("lost");
});

test("levels are consistent and arrivals stay inside the building", () => {
    LEVELS.forEach(level => {
        for (let i = 0; i < 300; i++) {
            const a = newArrival(level, Math.random);
            expect(a.from).toBeGreaterThanOrEqual(0);
            expect(a.from).toBeLessThan(level.floors);
            expect(a.to).toBeGreaterThanOrEqual(0);
            expect(a.to).toBeLessThan(level.floors);
            expect(a.to).not.toBe(a.from);
        }
        expect(crowdAt(level, 0)).toBeGreaterThan(0);
    });
});

test("the shop: prices run out and upgrades change the perks", () => {
    const g = newGame(LEVELS[0]);
    const doors = UPGRADES.find(u => u.id === "doors")!;
    expect(priceOf(g, doors, 1, 6)).toBe(60);
    g.bought.doors = 3;
    expect(priceOf(g, doors, 1, 6)).toBeNull();
    const car = UPGRADES.find(u => u.id === "car")!;
    expect(priceOf(newGame(LEVELS[0]), car, 6, 6)).toBeNull();
    expect(perksFor({ doors: 2 }).boardScale).toBeCloseTo(0.64);
    expect(perksFor({ sensor: 1 }).sensor).toBe(true);
    expect(perksFor({}).sensor).toBe(false);
    expect(perksFor({ indicator: 2 }).indicator).toBe(2);
});

test("a door sensor waits for people who are still walking in", () => {
    const run2 = (sensor: boolean) => {
        const sim = createSim(5, 1);
        sim.perks.sensor = sensor;
        spawn(sim, 3, 0, 1);
        // wait for the car to open on floor 3, then somebody walks up late
        let guard = 0;
        while (!(sim.cars[0].phase === "open" && Math.round(sim.cars[0].pos) === 3) && guard++ < 4000) {
            step(sim, 33);
        }
        run(sim, 700);
        spawn(sim, 3, 0, 1);
        run(sim, 12000);
        return sim.passengers.filter(p => p.snubs > 0).length;
    };
    expect(run2(true)).toBe(0);
});

// picks the first car, the first other floor, then the slowest runner
const seq = () => {
    const v = [0, 0, 0.999];
    return () => v.shift() || 0;
};

test("a latecomer sprints for an open car and misses it unless the doors are held", () => {
    const attempt = (hold: boolean) => {
        const sim = createSim(5, 1);
        spawn(sim, 2, 0, 1);
        let guard = 0;
        while (!(sim.cars[0].phase === "open" && sim.passengers[0].state === "riding") && guard++ < 6000) {
            step(sim, 33);
        }
        expect(spawnLatecomer(sim, seq())).toBe(true);
        const late = sim.passengers.find(p => p.late)!;
        expect(moodOf(sim, late)).toBe("rushing");
        if (hold) {
            holdDoors(sim, 0);
        }
        run(sim, 4000);
        return { snubs: late.snubs, in: late.state !== "waiting" };
    };
    expect(attempt(false).snubs).toBeGreaterThan(0);
    const held = attempt(true);
    expect(held.snubs).toBe(0);
    expect(held.in).toBe(true);
});

test("somebody losing patience near a coffee corner grabs a coffee and calms down", () => {
    const sim = createSim(5, 1);
    sim.perks.coffee = 3; // coffee corners on every floor
    spawn(sim, 3, 0, 1);
    const p = sim.passengers[0];
    p.arriveMs = 0;
    p.waitedMs = p.patienceMs * 0.7;
    const before = patienceLeft(p, sim);
    step(sim, 33);
    expect(p.coffeed).toBe(true);
    expect(moodOf(sim, p)).toBe("coffee");
    // the waiting time stands still during the break, and the person
    // comes back calmer than they left
    run(sim, 9500);
    expect(p.coffeeMs).toBe(0);
    expect(p.state).toBe("waiting");
    expect(patienceLeft(p, sim)).toBeGreaterThan(before + 0.3);
});

test("there is one coffee machine per floor: one person at a time, the most fed-up first", () => {
    const sim = createSim(5, 1);
    sim.perks.coffee = 3;
    sim.cars = []; // no car comes: only the machine matters here
    spawn(sim, 3, 0, 2);
    const [a, b] = sim.passengers;
    [a, b].forEach(p => (p.arriveMs = 0));
    a.waitedMs = a.patienceMs * 0.65; // fed up
    b.waitedMs = a.patienceMs * 0.75; // even more fed up
    step(sim, 33);
    expect(b.coffeed).toBe(true);
    expect(a.coffeed).toBe(false);
    run(sim, 1000); // b is still walking or drinking: a has to wait
    expect(a.coffeed).toBe(false);
    run(sim, 8000); // b is on the way back, the machine is free again
    expect(a.coffeed).toBe(true);
});
