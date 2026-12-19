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
    expressStops,
    toggleExpressStop,
    CAR_CAPACITY,
    Sim
} from "./engine";
import { newArrival, flowAt, hourAt, rushAt } from "../game/game";
import { LEVELS } from "../game/levels";
import { crowdLong } from "../game/director";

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
    sim.cars = []; // no elevator comes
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
    // the alarm is over: they come back to the lobby and want the elevator again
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

test("when the alarm ends, somebody halfway down the stairs goes to the elevator on the floor they are on", () => {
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
    // the alarm is over: they wait for an elevator on whatever floor they reached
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
    let cdWhenServed = 0;
    run(sim, 20000, s => {
        if (opened < 0 && s.cars[1].phase === "open") {
            opened = Math.round(s.cars[1].pos);
        }
        if (!cdWhenServed && !s.priority) {
            cdWhenServed = s.priorityCd;
        }
    });
    expect(opened).toBe(8);
    expect(sim.priority).toBeNull();
    // the pause starts only now that it has been carried out
    expect(cdWhenServed).toBeGreaterThan(0);
});

test("a priority call works even when every car is loaded: it is carried out as soon as possible", () => {
    const sim = createSim(10, 2);
    spawn(sim, 0, 5, 2);
    spawn(sim, 0, 6, 2);
    run(sim, 4000); // both cars go up with riders
    expect(sim.passengers.filter(p => p.state === "riding" || p.state === "boarding").length).toBeGreaterThan(0);
    spawn(sim, 8, 2, 1); // somebody up there would like to ride, too
    expect(prioritize(sim, 9)).toBe(true);
    expect(sim.priorityCd).toBe(0); // not recharging yet
    const car = sim.priority!.car;
    let took = false;
    let opened = -1;
    run(sim, 40000, s => {
        // nobody new gets in on the way
        const c = s.cars[car];
        if (opened < 0 && s.priority && s.passengers.some(p => p.carId === car && p.state === "boarding" && p.from !== 0)) {
            took = true;
        }
        if (opened < 0 && !s.priority && s.priorityCd > 0) {
            opened = Math.round(c.pos);
        }
    });
    expect(took).toBe(false);
    expect(opened).toBe(9);
});

test("a priority call is cancelled without using up the skill when the car breaks down", () => {
    const sim = createSim(10, 2);
    sim.cars[0].pos = 0;
    sim.cars[1].pos = 9;
    expect(prioritize(sim, 1)).toBe(true);
    const car = sim.priority!.car;
    sim.cars[car].oos = true;
    run(sim, 100);
    expect(sim.priority).toBeNull();
    expect(sim.priorityCd).toBe(0);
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

// ---- express car ----

const expressSim = (level = 1) => {
    const sim = createSim(10, 2);
    sim.perks.express = level;
    sim.expressSet = [5, 6, 7, 8, 9];
    step(sim, 33);
    return sim;
};

test("the last car becomes the express car and only stops in the lobby and the upper zone", () => {
    const sim = expressSim();
    expect(sim.expressId).toBe(1);
    const stops = new Set<number>();
    spawn(sim, 0, 7, 2);
    spawn(sim, 0, 8, 2);
    spawn(sim, 0, 3, 3);
    run(sim, 60000, s => {
        const c = s.cars[1];
        if (c.phase === "open") {
            stops.add(Math.round(c.pos));
        }
    });
    stops.forEach(f => expect(f === 0 || f >= 5).toBe(true));
    // everybody got where they wanted anyway
    expect(sim.passengers.filter(p => p.state === "waiting" || p.state === "riding").length).toBe(0);
});

test("nobody whose trip is outside the express zone rides the express car", () => {
    const sim = expressSim();
    spawn(sim, 0, 3, 2);
    spawn(sim, 2, 6, 1);
    const seen = new Set<number>();
    run(sim, 60000, s =>
        s.passengers.forEach(p => {
            if (p.carId === 1 && (p.state === "riding" || p.state === "boarding")) {
                seen.add(p.id);
            }
        })
    );
    expect(seen.size).toBe(0);
});

test("a guest of the upper zone is taken by the express car when it is the nearest", () => {
    const sim = expressSim();
    sim.cars[0].pos = 9;
    sim.cars[0].phase = "idle";
    spawn(sim, 0, 7, 1);
    let rode = false;
    run(sim, 30000, s =>
        s.passengers.forEach(p => {
            if (p.carId === 1 && p.state === "riding") {
                rode = true;
            }
        })
    );
    expect(rode).toBe(true);
});

test("level 2 makes the express car faster than the others", () => {
    const a = expressSim(1);
    const b = expressSim(2);
    let va = 0;
    let vb = 0;
    [a, b].forEach((sim, i) => {
        sim.cars[0].pos = 9;
        spawn(sim, 0, 9, 1);
        run(sim, 15000, s => {
            if (i === 0) {
                va = Math.max(va, s.cars[1].vel);
            } else {
                vb = Math.max(vb, s.cars[1].vel);
            }
        });
    });
    expect(vb).toBeGreaterThan(va + 0.5);
});

test("a send-car order to a skipped floor never uses the express car", () => {
    const sim = expressSim();
    sim.cars[0].pos = 9; // the express car is the nearer one to floor 1
    prioritize(sim, 1);
    expect(sim.priority && sim.priority.car).toBe(0);
});

// ---- the day: a residential house ----

test("a day lasts four minutes, starts at 5:00 and comes round again", () => {
    expect(hourAt(0)).toBe(5);
    expect(hourAt(240)).toBeCloseTo(hourAt(0) % 24, 5);
    expect(hourAt(1000)).toBeLessThan(24);
});

test("rush hours are 6-9 and 15-18", () => {
    expect(rushAt(5.9)).toBe(null);
    expect(rushAt(6)).toBe("morning");
    expect(rushAt(8.9)).toBe("morning");
    expect(rushAt(9)).toBe(null);
    expect(rushAt(14.9)).toBe(null);
    expect(rushAt(15)).toBe("evening");
    expect(rushAt(18)).toBe(null);
});

test("in the morning rush the residents go down, in the evening rush they come home", () => {
    const level = LEVELS[0];
    // the times at which the clock shows 7:30, 16:30 and 12:00
    // (two days into the run: the crowd of the first minutes is smaller on purpose)
    const at = (h: number) => (h - 5) * 10 + 480;
    expect(flowAt(at(7.5))).toBe("morning");
    expect(flowAt(at(16.5))).toBe("evening");
    expect(flowAt(at(12))).toBe("day");
    let seed = 1;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    let toLobby = 0;
    let fromLobby = 0;
    for (let i = 0; i < 400; i++) {
        if (newArrival(level, rnd, at(7.5)).to === 0) {
            toLobby++;
        }
        if (newArrival(level, rnd, at(16.5)).from === 0) {
            fromLobby++;
        }
    }
    expect(toLobby).toBeGreaterThan(220);
    expect(fromLobby).toBeGreaterThan(220);
    // and it is busier than in between
    expect(crowdLong(at(7.5))).toBeGreaterThan(crowdLong(at(12)) * 1.8);
});

test("the engineer goes down in the repaired car, alone and non-stop", () => {
    const sim = createSim(8, 2);
    sim.cars[0].pos = 5;
    breakDown(sim); // the least busy car: make sure it is car 0
    const broken = sim.cars.findIndex(c => c.oos);
    sim.cars[broken].pos = 5;
    run(sim, 3000);
    expect(callEngineer(sim, broken)).toBe(true);
    let rode = false;
    const stops: number[] = [];
    let repaired = false;
    run(sim, 120000, s => {
        const tech = s.passengers.find(p => p.kind === "tech");
        if (tech && tech.state === "riding") {
            rode = true;
        }
        if (!s.cars[broken].oos) {
            repaired = true;
        }
        const c = s.cars[broken];
        if (repaired && c.phase === "open" && tech && tech.state === "riding") {
            stops.push(Math.round(c.pos));
        }
    });
    expect(rode).toBe(true);
    // the doors never opened between the repair floor and the ground floor with him inside
    expect(stops.every(f => f === 5 || f === 0)).toBe(true);
    expect(sim.passengers.find(p => p.kind === "tech")).toBeUndefined();
});

test("the repaired car is the engineer's: nobody going up gets in, somebody going down may", () => {
    const sim = createSim(8, 2);
    breakDown(sim);
    const broken = sim.cars.findIndex(c => c.oos);
    sim.cars[broken].pos = 5;
    sim.cars[1 - broken].pos = 5; // another car is at hand, too
    run(sim, 3000);
    callEngineer(sim, broken);
    let spawned = false;
    let upRode = false;
    let downRode = false;
    let techRode = false;
    let upId = -1;
    let downId = -1;
    run(sim, 120000, s => {
        const tech = s.passengers.find(p => p.kind === "tech");
        if (!spawned && tech && tech.state === "waiting" && tech.from === 5) {
            spawned = true;
            spawn(s, 5, 7, 1);
            upId = s.passengers[s.passengers.length - 1].id;
            spawn(s, 5, 0, 1);
            downId = s.passengers[s.passengers.length - 1].id;
        }
        s.passengers.forEach(p => {
            const inCar = p.carId === broken && (p.state === "riding" || p.state === "boarding");
            if (inCar && p.id === upId && tech && tech.state !== "exiting") {
                upRode = true;
            }
            if (inCar && p.id === downId) {
                downRode = true;
            }
            if (inCar && p.kind === "tech") {
                techRode = true;
            }
        });
    });
    expect(spawned).toBe(true);
    expect(techRode).toBe(true);
    expect(upRode).toBe(false);
    expect(downRode).toBe(true);
});

test("nothing breaks right after a repair", () => {
    const sim = createSim(8, 2);
    breakDown(sim);
    const broken = sim.cars.findIndex(c => c.oos);
    sim.cars[broken].pos = 4;
    run(sim, 3000);
    callEngineer(sim, broken);
    let blocked = false;
    run(sim, 100000, s => {
        if (!s.cars[broken].oos && s.calmMs > 0 && breakDown(s) === null) {
            blocked = true;
        }
    });
    expect(blocked).toBe(true);
    // a minute later it may break again
    sim.calmMs = 0;
    sim.passengers = [];
    run(sim, 3000);
    expect(breakDown(sim)).not.toBeNull();
});

test("the player picks the express stops floor by floor", () => {
    const sim = createSim(10, 2);
    sim.perks.express = 1;
    step(sim, 33);
    // the default: the upper half
    expect(expressStops(sim, 0)).toBe(true);
    expect(expressStops(sim, 2)).toBe(false);
    expect(expressStops(sim, 7)).toBe(true);
    toggleExpressStop(sim, 7); // off
    toggleExpressStop(sim, 3); // on
    toggleExpressStop(sim, 0); // the lobby cannot be switched off
    expect(expressStops(sim, 7)).toBe(false);
    expect(expressStops(sim, 3)).toBe(true);
    expect(expressStops(sim, 0)).toBe(true);
    // somebody going to a floor that is not a stop never rides it
    spawn(sim, 0, 7, 1);
    let rode = false;
    run(sim, 60000, s =>
        s.passengers.forEach(p => {
            if (p.carId === 1 && p.state === "riding") {
                rode = true;
            }
        })
    );
    expect(rode).toBe(false);
});

test("group control: in the evening rush the idle cars wait in the lobby, in the morning rush higher up", () => {
    const where = (hour: number) => {
        const sim = createSim(12, 3);
        sim.perks.parking = true;
        sim.clockH = hour;
        sim.cars.forEach(c => (c.pos = 6));
        run(sim, 30000);
        return sim.cars.map(c => Math.round(c.pos));
    };
    expect(where(16)).toEqual([0, 0, 0]);
    const morning = where(7);
    expect(morning[0]).toBe(0);
    expect(morning[1]).toBeGreaterThanOrEqual(5);
    expect(morning[2]).toBeGreaterThan(morning[1]);
});

test("group control does not send the cars away from the lobby while the alarm crowd comes back", () => {
    const sim = createSim(10, 3);
    sim.perks.parking = true;
    run(sim, 2000);
    run(sim, 8000); // the cars have gone up to their parking floors
    startAlarm(sim, 12000);
    run(sim, 12000 + 500); // the alarm is over, the crowd is coming back
    expect(sim.regroupMs).toBeGreaterThan(0);
    expect(sim.cars.map(c => Math.round(c.pos))).toEqual([0, 0, 0]);
    run(sim, 3000);
    expect(sim.cars.map(c => Math.round(c.pos))).toEqual([0, 0, 0]);
});

test("a cart that does not fit next to two riders does not make the car open and close its doors for ever", () => {
    const sim = createSim(10, 1);
    spawn(sim, 0, 9, 2); // two riders to the top
    run(sim, 3000);
    spawn(sim, 4, 8, 1, false, "cart"); // takes three places
    let opens4 = 0;
    let was = "";
    run(sim, 90000, s => {
        const c = s.cars[0];
        if (Math.round(c.pos) === 4 && c.phase === "opening" && was !== "opening") {
            opens4++;
        }
        was = c.phase;
    });
    expect(opens4).toBeLessThan(4);
    // everybody got where they wanted, the cart too
    expect(sim.passengers.filter(p => p.state === "waiting" || p.state === "riding" || p.state === "boarding").length).toBe(0);
});

test("high-speed drives: the same trip takes less time", () => {
    const trip = (level: number) => {
        const sim = createSim(12, 1);
        sim.perks.speed = level;
        spawn(sim, 0, 11, 1);
        let ms = 0;
        while (ms < 120000 && sim.passengers.length > 0) {
            step(sim, 50);
            ms += 50;
        }
        return ms;
    };
    const slow = trip(0);
    const fast = trip(4);
    expect(slow - fast).toBeGreaterThan(2000);
});

test("after an alarm the cars wait in the lobby until the whole crowd has walked back in, and take it first", () => {
    const sim = createSim(10, 2);
    spawn(sim, 3, 0, 2);
    spawn(sim, 4, 0, 2);
    spawn(sim, 1, 6, 1);
    run(sim, 1500);
    startAlarm(sim, 6000);
    run(sim, 6000);
    let leftEmpty = false;
    let tookLobby = 0;
    run(sim, 40000, s => {
        const returning = s.passengers.filter(p => p.state === "waiting" && p.from === 0 && p.arriveMs > 0).length;
        if (returning > 0 && s.cars.some(c => c.pos > 0.6)) {
            leftEmpty = true;
        }
        tookLobby = Math.max(tookLobby, s.passengers.filter(p => p.from === 0 && (p.state === "riding" || p.state === "boarding")).length);
    });
    expect(leftEmpty).toBe(false);
    expect(tookLobby).toBeGreaterThan(0);
});

test("with a free car the engineer rides up in it (no stairs) and repairs at the doors of the broken one", () => {
    const sim = createSim(8, 2);
    breakDown(sim);
    const broken = sim.cars.findIndex(c => c.oos);
    sim.cars[broken].pos = 5;
    run(sim, 3000);
    callEngineer(sim, broken);
    const seen = new Set<string>();
    let fixed = false;
    run(sim, 120000, s => {
        const tech = s.passengers.find(p => p.kind === "tech");
        if (tech && !fixed) {
            seen.add(tech.state);
            if (tech.state === "repairing") {
                expect(tech.fixCar).toBe(broken);
            }
        }
        if (!s.cars[broken].oos) {
            fixed = true;
        }
    });
    expect(fixed).toBe(true);
    expect(seen.has("riding")).toBe(true);
    expect(seen.has("stairs")).toBe(false);
    expect(seen.has("repairing")).toBe(true);
});

test("the smelly guest leaves the smell in the car: whoever gets in next makes a face", () => {
    const sim = createSim(4, 1);
    spawn(sim, 0, 3, 1);
    const gas = sim.passengers[sim.passengers.length - 1];
    gas.role = "gas";
    let next = gas;
    let smelled = false;
    let face = false;
    run(sim, 90000, s => {
        if (s.cars[0].stinkMs > 0 && !smelled) {
            smelled = true;
            // somebody on the top floor wants to go down just after he has left the car
            spawn(s, 3, 0, 1);
            next = s.passengers[s.passengers.length - 1];
            next.arriveMs = 0;
        }
        if (smelled && next !== gas && next.pokeMood === "stink" && next.pokeMs > 0) {
            face = true;
        }
    });
    expect(smelled).toBe(true);
    expect(face).toBe(true);
    expect(sim.cars[0].stinkMs).toBe(0); // it goes away
});
