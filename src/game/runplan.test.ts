import { FROM_START, GROWTH_AT, OPENING, SHELF_AFTER_S, PICKS, fitsHour, isOpen, isUnlocked, LEVEL_STEP_S, makeRunPlan, modsOf, newSeed, parseSeed } from "./runplan";
import { hourAt } from "./clock";
import { UPGRADES, nextText } from "./game";
import { ERA_S } from "./director";
import { createSim, step, spawn, poke, breakDown, isDown, patienceLeft, expressCarId, expressLineOf, expressStops, toggleExpressStop, prioritize, moodOf, restorePower, Sim } from "../simulation/engine";
import { perksFor, priceOf, newGame } from "./game";
import { LEVELS } from "./levels";
import { applyCuriosity } from "./curiosities";
import { newAutoMemory, runAutomatics, runBreakdown, runEvent, spawnTourGroup } from "./runevents";

test("the same seed gives the same plan, different seeds give different ones", () => {
    expect(makeRunPlan(4242)).toEqual(makeRunPlan(4242));
    const plans = [1, 2, 3, 4, 5, 6, 7, 8].map(s => JSON.stringify(makeRunPlan(s)));
    expect(new Set(plans).size).toBe(plans.length);
    const orders = new Set([1, 2, 3, 4, 5, 6].map(s => Object.keys(makeRunPlan(s).unlock).sort((a, b) => makeRunPlan(s).unlock[a] - makeRunPlan(s).unlock[b]).join()));
    // every shelf opens in a night (week.ts): the nights are fixed, only the two cheap items swap their nights
    expect(orders.size).toBeGreaterThanOrEqual(2);
});

test("the opening is the same for every seed: nothing new in the shop, no event, in the first ninety seconds", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const plan = makeRunPlan(seed);
        UPGRADES.forEach(u => {
            if (FROM_START.includes(u.id)) {
                expect(isUnlocked(plan, u.id, 0)).toBe(true);
            } else {
                expect(isUnlocked(plan, u.id, OPENING)).toBe(false);
            }
        });
        expect(plan.events.every(e => e.t > OPENING)).toBe(true);
        expect(plan.elderEra).toBeLessThan(2);
    }
});

test("every shop item is on a shelf in the plan, and the whole shop is open before the end of the run", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const plan = makeRunPlan(seed);
        UPGRADES.forEach(u => expect(plan.unlock[u.id]).toBeDefined());
        UPGRADES.forEach(u => expect(isUnlocked(plan, u.id, GROWTH_AT[GROWTH_AT.length - 1] + SHELF_AFTER_S + 4)).toBe(true));
        // the traps of the first minutes: the express car and the fast drives are never among the first things to appear
        const first = Object.keys(plan.unlock).filter(id => plan.unlock[id] > 0).sort((a, b) => plan.unlock[a] - plan.unlock[b]).slice(0, 4);
        ["express", "speed", "dispatcher"].forEach(id => expect(first).not.toContain(id));
    }
});

test("every new floor brings a new shelf to the shop, five seconds after the floor, never in the same second", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const plan = makeRunPlan(seed);
        const times = Object.keys(plan.unlock).map(id => plan.unlock[id]);
        GROWTH_AT.forEach(at => {
            expect(times.some(x => x >= at + SHELF_AFTER_S && x <= at + SHELF_AFTER_S + 3)).toBe(true);
            expect(times.some(x => x >= at - 5 && x < at + SHELF_AFTER_S)).toBe(false); // nothing opens together with the growth
        });
    }
});

test("three different perks are offered at every new floor", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const plan = makeRunPlan(seed);
        expect(plan.picks).toHaveLength(6);
        plan.picks.forEach(offer => {
            expect(new Set(offer).size).toBe(3);
            offer.forEach(id => expect(PICKS.some(p => p.id === id)).toBe(true));
        });
    }
    // every perk does something
    PICKS.forEach(p => expect(modsOf([p.id])).not.toEqual(modsOf([])));
});

test("events: one about every two to three minutes, the late ones only late, every one at its own hour of the day", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const { events } = makeRunPlan(seed);
        expect(events.length).toBeGreaterThanOrEqual(8);
        events.forEach((e, i) => {
            if (i) {
                expect(e.t - events[i - 1].t).toBeGreaterThanOrEqual(130);
                // an event that would fall into the night waits for the morning (the night and the early morning: 90 s at most)
                expect(e.t - events[i - 1].t).toBeLessThanOrEqual(181 + 90);
            }
            // nobody moves house at three in the morning, and a house-warming is an evening thing
            expect(fitsHour(e.id, hourAt(e.t))).toBe(true);
            if (e.id === "power") {
                expect(e.t).toBeGreaterThanOrEqual(2 * ERA_S);
            }
            if (e.id === "delegation") {
                expect(e.t).toBeGreaterThanOrEqual(ERA_S);
            }
        });
        expect(events[events.length - 1].t).toBeGreaterThan(1800); // the game goes on after thirty minutes
        // every kind comes in a long run
        ["moving", "tenants", "party", "delegation", "heat", "power"].forEach(id => expect(events.some(e => e.id === id)).toBe(true));
    }
});

test("the seed typed in the menu", () => {
    expect(parseSeed("123456")).toBe(123456);
    expect(parseSeed(" 77 ")).toBe(77);
    expect(parseSeed("")).toBeNull();
    expect(parseSeed("abc")).toBeNull();
    expect(parseSeed("0")).toBeNull();
    const s = newSeed();
    expect(parseSeed(String(s))).toBe(s);
});

// ---- what the events and the helpers do in the building ---------------------------------------

const world = (floors = 6, cars = 2): Sim => createSim(floors, cars);
const run = (sim: Sim, ms: number) => {
    for (let t = 0; t < ms; t += 50) {
        step(sim, 50);
    }
};

test("a power cut: the cars stand still, with the riders inside, until the fuse box is reset; then it goes on", () => {
    const sim = world(5, 1);
    spawn(sim, 0, 4, 2);
    for (let t = 0; t < 20000 && !sim.passengers.some(p => p.state === "riding"); t += 50) {
        step(sim, 50);
    }
    expect(sim.passengers.some(p => p.state === "riding")).toBe(true);
    const res = runEvent(sim, "power", () => 0.5);
    expect(res).not.toBeNull();
    const pos = sim.cars[0].pos;
    run(sim, 40000);
    expect(sim.cars[0].pos).toBe(pos); // it does not end by itself
    expect(sim.powerMs).toBeGreaterThan(0);
    expect(restorePower(sim)).toBe(true); // the player clicks the fuse box
    run(sim, 40000);
    expect(sim.powerMs).toBe(0);
    expect(sim.passengers.filter(p => p.state === "riding").length).toBe(0); // everybody got where they were going
});

test("a heat wave: the people who arrive during it have less patience", () => {
    const calm = world();
    spawn(calm, 1, 3, 1);
    const hot = world();
    runEvent(hot, "heat", () => 0.5);
    spawn(hot, 1, 3, 1);
    expect(hot.passengers[0].patienceMs).toBeLessThan(calm.passengers[0].patienceMs * 0.85);
});

test("moving day, a party and a delegation put the right people into the lobby", () => {
    const sim = world(8, 3);
    runEvent(sim, "moving", () => 0.5);
    expect(sim.passengers.filter(p => p.kind === "cart")).toHaveLength(3);
    const party = world(8, 3);
    runEvent(party, "party", () => 0.5);
    expect(party.passengers).toHaveLength(6);
    expect(new Set(party.passengers.map(p => p.to)).size).toBe(1);
    const vips = world(8, 3);
    runEvent(vips, "delegation", () => 0.5);
    expect(vips.passengers.filter(p => p.vip)).toHaveLength(3);
});

test("a tour group is four people with the same destination", () => {
    const sim = world();
    expect(spawnTourGroup(sim, () => 0.5)).toBe(true);
    expect(sim.passengers).toHaveLength(4);
    expect(new Set(sim.passengers.map(p => p.to)).size).toBe(1);
    expect(new Set(sim.passengers.map(p => p.from)).size).toBe(1);
});

test("an elderly guest waits longer and boards slower than anybody", () => {
    const sim = world();
    spawn(sim, 0, 3, 1);
    spawn(sim, 0, 3, 1, false, "elder");
    expect(sim.passengers[1].patienceMs).toBeGreaterThan(sim.passengers[0].patienceMs * 1.2);
});

test("a breakdown takes one car, never two at once", () => {
    const three = world(5, 3);
    expect(runBreakdown(three)).toBe(1);
    expect(three.cars.filter(c => c.oos)).toHaveLength(1);
});

test("the engineer on duty calls himself, the dispatcher sends a car, the concierge cheers", () => {
    const eng = world(5, 2);
    breakDown(eng, true);
    run(eng, 30000);
    const down = eng.cars.find(c => c.oos)!;
    expect(isDown(eng, down)).toBe(true);
    const mem = newAutoMemory();
    expect(runAutomatics(eng, {}, 250, mem)).toEqual([]);
    expect(runAutomatics(eng, { engineer: 1 }, 250, mem)).toContain("engineer");
    expect(down.called).toBe(true);

    const disp = world(8, 2);
    spawn(disp, 7, 0, 1);
    disp.passengers[0].patienceMs = 10000;
    disp.passengers[0].arriveMs = 0;
    disp.passengers[0].waitedMs = 7500;
    disp.cars.forEach(c => (c.pos = 0));
    run(disp, 50);
    const m2 = newAutoMemory();
    expect(patienceLeft(disp.passengers[0], disp)).toBeLessThan(0.35);
    expect(runAutomatics(disp, { dispatcher: 1 }, 250, m2)).toContain("dispatch");
    expect(disp.priority).not.toBeNull();

    // the concierge walks the stairs and waves at the guest on the floor he passes
    const con = world(6, 1);
    con.cars[0].oos = true;
    spawn(con, 3, 0, 1);
    const g = con.passengers[0];
    g.patienceMs = 10000;
    g.arriveMs = 0;
    g.waitedMs = 6000;
    const memC = newAutoMemory();
    let cheered = -1;
    for (let t = 0; t < 12000; t += 250) {
        if (runAutomatics(con, { concierge: 1 }, 250, memC).includes("cheer") && cheered < 0) {
            cheered = t;
            expect(Math.round(con.concierge!.pos)).toBe(3); // he walks to the floor with the guest, and cheers there
        }
    }
    expect(cheered).toBeGreaterThan(4000); // he needs about six seconds to climb to the third floor
    expect(g.cheers).toBeGreaterThanOrEqual(1);
    // up to the top and back down
    for (let t = 0; t < 30000; t += 250) {
        runAutomatics(con, { concierge: 1 }, 250, memC);
    }
    expect(con.concierge!.pos).toBeGreaterThanOrEqual(0);
    expect(con.concierge!.pos).toBeLessThanOrEqual(5);
    // a fire alarm: he walks down the stairs to the lobby like everybody else
    con.concierge!.pos = 4;
    con.alarmMs = 20000;
    for (let t = 0; t < 10000; t += 250) {
        runAutomatics(con, { concierge: 1 }, 250, memC);
        con.alarmMs -= 250;
    }
    expect(con.concierge!.pos).toBe(0);
    con.alarmMs = 0;
    runAutomatics(con, { concierge: 1 }, 250, memC);
    expect(con.concierge!.evac).toBe(false);
    runAutomatics(con, {}, 250, memC);
    expect(con.concierge).toBeNull();
});

test("the second express car is the third level of the express upgrade: its own car, its own stops", () => {
    const g = newGame(LEVELS[0]);
    expect(UPGRADES.some(u => u.id === "express2")).toBe(false); // not a shop item of its own
    const up = UPGRADES.find(u => u.id === "express")!;
    expect(priceOf(g, up, 1, 6)).toBeNull(); // the first express car needs two cars (the shop says so, the item stays)
    expect(priceOf(g, up, 2, 6)).toBe(up.prices[0]);
    g.bought.express = 2;
    expect(priceOf(g, up, 2, 6)).toBeNull(); // the second one needs three cars
    expect(priceOf(g, up, 3, 6)).toBe(up.prices[2]);
    expect(priceOf({ ...g, bought: { express: 4 } }, up, 4, 6)).toBeNull(); // complete
    expect(perksFor({ express: 1 })).toMatchObject({ express: 1, express2: 0 });
    expect(perksFor({ express: 4 })).toMatchObject({ express: 2, express2: 2 });
    const sim = createSim(9, 4);
    sim.perks = perksFor({ express: 3 });
    run(sim, 100);
    const a = expressCarId(sim, 1);
    const b = expressCarId(sim, 2);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(a).not.toBe(b);
    expect(expressLineOf(sim, a)).toBe(1);
    expect(expressLineOf(sim, b)).toBe(2);
    // the lower half for the second one, the upper half for the first, and each is switched on its own
    expect(expressStops(sim, 2, 2)).toBe(true);
    expect(expressStops(sim, 2, 1)).toBe(false);
    expect(expressStops(sim, 7, 1)).toBe(true);
    expect(expressStops(sim, 7, 2)).toBe(false);
    toggleExpressStop(sim, 7, 2);
    expect(expressStops(sim, 7, 2)).toBe(true);
    expect(expressStops(sim, 7, 1)).toBe(true);
    // and the others still serve every floor: a trip between two floors that neither of them serves gets done
    const plain = [0, 1, 2, 3].filter(i => i !== a && i !== b);
    expect(plain).toHaveLength(2);
    spawn(sim, 3, 4, 1);
    for (let t = 0; t < 60000 && sim.passengers.length; t += 50) {
        step(sim, 50);
    }
    expect(sim.passengers.filter(p => p.state === "waiting")).toHaveLength(0);
});

test("sending a car to a floor where a car already stands does nothing and costs nothing", () => {
    const sim = world(6, 2);
    run(sim, 500);
    expect(sim.cars[0].pos).toBe(0);
    expect(prioritize(sim, 0)).toBe(false);
    expect(sim.priority).toBeNull();
    expect(sim.priorityCd).toBe(0);
    expect(prioritize(sim, 4)).toBe(true);
});

test("the engineer on duty never comes before the maintenance contract, and neither before the first breakdowns", () => {
    for (let seed = 1; seed <= 60; seed++) {
        const { unlock } = makeRunPlan(seed);
        expect(unlock.engineer).toBeGreaterThan(unlock.maintenance);
        expect(unlock.maintenance).toBeGreaterThanOrEqual(ERA_S - 60);
    }
});

test("the shop describes the next change only: one text for every level, and a finished item shows its last", () => {
    UPGRADES.forEach(u => {
        expect(u.levels).toHaveLength(u.prices.length);
        u.levels.forEach(t => expect(t.length).toBeGreaterThan(10));
        expect(nextText(u, 0)).toBe(u.levels[0]);
        expect(nextText(u, u.prices.length)).toBe(u.levels[u.levels.length - 1]);
    });
    const ind = UPGRADES.find(u => u.id === "indicator")!;
    expect(new Set(ind.levels).size).toBe(3);
});

test("a power cut: riders in a stuck car panic; if its doors are still open they run out and take the stairs", () => {
    const sim = world(5, 1);
    spawn(sim, 0, 4, 1);
    // the car is on the way up: doors closed
    for (let t = 0; t < 30000 && !(sim.cars[0].phase === "moving" && sim.passengers.some(p => p.state === "riding")); t += 50) {
        step(sim, 50);
    }
    const p = sim.passengers[0];
    expect(sim.cars[0].phase).toBe("moving");
    sim.powerMs = 18000;
    step(sim, 50);
    expect(moodOf(sim, p)).toBe("panic");
    expect(p.state).toBe("riding");
    // another car stands with its doors open
    const open = world(5, 1);
    spawn(open, 0, 4, 1);
    for (let t = 0; t < 30000 && !open.passengers.some(q => q.state === "boarding" || q.state === "riding"); t += 50) {
        step(open, 50);
    }
    const q = open.passengers[0];
    expect(["opening", "open", "closing"]).toContain(open.cars[0].phase);
    open.powerMs = 18000;
    step(open, 50);
    expect(q.state).toBe("leaving");
    expect(q.fled).toBe(true);
    expect(moodOf(open, q)).toBe("fleeing");
    run(open, 60000);
    expect(open.passengers.length).toBe(0); // they got there on foot
});

test("a bored guest who waits alone takes out the phone: the waiting counts less while it lasts", () => {
    const sim = world(5, 1);
    sim.cars[0].oos = true;
    spawn(sim, 2, 0, 1);
    const p = sim.passengers[0];
    p.arriveMs = 0;
    p.phoneAt = 5000;
    p.patienceMs = 100000;
    run(sim, 4000);
    expect(moodOf(sim, p)).not.toBe("phone");
    run(sim, 3000);
    expect(moodOf(sim, p)).toBe("phone");
    expect(p.soothedMs).toBeGreaterThan(0);
    run(sim, 20000);
    expect(p.phoneMs).toBeLessThanOrEqual(0); // once, not for ever
    expect(moodOf(sim, p)).not.toBe("phone");
});

test("the wall outlet: the guest walks off to charge, the waiting stands still, and nobody is calmed afterwards", () => {
    const sim = world(5, 1);
    sim.cars[0].oos = true;
    spawn(sim, 2, 0, 1);
    const p = sim.passengers[0];
    p.arriveMs = 0;
    p.patienceMs = 100000;
    p.hopper = false;
    p.phoned = true; // the battery ran dead on the phone
    run(sim, 2000);
    expect(applyCuriosity(sim, "charger")).toBe(true);
    const waited = p.waitedMs;
    run(sim, 8000);
    expect(p.charging).toBe(true);
    expect(p.waitedMs).toBe(waited);
    run(sim, 8000);
    expect(p.charging).toBe(false);
    expect(p.soothedMs).toBe(0);
    run(sim, 1000);
    expect(p.waitedMs).toBeGreaterThan(waited);
});

test("the dog barks: only the guest next to the dog walker loses patience faster, and a click calms the dog", () => {
    const sim = world(5, 1);
    sim.cars[0].oos = true;
    spawn(sim, 0, 3, 1);
    spawn(sim, 0, 2, 1);
    spawn(sim, 0, 4, 1);
    const [dog, next, far] = sim.passengers;
    [dog, next, far].forEach(p => {
        p.arriveMs = 0;
        p.patienceMs = 1e6;
        p.hopper = false;
        p.phoneAt = -1;
        p.side = dog.side;
    });
    dog.role = "dog";
    run(sim, 10000);
    expect(next.waitedMs).toBeGreaterThan(far.waitedMs);
    expect(far.waitedMs).toBeGreaterThan(0);
    poke(sim, dog.id, "click");
    expect(dog.calmMs).toBeGreaterThan(0);
    expect(dog.cheers).toBe(0);
    const before = next.waitedMs - far.waitedMs;
    run(sim, 10000);
    expect(next.waitedMs - far.waitedMs).toBeCloseTo(before, 0);
});

test("a power cut: a rider who cannot run out is never left behind open doors: the doors finish closing", () => {
    const sim = world(5, 1);
    spawn(sim, 0, 4, 1);
    for (let t = 0; t < 30000 && !sim.passengers.some(q => q.state === "boarding" || q.state === "riding"); t += 50) {
        step(sim, 50);
    }
    const p = sim.passengers[0];
    p.size = 2; // on wheels: cannot take the stairs
    sim.cars[0].phase = "open";
    sim.cars[0].timer = 0;
    sim.powerMs = 18000;
    run(sim, 3000);
    expect(p.state === "riding" || p.state === "boarding").toBe(true);
    expect(sim.cars[0].phase).not.toBe("open");
    expect(sim.cars[0].phase).not.toBe("opening");
    run(sim, 3000);
    expect(sim.cars[0].phase).toBe("idle");
});

test("a house-warming that cannot start (fire alarm, full lobby) dresses nobody up", () => {
    const sim = createSim(7, 2);
    spawn(sim, 3, 0, 2);
    spawn(sim, 5, 1, 1);
    sim.alarmMs = 5000; // nobody new can come during an alarm
    expect(runEvent(sim, "party", () => 0.3)).toBeNull();
    expect(sim.passengers.length).toBe(3);
    expect(sim.passengers.some(p => p.party)).toBe(false);
});

test("the next level of an upgrade comes to the shop at its own time, at least a minute after the one before it; only the shelf decides, never the money or the cars", () => {
    for (let seed = 1; seed <= 50; seed++) {
        const plan = makeRunPlan(seed);
        const up = { id: "speed", prices: [10, 20, 30, 40] };
        const at = plan.levelAt.speed;
        expect(at[0]).toBe(plan.unlock.speed);
        for (let i = 1; i < at.length; i++) {
            expect(at[i]).toBeGreaterThanOrEqual(at[i - 1] + LEVEL_STEP_S);
            expect(isOpen(plan, up, i, at[i] - 1)).toBe(false);
            expect(isOpen(plan, up, i, at[i])).toBe(true);
        }
        expect(plan.levelAt.car[1]).toBeLessThan(plan.unlock.service); // the cars come before what needs them
    }
});

test("the shop order makes sense in every run: the VIP key with the first VIPs, group control and the concierge after it, the dispatcher last, the drives early", () => {
    for (let seed = 1; seed <= 200; seed++) {
        const u = makeRunPlan(seed).unlock;
        expect(u.vipkey).toBeLessThan(500);
        expect(u.parking).toBeGreaterThanOrEqual(GROWTH_AT[1]);
        expect(u.concierge).toBeGreaterThanOrEqual(GROWTH_AT[2]);
        const heavy = ["express", "speed", "service"].map(id => u[id]);
        expect(Math.max(...heavy)).toBeLessThan(u.dispatcher);
        expect(u.speed).toBeLessThan(u.express);
        expect(u.dispatcher).toBeLessThan(1800); // the one-level item of the last slot
        expect(u.speed + 3 * LEVEL_STEP_S).toBeLessThan(1800); // the last level of the drives opens before the end of the run
        expect(u.express + 2 * LEVEL_STEP_S).toBeLessThan(1800);
    }
});
