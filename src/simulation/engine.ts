/**
 * Elevator simulation engine.
 *
 * Pure, framework-free and deterministic: the whole building (cars, doors,
 * passengers, hall calls) lives in one state object that is advanced by
 * `step(state, dtMs)`. React only renders a snapshot of that state.
 *
 * Life of a passenger:
 *   waiting  -> presses a hall button (call), a car gets assigned
 *   boarding -> walks into the car while its doors are open
 *   riding   -> rides to the destination floor
 *   exiting  -> leaves the car on the destination floor (walks away)
 *   (removed)
 *
 * Life of a car:
 *   idle -> moving -> opening -> open (passengers leave, then enter)
 *        -> closing -> idle / moving ...
 */

export const CAR_CAPACITY = 4;
export const MAX_WAITING_PER_FLOOR = 8;

export const MAX_SPEED = 2.2; // floors / s
export const ACCELERATION = 2.0; // floors / s^2
export const DOOR_OPEN_MS = 1200;
export const DOOR_CLOSE_MS = 1200;
export const ACTION_GAP_MS = 380; // pause between two people leaving / entering
export const MIN_DWELL_MS = 1000; // doors stay open this long after the last action
export const BOARD_MS = 600; // time a passenger needs to walk into the car
export const EXIT_MS = 5000; // walk from the car to the edge of the building
export const TEASE_FADE_MS = 6000; // one point of annoyance fades in 6 s
export const MAX_HELD_MS = 8000;
export const STORM_OFF_TEASE = 9; // so annoyed that they leave
export const ARRIVE_MS = 1800; // walking in from outside: cannot call a car yet
export const LEAVE_MS = 1800; // walk to the stairs after losing patience...
export const LEAVE_FAR_MS = 4200; // ...from the far side of the building
export const STAIRS_UP_SPEED = 0.28; // floors / s on foot
export const STAIRS_DOWN_SPEED = 0.38;
export const PATIENCE_BASE_MS = 22000;
export const PATIENCE_PER_FLOOR_MS = 8500; // the further away, the longer they wait

export const HOLD_MS = 6000; // how long a held door stays open
export const HOLD_COOLDOWN_MS = 9000;

export const MAX_CHEERS = 2; // kind words one person accepts
export const CHEER_BONUS_MS = 7000; // at least this much waiting is forgiven
export const CHEER_BONUS_SHARE = 0.3; // ...or this share of their patience
export const CHEER_TEASE_LIMIT = 1.2; // somebody this annoyed is not cheered up

const EPS = 1e-4;

/** how long somebody has waited as far as their patience is concerned */
const effectiveWait = (p: Passenger) => Math.max(0, p.waitedMs - p.soothedMs);

export type Direction = "up" | "down";
export type Side = "left" | "right";
export type CarPhase = "idle" | "moving" | "opening" | "open" | "closing";
export type PassengerState =
    | "waiting"
    | "boarding"
    | "riding"
    | "exiting"
    | "leaving" // lost patience, on the way to the stairs
    | "stairs"; // climbing / descending on foot

export interface Passenger {
    id: number;
    from: number;
    to: number;
    state: PassengerState;
    carId: number | null;
    place: number | null;
    timer: number;
    waitedMs: number;
    soothedMs: number; // waiting time forgiven by kind words
    arriveMs: number; // still walking in to the queue, so not waiting yet
    patienceMs: number; // how long this person is willing to wait for a car
    rideMs: number; // time spent inside a car
    group: number; // people created together know each other
    snubs: number; // times a car opened but left without taking this person
    reactMs: number; // how long the reaction to the last snub is still visible
    side: Side; // which side of the shafts this person waits on
    exitSide: Side; // and which way they walk off after leaving the car
    viaStairs: boolean; // took the stairs instead of the lift
    vip: boolean; // an important guest: big reward, short patience
    cheers: number; // times the user has cheered this person up
    stairPos: number; // position on the stairs, in floors (fractional)
    stairFloors: number; // floors covered on foot so far
    // --- teasing by the user ---
    held: boolean; // picked up by the user right now
    heldMs: number;
    tease: number; // accumulated annoyance, fades away with time
    pokes: number; // how many times this person was bothered
    pokeMood: Mood | null; // reaction to the latest poke
    pokeMs: number; // how long that reaction stays visible
}

export interface Car {
    id: number;
    pos: number; // in floors, 0 = ground floor, fractional while moving
    vel: number; // floors / s, always >= 0
    dir: Direction | null;
    phase: CarPhase;
    timer: number;
    actionCd: number;
    dwell: number;
    hold: number; // the user holds the doors open: ms left
    holdCd: number; // ms until the doors can be held again
}

/** what happened, for the game to score (only recorded when sim.collect) */
export type SimEvent =
    | { kind: "delivered"; time: number; id: number; waitedMs: number; rideMs: number; vip: boolean }
    | { kind: "gaveup"; time: number; id: number; vip: boolean; angry: boolean };

/** upgrades bought in the game */
export interface Perks {
    boardScale: number; // < 1: people get in and out faster
    patience: number; // > 1: people wait longer
    calm: number; // < 1: missed cars and teasing weigh less
    holdMs: number;
    holdCooldownMs: number;
    sensor: boolean; // doors wait for people who are still walking in
}

export const DEFAULT_PERKS: Perks = {
    boardScale: 1,
    patience: 1,
    calm: 1,
    holdMs: HOLD_MS,
    holdCooldownMs: HOLD_COOLDOWN_MS,
    sensor: false
};

export interface Sim {
    floors: number;
    time: number;
    nextId: number;
    cars: Car[];
    passengers: Passenger[];
    // hall calls: "floor:direction" -> id of the car that will serve it
    assign: { [key: string]: number };
    gaveUp: number; // how many people took the stairs instead
    perks: Perks;
    patienceScale: number; // level difficulty: < 1 means grumpier people
    collect: boolean; // record events in `log`
    log: SimEvent[];
}

export const createSim = (floors: number, numberOfCars: number): Sim => ({
    floors,
    time: 0,
    nextId: 1,
    cars: Array.from({ length: numberOfCars }, (_, id) => ({
        id,
        pos: 0,
        vel: 0,
        dir: null,
        phase: "idle" as CarPhase,
        timer: 0,
        actionCd: 0,
        dwell: 0,
        hold: 0,
        holdCd: 0
    })),
    passengers: [],
    assign: {},
    gaveUp: 0,
    perks: { ...DEFAULT_PERKS },
    patienceScale: 1,
    collect: false,
    log: []
});

// reproducible "coin toss" so people are spread over both sides
const coin = (n: number, salt: number): boolean =>
    ((Math.imul(n + salt, 2654435761) >>> 16) & 1) === 1;

const dirOf = (p: { from: number; to: number }): Direction =>
    p.to > p.from ? "up" : "down";

const callKey = (floor: number, dir: Direction) => `${floor}:${dir}`;

const parseKey = (key: string) => {
    const [floor, dir] = key.split(":");
    return { floor: Number(floor), dir: dir as Direction };
};

const isAtFloor = (car: Car) => Math.abs(car.pos - Math.round(car.pos)) < EPS;

/** passengers inside a car or just walking into it */
const onboard = (sim: Sim, carId: number) =>
    sim.passengers.filter(
        p =>
            p.carId === carId &&
            (p.state === "riding" || p.state === "boarding")
    );

const riding = (sim: Sim, carId: number) =>
    sim.passengers.filter(p => p.carId === carId && p.state === "riding");

/** standing in the queue and pressing the button (not still walking in) */
export const isCalling = (p: Passenger) =>
    p.state === "waiting" && p.arriveMs <= 0;

const waitingAt = (sim: Sim, floor: number) =>
    sim.passengers
        .filter(p => isCalling(p) && p.from === floor)
        .sort((a, b) => a.id - b.id);

/** floors the car has to visit */
const carTargets = (sim: Sim, car: Car): number[] => {
    const set = new Set<number>();
    riding(sim, car.id).forEach(p => set.add(p.to));
    if (onboard(sim, car.id).length < CAR_CAPACITY) {
        Object.keys(sim.assign).forEach(key => {
            if (sim.assign[key] === car.id) {
                set.add(parseKey(key).floor);
            }
        });
    }
    // the building got shorter: a car above the roof has to come down
    if (car.pos > sim.floors - 1 + EPS) {
        set.add(sim.floors - 1);
    }
    return Array.from(set);
};

/** how much it would cost to let `car` serve a hall call; Infinity = can't */
const callCost = (sim: Sim, car: Car, floor: number, dir: Direction) => {
    const targets = carTargets(sim, car);
    const occupied = onboard(sim, car.id).length;
    const here = isAtFloor(car) && Math.round(car.pos) === floor;
    const committed = riding(sim, car.id).length > 0;
    let cost: number;

    if (here && (car.phase === "opening" || car.phase === "open")) {
        // doors are open right here
        if (car.dir === dir || !committed) {
            cost = 0;
        } else {
            return Infinity;
        }
    } else if (here && committed && car.dir !== dir) {
        // it has just served this floor but goes the other way
        return Infinity;
    } else if (sim.assign[callKey(floor, dir)] === car.id) {
        // already on its way to this call: keep it (no flip-flopping)
        cost = Math.abs(car.pos - floor);
    } else if (car.phase === "idle" && targets.length === 0) {
        cost = Math.abs(car.pos - floor);
    } else {
        const brake = (car.vel * car.vel) / (2 * ACCELERATION);
        const ahead =
            car.dir === "up"
                ? floor - car.pos
                : car.dir === "down"
                ? car.pos - floor
                : 0;
        if (car.dir === dir && ahead >= brake - EPS) {
            cost = ahead;
        } else if (committed) {
            // a loaded car finishes its trip first; it never takes calls
            // for the other direction or for floors it has already passed
            return Infinity;
        } else {
            const far =
                car.dir === "down"
                    ? Math.min(car.pos, ...targets)
                    : Math.max(car.pos, ...targets);
            cost = Math.abs(car.pos - far) + Math.abs(far - floor) + 4;
        }
    }

    cost += occupied * 0.7 + targets.length * 0.5;
    if (occupied >= CAR_CAPACITY) {
        cost += 10;
    }
    return cost;
};

const dispatch = (sim: Sim) => {
    // forget calls nobody presses any more
    Object.keys(sim.assign).forEach(key => {
        const { floor, dir } = parseKey(key);
        const pressed = waitingAt(sim, floor).some(p => dirOf(p) === dir);
        if (!pressed) {
            delete sim.assign[key];
        }
    });

    for (let floor = 0; floor < sim.floors; floor++) {
        const waiting = waitingAt(sim, floor);
        (["up", "down"] as Direction[]).forEach(dir => {
            if (!waiting.some(p => dirOf(p) === dir)) {
                return;
            }
            const key = callKey(floor, dir);
            const current = sim.assign[key];
            let best = -1;
            let bestCost = Infinity;
            sim.cars.forEach(car => {
                const cost = callCost(sim, car, floor, dir);
                if (cost < bestCost) {
                    best = car.id;
                    bestCost = cost;
                }
            });
            if (best < 0) {
                return;
            }
            if (current === undefined) {
                sim.assign[key] = best;
            } else if (current !== best) {
                // a clearly better car showed up
                const currentCost = callCost(
                    sim,
                    sim.cars[current],
                    floor,
                    dir
                );
                if (bestCost + 3 < currentCost) {
                    sim.assign[key] = best;
                }
            }
        });
    }
};

const freeSlot = (sim: Sim, carId: number) => {
    const taken = onboard(sim, carId).map(p => p.place);
    for (let i = 0; i < CAR_CAPACITY; i++) {
        if (!taken.includes(i)) {
            return i;
        }
    }
    return null;
};

/** who may enter the car standing at its floor right now */
const pickBoarder = (sim: Sim, car: Car): Passenger | null => {
    const floor = Math.round(car.pos);
    const waiting = waitingAt(sim, floor).filter(p => !p.held);
    if (!waiting.length || onboard(sim, car.id).length >= CAR_CAPACITY) {
        return null;
    }
    if (onboard(sim, car.id).length === 0) {
        // empty car may go either way: keep its direction when possible
        const same = waiting.find(p => dirOf(p) === car.dir);
        if (same) {
            return same;
        }
        // otherwise serve the call that was assigned to it, then the oldest
        const assigned = waiting.find(
            p => sim.assign[callKey(floor, dirOf(p))] === car.id
        );
        const chosen = assigned || waiting[0];
        car.dir = dirOf(chosen);
        return chosen;
    }
    return waiting.find(p => dirOf(p) === car.dir) || null;
};

const releaseCalls = (sim: Sim, car: Car) => {
    const floor = Math.round(car.pos);
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === car.id && parseKey(key).floor === floor) {
            delete sim.assign[key];
        }
    });
};

const openDoors = (car: Car) => {
    car.phase = "opening";
    car.timer = DOOR_OPEN_MS;
    car.actionCd = 0;
    car.dwell = 0;
};

const stepIdle = (sim: Sim, car: Car) => {
    const targets = carTargets(sim, car);
    if (!targets.length) {
        return;
    }
    const floor = Math.round(car.pos);
    if (targets.includes(floor)) {
        openDoors(car);
        return;
    }
    const up = targets.filter(t => t > car.pos);
    const down = targets.filter(t => t < car.pos);
    if (car.dir === "up" && up.length) {
        car.dir = "up";
    } else if (car.dir === "down" && down.length) {
        car.dir = "down";
    } else {
        // nearest target decides
        const nearest = targets.reduce((a, b) =>
            Math.abs(a - car.pos) <= Math.abs(b - car.pos) ? a : b
        );
        car.dir = nearest > car.pos ? "up" : "down";
    }
    car.phase = "moving";
};

const stepMoving = (sim: Sim, car: Car, dt: number) => {
    if (car.pos > sim.floors - 1 + EPS && car.dir === "up") {
        car.dir = "down"; // the roof moved down while we were going up
    }
    const sign = car.dir === "up" ? 1 : -1;
    const brake = (car.vel * car.vel) / (2 * ACCELERATION);
    const targets = carTargets(sim, car);
    const seconds = dt / 1000;

    // Nearest stop we are still able to brake for. Braking may be up to three
    // times stronger than the nominal deceleration (see below), so a stop is
    // reachable down to a third of the nominal braking distance. This margin
    // also absorbs slow frames; without it a single hiccup made the car
    // fly past floors it was about to stop at. The extra 0.01 keeps a stop
    // that is a hair behind us (rounding) from being thrown away.
    const reachable = targets
        .filter(t => {
            const d = sign * (t - car.pos);
            // slow and (nearly) there: just stop on the spot
            return d >= brake / 3 - 0.01 || (d >= -0.03 && car.vel < 1);
        })
        .sort((a, b) => Math.abs(a - car.pos) - Math.abs(b - car.pos));

    let dest: number;
    let soft = false;
    if (reachable.length) {
        dest = reachable[0];
    } else {
        // nothing left in this direction: stop at the next floor and rethink
        soft = true;
        dest =
            sign > 0
                ? Math.ceil(car.pos + brake - EPS)
                : Math.floor(car.pos - brake + EPS);
    }
    dest = Math.max(0, Math.min(sim.floors - 1, dest));

    const dist = Math.max(0, sign * (dest - car.pos));
    let wanted = Math.min(MAX_SPEED, Math.sqrt(2 * ACCELERATION * dist));
    wanted = Math.max(wanted, Math.min(0.2, dist / Math.max(seconds, EPS)));
    const dv = ACCELERATION * seconds;
    // braking may be a little stronger than accelerating to hit the floor
    car.vel += Math.max(-3 * dv, Math.min(dv, wanted - car.vel));

    const move = Math.min(car.vel * seconds, dist);
    if (dist - move < 0.002) {
        car.pos = dest;
        car.vel = 0;
        if (soft) {
            car.phase = "idle";
        } else {
            openDoors(car);
        }
    } else {
        car.pos += sign * move;
    }
};

const stepOpen = (sim: Sim, car: Car, dt: number) => {
    const floor = Math.round(car.pos);
    car.actionCd -= dt;
    const boarding = sim.passengers.some(
        p => p.carId === car.id && p.state === "boarding"
    );

    if (car.actionCd <= 0) {
        const leaving = riding(sim, car.id).find(p => p.to === floor);
        if (leaving) {
            // carId / place stay: they tell where the walk out begins
            leaving.state = "exiting";
            leaving.timer = EXIT_MS;
            if (sim.collect) {
                sim.log.push({
                    kind: "delivered",
                    time: sim.time,
                    id: leaving.id,
                    waitedMs: leaving.waitedMs,
                    rideMs: leaving.rideMs,
                    vip: leaving.vip
                });
            }
            car.actionCd = ACTION_GAP_MS * sim.perks.boardScale;
            car.dwell = 0;
            return;
        }
        const boarder = pickBoarder(sim, car);
        if (boarder) {
            boarder.state = "boarding";
            boarder.carId = car.id;
            boarder.place = freeSlot(sim, car.id);
            boarder.timer = BOARD_MS * sim.perks.boardScale;
            car.actionCd = ACTION_GAP_MS * sim.perks.boardScale;
            car.dwell = 0;
            return;
        }
    }

    // a door sensor sees people who are still walking up to the car
    const walkingIn =
        sim.perks.sensor &&
        sim.passengers.some(
            p => p.state === "waiting" && p.from === floor && p.arriveMs > 0
        );
    if (boarding || car.actionCd > 0 || car.hold > 0 || walkingIn) {
        car.dwell = 0;
        return;
    }
    car.dwell += dt;
    if (car.dwell >= MIN_DWELL_MS) {
        // whoever is still standing here watched the car take others instead
        waitingAt(sim, floor).forEach(p => {
            p.snubs++;
            p.reactMs = 3500;
        });
        releaseCalls(sim, car);
        car.phase = "closing";
        car.timer = DOOR_CLOSE_MS;
    }
};

const stepCar = (sim: Sim, car: Car, dt: number) => {
    switch (car.phase) {
        case "idle":
            stepIdle(sim, car);
            break;
        case "moving":
            stepMoving(sim, car, dt);
            break;
        case "opening":
            car.timer -= dt;
            if (car.timer <= 0) {
                car.phase = "open";
                car.actionCd = 300;
                car.dwell = 0;
            }
            break;
        case "open":
            stepOpen(sim, car, dt);
            break;
        case "closing":
            car.timer -= dt;
            if (car.timer <= 0) {
                car.phase = "idle";
            }
            break;
    }
};

/** advance the simulation by dtMs milliseconds */
export const step = (sim: Sim, dtMs: number): Sim => {
    sim.time += dtMs;
    sim.cars.forEach(c => {
        c.hold = Math.max(0, c.hold - dtMs);
        c.holdCd = Math.max(0, c.holdCd - dtMs);
    });

    sim.passengers.forEach(p => {
        if (p.arriveMs > 0) {
            p.arriveMs -= dtMs;
        }
        if (p.state === "waiting" && p.arriveMs <= 0) {
            p.waitedMs += dtMs;
        } else if (p.state === "boarding") {
            p.timer -= dtMs;
            if (p.timer <= 0) {
                p.state = "riding";
            }
        } else if (p.state === "riding") {
            p.rideMs += dtMs;
        } else if (p.state === "exiting" || p.state === "leaving") {
            p.timer -= dtMs;
            if (p.state === "leaving" && p.timer <= 0) {
                // at the stairs: start walking
                p.state = "stairs";
                p.viaStairs = true;
                p.stairPos = p.from;
            }
        } else if (p.state === "stairs") {
            const up = p.to > p.from;
            const move =
                ((up ? STAIRS_UP_SPEED : STAIRS_DOWN_SPEED) * dtMs) / 1000;
            p.stairFloors += move;
            p.stairPos = up
                ? Math.min(p.to, p.stairPos + move)
                : Math.max(p.to, p.stairPos - move);
            if (p.stairPos === p.to) {
                // arrived on foot: the stairs end on the left side
                p.state = "exiting";
                p.exitSide = "left";
                p.timer = EXIT_MS;
            }
        }
        if (p.reactMs > 0) {
            p.reactMs -= dtMs;
        }
        if (p.pokeMs > 0) {
            p.pokeMs -= dtMs;
        }
        // the user's teasing is remembered for a while, then forgotten
        if (p.tease > 0) {
            p.tease = Math.max(0, p.tease - dtMs / TEASE_FADE_MS);
        }
        if (p.held) {
            p.heldMs += dtMs;
            if (p.heldMs > MAX_HELD_MS) {
                p.held = false; // nobody can be held up forever
            }
        }
        // every missed car and every poke makes people give up sooner
        if (
            p.state === "waiting" &&
            p.arriveMs <= 0 &&
            !p.held &&
            (effectiveWait(p) + (p.snubs * 10000 + p.tease * 5000) * sim.perks.calm >=
                p.patienceMs ||
                p.tease >= STORM_OFF_TEASE)
        ) {
            if (sim.collect) {
                sim.log.push({
                    kind: "gaveup",
                    time: sim.time,
                    id: p.id,
                    vip: p.vip,
                    angry: p.snubs >= 2 || p.tease >= 4
                });
            }
            p.state = "leaving";
            // the stairs are on the left: from the right it is a longer walk
            p.timer = p.side === "right" ? LEAVE_FAR_MS : LEAVE_MS;
            sim.gaveUp++;
        }
    });
    sim.passengers = sim.passengers.filter(
        p => !(p.state === "exiting" && p.timer <= 0)
    );

    dispatch(sim);
    sim.cars.forEach(car => stepCar(sim, car, dtMs));

    return sim;
};

/** how much a car has on its plate: people inside count most */
const busyness = (sim: Sim, car: Car) => {
    const calls = Object.keys(sim.assign).filter(k => sim.assign[k] === car.id)
        .length;
    return (
        onboard(sim, car.id).length * 3 +
        calls +
        (car.phase === "idle" ? 0 : 0.5)
    );
};

const leastBusyCar = (sim: Sim): number => {
    let best = sim.cars.length - 1;
    let bestScore = Infinity;
    for (let i = sim.cars.length - 1; i >= 0; i--) {
        const score = busyness(sim, sim.cars[i]);
        if (score < bestScore) {
            best = i;
            bestScore = score;
        }
    }
    return best;
};

/** take a car out at once; passengers inside vanish with it, ids stay dense */
const removeCar = (sim: Sim, index: number) => {
    sim.passengers = sim.passengers.filter(
        p =>
            !(
                p.carId === index &&
                (p.state === "riding" || p.state === "boarding")
            )
    );
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === index) {
            delete sim.assign[key]; // dispatch gives these calls to others
        } else if (sim.assign[key] > index) {
            sim.assign[key]--;
        }
    });
    sim.passengers.forEach(p => {
        if (p.carId === index) {
            p.carId = null; // only the walk out of a gone car is left
        } else if (p.carId !== null && p.carId > index) {
            p.carId--;
        }
    });
    sim.cars.splice(index, 1);
    sim.cars.forEach((c, i) => {
        c.id = i;
    });
};

/**
 * Change the size of the building while it is running.
 * Surplus cars disappear immediately (with their passengers), cars above a
 * new roof come down, people on removed floors walk away.
 */
export const resize = (sim: Sim, floors: number, numberOfCars: number) => {
    if (floors !== sim.floors) {
        sim.floors = floors;
        const top = floors - 1;
        sim.passengers = sim.passengers.filter(p => {
            if (p.from > top && (p.state === "waiting" || p.state === "boarding")) {
                return false;
            }
            if (p.state === "stairs") {
                p.to = Math.min(p.to, top);
                p.stairPos = Math.min(p.stairPos, top);
                return true;
            }
            if (p.state === "waiting" || p.state === "riding" || p.state === "boarding") {
                p.to = Math.min(p.to, top);
                if (p.state === "waiting" && p.to === p.from) {
                    return false;
                }
            }
            return true;
        });
        Object.keys(sim.assign).forEach(key => {
            if (parseKey(key).floor > top) {
                delete sim.assign[key];
            }
        });
    }

    // cars: new ones start on the ground floor, surplus ones are removed
    // right away: the least busy first, together with whoever is inside
    // and whatever calls were waiting for them
    while (sim.cars.length < numberOfCars) {
        sim.cars.push({
            id: sim.cars.length,
            pos: 0,
            vel: 0,
            dir: null,
            phase: "idle",
            timer: 0,
            actionCd: 0,
            dwell: 0,
            hold: 0,
            holdCd: 0
        });
    }
    while (sim.cars.length > numberOfCars) {
        removeCar(sim, leastBusyCar(sim));
    }
};

/** put `count` new people on `from`, all heading to `to`; returns how many fit */
export const spawn = (
    sim: Sim,
    from: number,
    to: number,
    count: number,
    vip = false
): number => {
    if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= sim.floors ||
        to >= sim.floors
    ) {
        return 0;
    }
    const room =
        MAX_WAITING_PER_FLOOR -
        sim.passengers.filter(p => p.state === "waiting" && p.from === from)
            .length;
    const n = Math.max(0, Math.min(count, room));
    const groupId = sim.nextId;
    for (let i = 0; i < n; i++) {
        sim.passengers.push({
            id: sim.nextId,
            from,
            to,
            state: "waiting",
            carId: null,
            place: null,
            timer: 0,
            waitedMs: 0,
            soothedMs: 0,
            arriveMs: ARRIVE_MS,
            // 60 - 109 s, different for everybody but reproducible
            // far trips make the stairs unattractive: wait longer for the lift
            patienceMs:
                (PATIENCE_BASE_MS +
                    PATIENCE_PER_FLOOR_MS * Math.abs(to - from) +
                    ((sim.nextId * 7919) % 15) * 1000) *
                sim.patienceScale *
                sim.perks.patience *
                (vip ? 0.7 : 1),
            rideMs: 0,
            group: groupId,
            snubs: 0,
            reactMs: 0,
            // a group stands together on one side; the way out is separate
            side: coin(groupId, 3) ? "right" : "left",
            exitSide: coin(sim.nextId, 11) ? "right" : "left",
            viaStairs: false,
            vip,
            cheers: 0,
            stairPos: from,
            stairFloors: 0,
            held: false,
            heldMs: 0,
            tease: 0,
            pokes: 0,
            pokeMood: null,
            pokeMs: 0
        });
        sim.nextId++;
    }
    return n;
};

/** immutable copy that is safe to hand to React */
export const snapshot = (sim: Sim): Sim => ({
    ...sim,
    cars: sim.cars.map(c => ({ ...c })),
    passengers: sim.passengers.map(p => ({ ...p })),
    assign: { ...sim.assign }
});

export const passengerDirection = dirOf;


export type Mood =
    | "calm"
    | "bored"
    | "impatient"
    | "annoyed"
    | "angry"
    | "hopeful" // the car is almost here
    | "chatting" // waiting together with friends
    | "disappointed" // the car came but has no room / goes the other way
    | "frustrated" // second time in a row
    | "furious" // third time, or more
    | "happy"
    | "relieved"
    | "squeezed" // standing in a full car
    | "sleepy" // long ride
    | "tired" // out of breath after the stairs
    | "cheered" // the user said something kind and it helped
    | "scolding" // fed up with being bothered: tells the user off
    | "cursing" // really fed up: swears
    | "quitting" // gave up waiting and sighs: "stairs, then"
    | "stormoff" // gave up and is furious about it
    | "leaving"
    // reactions to the user poking them
    | "lifted"
    | "surprised"
    | "curious"
    | "playful"
    | "flattered"
    | "amused"
    | "confused"
    | "unamused"
    | "eyeroll"
    | "irritated"
    | "dizzy";

/** how a person feels right now; drives faces and body language */
export const moodOf = (sim: Sim, p: Passenger): Mood => {
    if (
        p.state !== "leaving" &&
        p.state !== "exiting" &&
        p.state !== "stairs"
    ) {
        if (p.held) {
            return "lifted";
        }
        if (p.pokeMs > 0 && p.pokeMood) {
            return p.pokeMood;
        }
    }
    switch (p.state) {
        case "leaving":
            return p.snubs >= 2 || p.tease >= 4 ? "stormoff" : "quitting";
        case "boarding":
            return p.waitedMs > 30000 ? "relieved" : "happy";
        case "stairs":
            return p.stairFloors >= 3 ? "tired" : "calm";
        case "exiting":
            if (p.viaStairs) {
                return p.stairFloors >= 4 ? "tired" : "relieved";
            }
            return p.waitedMs > 30000 || p.rideMs > 25000
                ? "relieved"
                : "happy";
        case "riding": {
            const car = sim.cars[p.carId === null ? -1 : p.carId];
            if (car && onboard(sim, car.id).length >= CAR_CAPACITY) {
                return "squeezed";
            }
            if (p.rideMs > 35000) {
                return "impatient";
            }
            return p.rideMs > 18000 ? "sleepy" : "calm";
        }
        default:
            break;
    }

    // still walking in from outside
    if (p.arriveMs > 0) {
        return "calm";
    }

    // a car has just left without this person
    if (p.reactMs > 0) {
        return p.snubs >= 3
            ? "furious"
            : p.snubs === 2
            ? "frustrated"
            : "disappointed";
    }

    const carHere = sim.cars.find(
        c =>
            (c.phase === "opening" || c.phase === "open") &&
            Math.round(c.pos) === p.from
    );
    if (carHere) {
        const full = onboard(sim, carHere.id).length >= CAR_CAPACITY;
        const wrongWay =
            riding(sim, carHere.id).length > 0 && carHere.dir !== dirOf(p);
        if (full || wrongWay) {
            return "disappointed";
        }
        return "happy"; // the car is here and it will take me
    }

    // the assigned car is close and coming
    const coming = sim.assign[callKey(p.from, dirOf(p))];
    if (coming !== undefined && sim.cars[coming]) {
        const c = sim.cars[coming];
        if (c.phase === "moving" && Math.abs(c.pos - p.from) <= 2.5) {
            return "hopeful";
        }
    }

    // annoyance grows with waiting time and with every missed car
    const s = effectiveWait(p) / 1000 + p.snubs * 12 + p.tease * 6;
    if (s < 7) {
        return friendsWaiting(sim, p) ? "chatting" : "calm";
    }
    if (s < 16) {
        return friendsWaiting(sim, p) ? "chatting" : "bored";
    }
    if (s < 30) {
        return "impatient";
    }
    if (s < 50) {
        return "annoyed";
    }
    return "angry";
};

const friendsWaiting = (sim: Sim, p: Passenger) =>
    sim.passengers.some(
        q => q.id !== p.id && q.group === p.group && q.state === "waiting"
    );


/**
 * the user holds the doors of a car: they stay open a while longer (or open
 * again if they were just closing). Returns false while it cools down.
 */
export const holdDoors = (sim: Sim, carId: number): boolean => {
    const car = sim.cars[carId];
    if (
        !car ||
        car.holdCd > 0 ||
        !(
            car.phase === "open" ||
            car.phase === "opening" ||
            car.phase === "closing"
        )
    ) {
        return false;
    }
    if (car.phase === "closing") {
        car.phase = "opening";
        car.timer = DOOR_OPEN_MS;
    }
    car.hold = sim.perks.holdMs;
    car.holdCd = sim.perks.holdCooldownMs;
    return true;
};

export const ALL_MOODS: Mood[] = [
    "calm", "bored", "impatient", "annoyed", "angry", "hopeful", "chatting",
    "disappointed", "frustrated", "furious", "happy", "relieved", "squeezed",
    "sleepy", "tired", "cheered", "scolding", "cursing", "quitting", "stormoff", "lifted", "surprised", "curious",
    "playful", "flattered", "amused", "confused", "unamused", "eyeroll",
    "irritated", "dizzy"
];

export type PokeAction = "click" | "lift" | "drop";

// What a person answers to being bothered. The first pokes are met with
// curiosity or humour; the more recently and the more often someone was
// teased, the grumpier the answer gets.
const POKE_PLAIN: Mood[][] = [
    ["surprised", "curious", "playful", "flattered", "amused"],
    ["confused", "unamused", "amused", "eyeroll"],
    ["irritated", "eyeroll", "annoyed"],
    ["angry", "frustrated", "annoyed"],
    ["furious"]
];
const POKE_DROP: Mood[][] = [
    ["dizzy", "amused", "playful"],
    ["dizzy", "unamused", "confused"],
    ["irritated", "dizzy"],
    ["angry", "frustrated"],
    ["furious"]
];
const CHEERED: Mood[] = ["cheered", "flattered", "cheered", "playful"];
const SCOLDED: Mood[][] = [
    ["scolding", "eyeroll"],
    ["scolding", "eyeroll"],
    ["scolding", "irritated"],
    ["cursing", "angry"],
    ["cursing", "furious"]
];
const REACTION_MS = 2400;

/** how much of their patience a waiting person has left, 0..1 */
export const patienceLeft = (p: Passenger, sim: Sim): number =>
    Math.max(
        0,
        Math.min(
            1,
            1 -
                (effectiveWait(p) +
                    (p.snubs * 10000 + p.tease * 5000) * sim.perks.calm) /
                    p.patienceMs
        )
    );

/** kind words this person would still accept (not counting a bad moment) */
export const cheersLeft = (p: Passenger): number =>
    Math.max(0, MAX_CHEERS - p.cheers);

const teaseLevel = (tease: number) =>
    tease < 1.6 ? 0 : tease < 3.2 ? 1 : tease < 5 ? 2 : tease < 7 ? 3 : 4;

/** the user clicked, picked up or put down somebody */
export const poke = (sim: Sim, id: number, action: PokeAction): Mood | null => {
    const p = sim.passengers.find(q => q.id === id);
    if (
        !p ||
        p.state === "exiting" ||
        p.state === "leaving" ||
        p.state === "stairs"
    ) {
        return null;
    }
    if (action === "lift") {
        p.held = true;
        p.heldMs = 0;
        p.tease += 1.2;
        p.pokes++;
        p.pokeMood = null;
        p.pokeMs = 0;
        return "lifted";
    }
    p.held = false;
    const waiting = action === "click" && p.state === "waiting";
    // a friendly word to somebody who is not yet fed up: waits a little longer
    const cheered =
        waiting && p.tease < CHEER_TEASE_LIMIT && p.cheers < MAX_CHEERS;
    if (cheered) {
        p.cheers++;
        p.soothedMs += Math.max(CHEER_BONUS_MS, p.patienceMs * CHEER_BONUS_SHARE);
    }
    // a kind word is not teasing: it does not eat into the patience it just gave
    if (!cheered) {
        p.tease += (action === "drop" ? 0.6 : 1) * sim.perks.calm;
    }
    p.pokes++;
    const level = teaseLevel(p.tease);
    // it worked: thankful. It did not (used up or too soon): they tell the user off
    const pool = cheered
        ? CHEERED
        : waiting
        ? SCOLDED[level]
        : (action === "drop" ? POKE_DROP : POKE_PLAIN)[level];
    p.pokeMood = pool[(p.id * 3 + p.pokes) % pool.length];
    p.pokeMs = REACTION_MS;
    return p.pokeMood;
};
