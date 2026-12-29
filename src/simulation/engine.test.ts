import {
    createSim,
    step,
    spawn,
    resize,
    moodOf,
    poke,
    Sim,
    CAR_CAPACITY,
    MAX_SPEED,
    restorePower,
    breakDown,
    callEngineer
} from "./engine";
import { runEvent } from "../game/runevents";

const TICK = 33;

// small deterministic random generator so failures can be reproduced
const rng = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
};

const run = (sim: Sim, ms: number, each?: (sim: Sim) => void) => {
    for (let t = 0; t < ms; t += TICK) {
        step(sim, TICK);
        if (each) {
            each(sim);
        }
    }
};

const fail = (msg: string, sim: Sim) => {
    throw new Error(`${msg} at t=${Math.round(sim.time / 1000)}s`);
};

// plain checks (not expect) because they run on every tick
const checkInvariants = (sim: Sim) => {
    sim.cars.forEach(car => {
        const aboard = sim.passengers.filter(
            p =>
                p.carId === car.id &&
                (p.state === "riding" || p.state === "boarding")
        );
        if (aboard.length > CAR_CAPACITY) {
            fail("car over capacity", sim);
        }
        const places = aboard.map(p => p.place);
        if (new Set(places).size !== places.length) {
            fail("two passengers on one place", sim);
        }
        if (car.pos < 0 || car.pos > sim.floors - 1) {
            fail("car left the shaft", sim);
        }
        if (car.vel > MAX_SPEED + 1e-9) {
            fail("car too fast", sim);
        }
        if (car.phase === "opening" || car.phase === "open") {
            if (car.vel !== 0 || Math.abs(car.pos - Math.round(car.pos)) > 1e-3) {
                fail("doors open between floors", sim);
            }
        }
        if (car.phase === "moving" && car.dir === null) {
            fail("moving car without direction", sim);
        }
    });
};

test("a lone passenger is picked up and delivered", () => {
    const sim = createSim(11, 2);
    spawn(sim, 4, 9, 1);
    const seen = new Set<string>();
    run(sim, 60000, s => {
        s.passengers.forEach(p => seen.add(p.state));
        checkInvariants(s);
    });
    expect(Array.from(seen).sort()).toEqual(
        ["boarding", "exiting", "riding", "waiting"].sort()
    );
    expect(sim.passengers).toHaveLength(0);
});

test("passengers going down and a full car are all delivered", () => {
    const sim = createSim(11, 2);
    spawn(sim, 8, 0, 5); // does not fit into one car
    spawn(sim, 8, 2, 3);
    run(sim, 120000, checkInvariants);
    expect(sim.passengers).toHaveLength(0);
});

test("a spawn on a floor with open doors is picked up without leaving", () => {
    const sim = createSim(11, 1);
    spawn(sim, 0, 5, 1);
    run(sim, 3800); // walked in, car answered, doors open at floor 0
    expect(sim.cars[0].phase).toBe("open");
    spawn(sim, 0, 7, 1);
    run(sim, 60000);
    expect(sim.passengers).toHaveLength(0);
});

test("rush hour: nobody waits forever, nothing breaks", () => {
    const rnd = rng(7);
    const sim = createSim(11, 2);
    let nextSpawn = 0;
    let delivered = 0;
    let longest = 0;
    const SOAK_MS = 6 * 60 * 1000;

    run(sim, SOAK_MS, s => {
        if (s.time >= nextSpawn) {
            const from = Math.floor(rnd() * 11);
            let to = Math.floor(rnd() * 11);
            if (to === from) {
                to = (to + 1) % 11;
            }
            spawn(s, from, to, 1 + Math.floor(rnd() * 3));
            nextSpawn = s.time + 4000 + rnd() * 6000;
        }
        s.passengers.forEach(p => {
            longest = Math.max(longest, p.waitedMs);
        });
        checkInvariants(s);
    });

    // stop spawning and let the building empty
    run(sim, 5 * 60 * 1000);
    delivered = sim.nextId - 1;
    expect(sim.passengers).toHaveLength(0);
    expect(delivered).toBeGreaterThan(80);
    console.log("longest wait s", Math.round(longest / 1000), "delivered", delivered);
    expect(longest).toBeLessThan(2 * 60 * 1000);
    expect(Object.keys(sim.assign)).toHaveLength(0);
});

test("building can grow, shrink and change its number of cars while running", () => {
    const rnd = rng(11);
    const sim = createSim(11, 2);
    let nextSpawn = 0;
    let nextResize = 20000;
    let delivered = 0;

    run(sim, 20 * 60 * 1000, s => {
        if (s.time >= nextSpawn) {
            const from = Math.floor(rnd() * s.floors);
            const to = (from + 1 + Math.floor(rnd() * (s.floors - 1))) % s.floors;
            spawn(s, from, to, 1 + Math.floor(rnd() * 3));
            nextSpawn = s.time + 2500 + rnd() * 5000;
        }
        if (s.time >= nextResize) {
            resize(s, 4 + Math.floor(rnd() * 13), 1 + Math.floor(rnd() * 5));
            nextResize = s.time + 10000 + rnd() * 30000;
        }
        s.cars.forEach(car => {
            if (car.pos < 0) {
                fail("car below ground", s);
            }
            const aboard = s.passengers.filter(
                p =>
                    p.carId === car.id &&
                    (p.state === "riding" || p.state === "boarding")
            );
            if (aboard.length > CAR_CAPACITY) {
                fail("car over capacity", s);
            }
            if (aboard.some(p => p.to >= s.floors)) {
                fail("passenger bound for a floor that does not exist", s);
            }
        });
    });

    resize(sim, 8, 3);
    run(sim, 5 * 60 * 1000);
    delivered = sim.nextId - 1;
    expect(delivered).toBeGreaterThan(100);
    expect(sim.passengers).toHaveLength(0);
    expect(sim.cars).toHaveLength(3);
    sim.cars.forEach(car => expect(car.pos).toBeLessThanOrEqual(7));
});

test("people lose patience and take the stairs when no car comes", () => {
    const sim = createSim(11, 0); // nobody to answer the call
    spawn(sim, 3, 8, 1);
    spawn(sim, 6, 1, 2); // two friends
    const moods = new Set<string>();
    run(sim, 125000, s => s.passengers.forEach(p => moods.add(moodOf(s, p))));
    expect(sim.passengers).toHaveLength(0);
    expect(sim.gaveUp).toBe(3);
    expect(Array.from(moods)).toEqual(
        expect.arrayContaining(["calm", "bored", "chatting", "impatient", "annoyed", "angry", "quitting"])
    );
});

test("a person is happy when the car arrives and disappointed when it is full", () => {
    const sim = createSim(11, 1);
    spawn(sim, 0, 5, 4); // fills the car
    spawn(sim, 0, 5, 1); // the fifth cannot fit
    const late = sim.passengers[4];
    let seen = false;
    run(sim, 8000, s => {
        if (late.state === "waiting" && late.arriveMs <= 0 && s.cars[0].phase === "open" && moodOf(s, late) === "disappointed") {
            seen = true;
        }
    });
    expect(seen).toBe(true);
    const boarding = sim.passengers.find(p => p.state === "boarding" || p.state === "riding");
    expect(boarding).toBeDefined();
});

test("a missed car is remembered: disappointment, then frustration, then fury", () => {
    const sim = createSim(11, 1);
    spawn(sim, 0, 5, 4); // fills the only car
    spawn(sim, 0, 5, 1); // cannot fit
    const late = sim.passengers[4];
    const reactions: string[] = [];
    let lastSnubs = 0;
    run(sim, 150000, s => {
        if (late.snubs > lastSnubs) {
            lastSnubs = late.snubs;
            reactions.push(moodOf(s, late));
        }
    });
    expect(late.snubs).toBeGreaterThanOrEqual(1);
    expect(reactions[0]).toBe("disappointed");
    // later it gets on (or gave up), but nothing is left behind
    expect(sim.passengers).toHaveLength(0);
});

test("teasing: first reactions are friendly, then they get grumpier, then it is forgotten", () => {
    const sim = createSim(11, 0);
    spawn(sim, 4, 9, 1);
    const id = sim.passengers[0].id;
    const friendly = ["cheered", "flattered", "playful"];

    const first = poke(sim, id, "click")!;
    expect(friendly).toContain(first); // not anger

    const angry = ["scolding", "eyeroll", "irritated", "cursing", "angry", "furious"];
    let last = first;
    for (let i = 0; i < 8; i++) {
        last = poke(sim, id, "click")!;
    }
    expect(angry).toContain(last);
    expect(sim.passengers[0].tease).toBeGreaterThan(5);

    // being picked up shows, and dropping leaves them dizzy or cross
    poke(sim, id, "lift");
    expect(moodOf(sim, sim.passengers[0])).toBe("lifted");
    poke(sim, id, "drop");
    expect(moodOf(sim, sim.passengers[0])).not.toBe("lifted");

    // the memory fades: after a while they are calm again
    run(sim, 50000);
    expect(sim.passengers[0].tease).toBeLessThan(1);
    // ... but the kind words are used up, so now they just tell you off
    const again = poke(sim, id, "click")!;
    expect(["scolding", "eyeroll"]).toContain(again);
});

test("somebody who is held is not taken by the car, and gets put down by themselves", () => {
    const sim = createSim(11, 1);
    spawn(sim, 0, 5, 1);
    poke(sim, sim.passengers[0].id, "lift");
    run(sim, 5000);
    expect(sim.passengers[0].state).toBe("waiting"); // car is open but ignores them
    run(sim, 6000); // forgotten hand: released after a few seconds
    expect(sim.passengers[0].held).toBe(false);
    run(sim, 60000);
    expect(sim.passengers).toHaveLength(0);
});

test("a person who is teased too much storms off", () => {
    const sim = createSim(11, 0);
    spawn(sim, 2, 6, 1);
    const id = sim.passengers[0].id;
    for (let i = 0; i < 12; i++) {
        poke(sim, id, "click");
    }
    run(sim, 2500);
    expect(sim.passengers[0].state).toBe("leaving");
});

// the browser does not tick evenly: frames take 8 - 100 ms
const runJittery = (sim: Sim, ms: number, rnd: () => number, each?: (s: Sim) => void) => {
    for (let t = 0; t < ms; ) {
        const dt = rnd() < 0.05 ? 100 : 8 + rnd() * 40;
        step(sim, dt);
        t += dt;
        if (each) {
            each(sim);
        }
    }
};

test.each([1, 2, 3])("uneven frame times never make cars skip their stops (%i cars)", n => {
    const rnd = rng(100 + n);
    const sim = createSim(11, n);
    let nextSpawn = 0;
    let longestRide = 0;
    runJittery(sim, 10 * 60 * 1000, rnd, s => {
        if (s.time >= nextSpawn) {
            const from = Math.floor(rnd() * 11);
            const to = (from + 1 + Math.floor(rnd() * 10)) % 11;
            spawn(s, from, to, 1 + Math.floor(rnd() * 2));
            nextSpawn = s.time + 3500 + rnd() * 6000;
        }
        s.passengers.forEach(p => {
            longestRide = Math.max(longestRide, p.rideMs);
        });
        checkInvariants(s);
    });
    runJittery(sim, 5 * 60 * 1000, rnd);
    expect(sim.passengers).toHaveLength(0);
    // somebody who is riding gets out within a couple of trips
    expect(longestRide).toBeLessThan(90 * 1000);
});

test.each([
    [1, 16, 1],
    [1, 16, 2],
    [2, 16, 3],
    [1, 11, 4]
])("a car never drives past the floor one of its riders wants (%i cars, %i floors, seed %i)", (cars, floors, seed) => {
    const rnd = rng(seed * 31);
    const sim = createSim(floors, cars);
    let misses = 0;
    for (let t = 0; t < 6 * 60 * 1000; ) {
        const dt = rnd() < 0.05 ? 100 : 8 + rnd() * 40;
        if (rnd() < dt / 1500) {
            const from = Math.floor(rnd() * floors);
            const to = (from + 1 + Math.floor(rnd() * (floors - 1))) % floors;
            spawn(sim, from, to, rnd() < 0.6 ? 1 : 2 + Math.floor(rnd() * 2));
        }
        const before = sim.cars.map(c => c.pos);
        step(sim, dt);
        t += dt;
        sim.cars.forEach((c, i) => {
            if (c.phase !== "moving") {
                return;
            }
            const lo = Math.min(before[i], c.pos);
            const hi = Math.max(before[i], c.pos);
            sim.passengers.forEach(p => {
                if (p.state === "riding" && p.carId === c.id && p.to > lo + 1e-6 && p.to < hi - 1e-6) {
                    misses++;
                }
            });
        });
    }
    expect(misses).toBe(0);
});

test("nobody can call a car while still walking in; the call comes when they stop", () => {
    const sim = createSim(11, 1);
    spawn(sim, 5, 8, 1);
    run(sim, 1500);
    expect(Object.keys(sim.assign)).toHaveLength(0); // still walking
    expect(sim.cars[0].phase).toBe("idle");
    run(sim, 600);
    expect(Object.keys(sim.assign)).toHaveLength(1); // arrived, pressed the button
    run(sim, 60000);
    expect(sim.passengers).toHaveLength(0);
});

test("giving up has its own reaction, different from waiting and from being teased", () => {
    const sim = createSim(11, 0);
    spawn(sim, 2, 6, 1);
    run(sim, 120000, s => {
        const p = s.passengers[0];
        if (p && p.state === "leaving") {
            expect(["quitting", "stormoff"]).toContain(moodOf(s, p));
        }
    });
    expect(sim.gaveUp).toBe(1);
});

test("reducing cars removes the least busy one at once, with its riders", () => {
    const sim = createSim(10, 3);
    spawn(sim, 0, 9, 3);
    run(sim, 6000);
    const busy = sim.cars
        .map(c => ({ id: c.id, n: sim.passengers.filter(p => p.carId === c.id && p.state === "riding").length }))
        .sort((a, b) => b.n - a.n)[0];
    resize(sim, 10, 2);
    expect(sim.cars).toHaveLength(2);
    sim.cars.forEach((c, i) => expect(c.id).toBe(i));
    sim.passengers.forEach(p => {
        if (p.carId !== null) expect(p.carId).toBeLessThan(2);
    });
    resize(sim, 10, 1);
    expect(sim.cars).toHaveLength(1);
    if (busy.n > 0) expect(sim.passengers.filter(p => p.state === "riding").length).toBeLessThanOrEqual(busy.n);
    run(sim, 60000);
    expect(sim.passengers).toHaveLength(0);
});

test("longer trips make people more patient, and they climb the stairs", () => {
    const sim = createSim(12, 0);
    spawn(sim, 0, 1, 1);
    spawn(sim, 0, 10, 1);
    const [near, far] = sim.passengers;
    expect(far.patienceMs).toBeGreaterThan(near.patienceMs + 50000);
    let climbed = false;
    run(sim, 400000, s => {
        if (s.passengers.some(p => p.state === "stairs")) climbed = true;
    });
    expect(climbed).toBe(true);
    expect(sim.passengers).toHaveLength(0);
});

test("the music lover keeps a good mood while his patience runs out, and still screams in a power cut", () => {
    const negative = ["impatient", "annoyed", "angry", "frustrated", "furious", "disappointed", "irritated", "worried", "quitting", "stormoff"];
    const wait = (role: string) => {
        const sim = createSim(4, 1);
        sim.cars[0].oos = true; // no elevator comes
        sim.cars[0].asleep = true;
        spawn(sim, 1, 3, 1);
        const p = sim.passengers[0];
        p.role = role;
        p.patienceMs = 60000;
        let bad = 0;
        let seen = 0;
        for (let t = 0; t < 70000; t += TICK) {
            step(sim, TICK);
            if (sim.passengers[0] === p && p.state === "waiting" && p.arriveMs <= 0) {
                seen++;
                bad += negative.indexOf(moodOf(sim, p)) >= 0 ? 1 : 0;
            }
        }
        return { bad, seen };
    };
    const plain = wait("");
    const music = wait("music");
    expect(plain.bad / plain.seen).toBeGreaterThan(0.3); // an ordinary guest gets angry
    expect(music.bad / music.seen).toBeLessThan(0.12); // the music lover only now and then

    // a real reason still shows
    const sim = createSim(4, 1);
    spawn(sim, 0, 3, 1);
    const p = sim.passengers[0];
    p.role = "music";
    p.state = "riding";
    p.carId = 0;
    sim.powerMs = 10000;
    expect(["panic", "crying"]).toContain(moodOf(sim, p));
});

test("a power cut lasts until the player resets the fuse box: the cars stand still, then go on", () => {
    const sim = createSim(5, 1);
    spawn(sim, 0, 4, 1);
    for (let t = 0; t < 30000 && !(sim.cars[0].phase === "moving" && sim.passengers.some(p => p.state === "riding")); t += 50) {
        step(sim, 50);
    }
    expect(runEvent(sim, "power", () => 0.5)).not.toBeNull();
    expect(sim.powerHeld).toBe(true);
    const pos = sim.cars[0].pos;
    // a whole minute: it does not end by itself
    for (let t = 0; t < 60000; t += 50) {
        step(sim, 50);
    }
    expect(sim.powerMs).toBeGreaterThan(0);
    expect(sim.cars[0].pos).toBe(pos);
    // the click on the fuse box
    expect(restorePower(sim)).toBe(true);
    expect(sim.powerMs).toBe(0);
    expect(sim.powerHeld).toBe(false);
    expect(restorePower(sim)).toBe(false); // a second click does nothing
    for (let t = 0; t < 3000; t += 50) {
        step(sim, 50);
    }
    expect(sim.cars[0].pos).not.toBe(pos);
});

test("a car called late does not mend itself under the engineer's nose", () => {
    const sim = createSim(8, 2);
    const id = breakDown(sim, true)!;
    run(sim, 145000);
    expect(callEngineer(sim, id)).toBe(true);
    let worked = false;
    run(sim, 60000, s => {
        if (s.passengers.some(p => p.kind === "tech" && p.state === "repairing")) {
            worked = true;
            expect(s.cars[id].oos).toBe(true); // he only ever works at a broken car
        }
    });
    expect(worked).toBe(true);
    expect(sim.cars[id].oos).toBe(false);
});

test("only somebody heading to the ground floor goes over the railing: a fed-up guest never changes where they go", () => {
    const giveUp = (to: number) => {
        const sim = createSim(5, 1);
        spawn(sim, 1, to, 1);
        const p = sim.passengers[0];
        p.hopper = true;
        p.arriveMs = 0;
        p.waitedMs = p.patienceMs + 1;
        step(sim, TICK);
        return p;
    };
    expect(giveUp(0).hop).toBe(true);
    const up = giveUp(4);
    expect(up.state).toBe("leaving");
    expect(up.hop).toBeFalsy();
    expect(up.to).toBe(4);
});
