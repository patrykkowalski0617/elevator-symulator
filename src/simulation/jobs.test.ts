import { createSim, step, expressCarId, serviceCarId, expressLineOf } from "./engine";
import { carsNeeded, priceOf, UPGRADES, newGame } from "../game/game";
import { LEVELS } from "../game/levels";

// A car has one job at most (the first express car, the second one, the service elevator) and one ordinary car always stays.

const jobsOf = (sim: ReturnType<typeof createSim>) =>
    sim.cars.map(c => (expressLineOf(sim, c.id) > 0 ? "express" + expressLineOf(sim, c.id) : c.id === serviceCarId(sim) ? "service" : "plain"));

test("the service elevator and the express car are never the same car, whichever was bought first", () => {
    const a = createSim(6, 4);
    a.perks.service = 1;
    step(a, 50);
    a.perks.express = 1;
    step(a, 50);
    expect(serviceCarId(a)).toBeGreaterThanOrEqual(0);
    expect(expressCarId(a)).toBeGreaterThanOrEqual(0);
    expect(serviceCarId(a)).not.toBe(expressCarId(a));

    const b = createSim(6, 4);
    b.perks.express = 1;
    step(b, 50);
    b.perks.service = 1;
    step(b, 50);
    expect(serviceCarId(b)).not.toBe(expressCarId(b));
});

test("a game where one car has both jobs is mended: the express car stays, the service elevator gets another car", () => {
    const sim = createSim(6, 4);
    sim.perks.express = 1;
    sim.perks.service = 1;
    sim.expressId = 3;
    sim.serviceId = 3;
    step(sim, 50);
    expect(sim.expressId).toBe(3);
    expect(serviceCarId(sim)).toBe(2);
});

test("one ordinary car always stays", () => {
    // three cars: the first express car and the service elevator leave one ordinary car; the second express car has no car to take
    const sim = createSim(6, 3);
    sim.perks.service = 1;
    sim.perks.express = 1;
    sim.perks.express2 = 1;
    for (let i = 0; i < 5; i++) {
        step(sim, 50);
    }
    expect(jobsOf(sim).filter(j => j === "plain").length).toBeGreaterThanOrEqual(1);
    // four cars: all three jobs, one ordinary car
    const big = createSim(6, 4);
    big.perks.service = 1;
    big.perks.express = 1;
    big.perks.express2 = 1;
    for (let i = 0; i < 5; i++) {
        step(big, 50);
    }
    expect(jobsOf(big).sort()).toEqual(["express1", "express2", "plain", "service"]);
});

test("the shop asks for the cars the jobs need and one more", () => {
    const g = newGame(LEVELS[0]);
    expect(carsNeeded(g.bought, "express")).toBe(2);
    expect(carsNeeded(g.bought, "service")).toBe(3);
    g.bought.service = 1;
    expect(carsNeeded(g.bought, "express")).toBe(3);
    g.bought.express = 2; // the first express car and its speed: the second one comes next
    expect(carsNeeded(g.bought, "express")).toBe(4);
    delete g.bought.service;
    expect(carsNeeded(g.bought, "express")).toBe(3);
    g.bought.express = 3;
    expect(carsNeeded(g.bought, "service")).toBe(4);

    const express = UPGRADES.find(u => u.id === "express")!;
    const service = UPGRADES.find(u => u.id === "service")!;
    const fresh = newGame(LEVELS[0]);
    fresh.coins = 9999;
    expect(priceOf(fresh, service, 2, 6)).toBe(null);
    expect(priceOf(fresh, service, 3, 6)).not.toBe(null);
    fresh.bought.service = 1;
    expect(priceOf(fresh, express, 2, 6)).toBe(null);
    expect(priceOf(fresh, express, 3, 6)).not.toBe(null);
});
