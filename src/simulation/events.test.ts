import {
    createSim,
    step,
    spawn,
    spawnSpecial,
    breakDown,
    startAlarm,
    prioritize,
    callEngineer,
    holdDoors,
    CAR_CAPACITY,
    Sim
} from "./engine";
import { newArrival, flowAt } from "../game/game";
import { LEVELS } from "../game/levels";

const run = (sim: Sim, ms: number, each?: (s: Sim) => void) => {
    for (let t = 0; t < ms; t += 33) {
        step(sim, 33);
        if (each) {
            each(sim);
        }
    }
};

test("a wheelchair takes two places and does not fit next to three people", () => {
    const sim = createSim(5, 1);
    spawn(sim, 0, 4, 3); // three people fill three places
    spawn(sim, 0, 4, 1, false, "wheelchair");
    const chair = sim.passengers[3];
    expect(chair.size).toBe(2);
    let maxLoad = 0;
    run(sim, 6000, s => {
        const load = s.passengers
            .filter(p => p.state === "riding" || p.state === "boarding")
            .reduce((n, p) => n + p.size, 0);
        maxLoad = Math.max(maxLoad, load);
    });
    expect(maxLoad).toBeLessThanOrEqual(CAR_CAPACITY);
    // the three went; the wheelchair waits for the next car
    expect(chair.state).not.toBe("riding");
});

test("nobody on wheels takes the stairs: they stay and complain once", () => {
    const sim = createSim(5, 1);
    sim.collect = true;
    sim.cars = []; // no lift comes
    spawn(sim, 2, 0, 1, false, "wheelchair");
    run(sim, 200000);
    const chair = sim.passengers[0];
    expect(chair.state).toBe("waiting");
    expect(chair.complained).toBe(true);
    expect(sim.log.filter(e => e.kind === "complaint").length).toBe(1);
    expect(sim.log.filter(e => e.kind === "gaveup").length).toBe(0);
});

test("a fifth person tries to squeeze into a full car: the buzzer holds the doors", () => {
    let buzzed = 0;
    for (let seed = 0; seed < 6 && !buzzed; seed++) {
        const sim = createSim(5, 1);
        sim.nextId += seed; // different people, different luck
        spawn(sim, 0, 4, CAR_CAPACITY);
        spawn(sim, 0, 4, 1);
        run(sim, 8000, s => {
            if (s.cars[0].buzz > 0) {
                buzzed++;
            }
        });
    }
    expect(buzzed).toBeGreaterThan(0);
});

test("a kid presses all the buttons: the car stops at floors on the way", () => {
    const sim = createSim(6, 1);
    spawn(sim, 0, 5, 1, false, "kid");
    const stops = new Set<number>();
    run(sim, 40000, s => {
        if (s.cars[0].phase === "open") {
            stops.add(Math.round(s.cars[0].pos));
        }
    });
    // floor 0 (boarding), three floors on the way and the destination
    expect(stops.size).toBeGreaterThanOrEqual(4);
});

test("a car out of service takes no calls and comes back after maintenance", () => {
    const sim = createSim(5, 2);
    const id = breakDown(sim)!;
    expect(sim.cars[id].oos).toBe(true);
    // nobody comes until the manager calls the engineer
    run(sim, 20000);
    expect(sim.passengers.some(p => p.kind === "tech")).toBe(false);
    expect(callEngineer(sim, id)).toBe(true);
    expect(callEngineer(sim, id)).toBe(false);
    spawn(sim, 3, 0, 1);
    run(sim, 8000);
    // the other car served the person
    expect(sim.passengers.every(p => p.carId !== id)).toBe(true);
    run(sim, 30000);
    expect(sim.cars[id].oos).toBe(false);
    // one car alone is never taken out
    expect(breakDown(createSim(5, 1))).toBeNull();
});

test("a fire alarm sends the cars down; afterwards everybody goes on to their destination", () => {
    const sim = createSim(6, 2);
    sim.collect = true;
    spawn(sim, 4, 1, 1); // somebody who waits upstairs
    spawn(sim, 2, 5, 1);
    run(sim, 3500);
    startAlarm(sim, 15000);
    expect(spawn(sim, 1, 3, 1)).toBe(0); // nobody comes in during an alarm
    run(sim, 14000);
    expect(sim.cars.every(c => Math.round(c.pos) === 0 && !c.oos)).toBe(true);
    // nobody gave up, and nobody has been delivered yet
    expect(sim.gaveUp).toBe(0);
    expect(sim.log.filter(e => e.kind === "delivered").length).toBe(0);
    // the alarm is over: they come back to the lobby and want the lift again
    run(sim, 3000);
    expect(
        sim.passengers.filter(p => p.state === "waiting" || p.state === "boarding" || p.state === "riding").length
    ).toBeGreaterThan(0);
    run(sim, 60000);
    expect(sim.log.filter(e => e.kind === "delivered").length).toBe(2);
});

test("group control parks idle cars spread over the building", () => {
    const sim = createSim(9, 3);
    sim.perks.parking = true;
    spawn(sim, 7, 8, 1);
    run(sim, 40000);
    const floors = sim.cars.map(c => Math.round(c.pos)).sort();
    expect(floors[0]).toBe(0);
    expect(new Set(floors).size).toBeGreaterThanOrEqual(2);
});

test("the VIP key: a car with a VIP inside skips other hall calls", () => {
    const run2 = (key: boolean) => {
        const sim = createSim(8, 1);
        sim.perks.vipKey = key;
        spawn(sim, 0, 7, 1, true);
        let guard = 0;
        while (!sim.passengers.some(p => p.state === "riding") && guard++ < 3000) {
            step(sim, 33);
        }
        spawn(sim, 3, 7, 1); // somebody on the way up
        const stops = new Set<number>();
        run(sim, 12000, s => {
            if (s.cars[0].phase === "open") {
                stops.add(Math.round(s.cars[0].pos));
            }
        });
        return stops.has(3);
    };
    expect(run2(false)).toBe(true);
    expect(run2(true)).toBe(false);
});

test("the day has a rhythm: in the morning people come from the ground floor", () => {
    const level = LEVELS[3]; // a tall level with a day
    expect(flowAt(level, 1)).toBe("morning");
    expect(flowAt(level, level.durationS - 1)).toBe("evening");
    let fromLobby = 0;
    let toLobby = 0;
    let seed = 1;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    for (let i = 0; i < 400; i++) {
        if (newArrival(level, rnd, 1).from === 0) {
            fromLobby++;
        }
        if (newArrival(level, rnd, level.durationS - 1).to === 0) {
            toLobby++;
        }
    }
    expect(fromLobby).toBeGreaterThan(250);
    expect(toLobby).toBeGreaterThan(220);
});

test("special people can be spawned", () => {
    const sim = createSim(5, 1);
    expect(spawnSpecial(sim, "cart", () => 0.3)).toBe(true);
    expect(sim.passengers[0].size).toBe(3);
    holdDoors; // (just to keep the import honest)
});

test("a broken car never drives down in a fire alarm", () => {
    const sim = createSim(6, 2);
    spawn(sim, 0, 4, 1);
    run(sim, 6000);
    // park the second car high up, then break it
    sim.cars[1].pos = 4;
    sim.cars[1].phase = "idle";
    sim.cars[0].oos = false;
    sim.cars[1].oos = true;
    startAlarm(sim, 15000);
    run(sim, 15000);
    expect(Math.round(sim.cars[1].pos)).toBe(4);
    expect(Math.round(sim.cars[0].pos)).toBe(0);
});

test("when the alarm ends, somebody halfway down the stairs goes to the lift on the floor they are on", () => {
    const sim = createSim(12, 2);
    sim.collect = true;
    spawn(sim, 10, 9, 1);
    const p = sim.passengers[0];
    p.arriveMs = 0;
    sim.cars = sim.cars.slice(0, 2);
    startAlarm(sim, 14000); // long enough to start down the stairs, not to reach the ground
    run(sim, 13900);
    expect(p.state).toBe("stairs");
    run(sim, 300);
    // the alarm is over: they wait for a lift on whatever floor they reached
    expect(p.state).toBe("waiting");
    expect(p.from).toBeLessThan(10);
    expect(p.from).toBeGreaterThan(0);
    expect(p.to).toBe(9);
    run(sim, 90000);
    expect(sim.log.filter(e => e.kind === "delivered").length).toBe(1);
});

test("in a cabin everybody keeps as far from the others as they can", () => {
    const layout = (n: number) => {
        const sim = createSim(6, 1);
        spawn(sim, 0, 5, n);
        const riding = () =>
            sim.passengers.filter(p => p.state === "riding");
        let guard = 0;
        while (riding().length < n && guard++ < 6000) {
            step(sim, 33);
        }
        step(sim, 33);
        return riding()
            .map(p => p.place as number)
            .sort((a, b) => a - b);
    };
    expect(layout(1)).toEqual([1.5]); // alone: in the middle
    expect(layout(2)).toEqual([0, 3]); // two: at opposite walls
    expect(layout(3)).toEqual([0, 1.5, 3]); // the third makes room
    expect(layout(4)).toEqual([0, 1, 2, 3]);
});

test("after an alarm the cars wait in the lobby for the crowd instead of running to one person upstairs", () => {
    const sim = createSim(8, 2);
    sim.collect = true;
    startAlarm(sim, 1000);
    run(sim, 1100);
    // the alarm is over: a lone person upstairs calls, the lobby crowd is still walking in
    spawn(sim, 6, 0, 1);
    run(sim, 3000);
    expect(sim.cars.every(c => Math.round(c.pos) === 0)).toBe(true);
});

test("the engineer stands on the floor of the broken car and walks down in an alarm, then comes back", () => {
    const sim = createSim(8, 2);
    sim.perks.maintenance = 0;
    sim.cars.forEach(c => (c.pos = 4));
    breakDown(sim);
    callEngineer(sim, sim.cars.findIndex(c => c.oos));
    const broken = sim.cars.find(c => c.oos)!;
    let repairedAt = -1;
    let alarmed = false;
    let sawRepairInAlarm = false;
    run(sim, 120000, s => {
        const t = s.passengers.find(p => p.kind === "tech");
        if (t && t.state === "repairing") {
            expect(t.from).toBe(4);
            if (!alarmed) {
                alarmed = true;
                startAlarm(s, 12000);
            } else if (s.alarmMs > 0) {
                sawRepairInAlarm = true;
            }
        }
        if (alarmed && repairedAt < 0 && !broken.oos) {
            repairedAt = s.time;
        }
    });
    expect(alarmed).toBe(true);
    expect(sawRepairInAlarm).toBe(false);
    expect(repairedAt).toBeGreaterThan(0);
    expect(sim.passengers.some(p => p.kind === "tech")).toBe(false);
});

test("a priority call sends the nearest empty car straight to the floor, then needs a pause", () => {
    const sim = createSim(10, 2);
    sim.cars[0].pos = 0;
    sim.cars[1].pos = 7;
    spawn(sim, 2, 1, 1); // somebody else wants a car on floor 2
    expect(prioritize(sim, 8)).toBe(true);
    expect(sim.priority!.car).toBe(1);
    expect(prioritize(sim, 3)).toBe(false); // too soon
    let opened = -1;
    run(sim, 20000, s => {
        if (opened < 0 && s.cars[1].phase === "open") {
            opened = Math.round(s.cars[1].pos);
        }
    });
    expect(opened).toBe(8);
    expect(sim.priority).toBeNull();
});

test("a kid presses four random buttons: he gets off at his floor, the car visits the rest", () => {
    const sim = createSim(10, 1);
    spawn(sim, 0, 6, 1, false, "kid");
    const kid = sim.passengers[0];
    let pressed: number[] = [];
    const stops = new Set<number>();
    let kidGotOffAt = -1;
    run(sim, 120000, s => {
        if (kid.state === "riding" && !pressed.length && s.cars[0].extra.length) {
            pressed = s.cars[0].extra.slice();
        }
        if (s.cars[0].phase === "open") {
            stops.add(Math.round(s.cars[0].pos));
            if (kid.state === "exiting" && kidGotOffAt < 0) {
                kidGotOffAt = Math.round(s.cars[0].pos);
            }
        }
    });
    expect(pressed.length).toBeGreaterThan(0);
    expect(kidGotOffAt).toBe(6);
    pressed.forEach(f => expect(stops.has(f)).toBe(true));
    expect(sim.cars[0].extra.length).toBe(0);
});
