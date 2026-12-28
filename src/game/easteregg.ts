// THE EASTER EGG, only in the Polish version and never in Bedtime: once a run, the first time the building empties out. Adaś walks in on the ground floor and gets
// into the car, on the first floor it stops for his neighbour (olive coat with a fur collar, a black flat cap) who waits on the right, three recorded lines are said
// and they ride up to the top. Nobody else comes in while it lasts.
// The scene drives its car itself (the car is out of the service and "asleep": it answers nobody) and it is not part of the catalog.
import { DOOR_CLOSE_MS, DOOR_OPEN_MS, EXIT_MS, Sim, spawn } from "../simulation/engine";
import { getLang } from "../i18n";
import { isBedtime } from "./bedtime";

/** the lines: the words of the recording, its file (public/sounds/easteregg) and its length */
export const EGG_LINES = [
    { who: 1, ms: 2900, text: "No wsiada pan czy nie? Na co pan czeka? Okrętu się pan spodziewałeś?" },
    { who: 2, ms: 1500, text: "Na górę jedzie?" },
    { who: 1, ms: 2000, text: "A gdzie ma jechać? W bok?" }
];
/** the bubble stays a moment after the voice */
export const EGG_LINGER_MS = 1100;
export const EGG_LAB_LABEL = "Scenka: winda w górę (easter egg)";
const BOARD_EGG_MS = 1000;
const MS_PER_FLOOR = 900;

export type EggStage = "fetch" | "come" | "enter" | "shut" | "ride" | "open" | "line1" | "board" | "line2" | "line3" | "close" | "up" | "arrive" | "leave";

export interface EggState {
    stage: EggStage;
    /** time in this stage */
    ms: number;
    car: number;
    /** where the current ride began */
    start: number;
    p1: number;
    p2: number;
}

const OFF_KEY = "lift-egg-off";
/** the player has turned the scene off (the catalog, the tab of the easter eggs) */
export const eggOff = (): boolean => {
    try {
        return window.localStorage.getItem(OFF_KEY) === "1";
    } catch (e) {
        return false;
    }
};
export const setEggOff = (off: boolean) => {
    try {
        window.localStorage.setItem(OFF_KEY, off ? "1" : "0");
    } catch (e) {
        // private mode: the choice just is not kept
    }
};
/** there is such a scene here at all (the lab plays it even when it is turned off) */
export const eggPossible = (): boolean => getLang() === "pl" && !isBedtime();
export const eggAllowed = (): boolean => eggPossible() && !eggOff();

/** the line being said now (its bubble is up), or -1 */
/** Adaś gets in on the ground floor, his neighbour on the first */
export const EGG_MEET = 1;
export const eggLine = (e: EggState): number => (e.stage === "line1" ? 0 : e.stage === "line2" ? 1 : e.stage === "line3" ? 2 : -1);

/** who is speaking now (the voice sounds, not only the bubble lingers): 1, 2 or 0 */
export const eggTalker = (e: EggState): number => {
    const i = eggLine(e);
    return i >= 0 && e.ms < EGG_LINES[i].ms ? EGG_LINES[i].who : 0;
};
const freeCar = (sim: Sim) =>
    sim.cars.find(c => !c.oos && c.id !== sim.expressId && c.id !== sim.express2Id && c.id !== sim.serviceId && c.phase === "idle" && !sim.passengers.some(p => p.carId === c.id));

/** the lab: the whole building is emptied first (nobody is counted), so that the scene plays at once and alone */
export const clearForEgg = (sim: Sim) => {
    sim.passengers = [];
    sim.assign = {};
    sim.priority = null;
    sim.concierge = null;
    sim.later = [];
    sim.leak = undefined;
    sim.drill = undefined;
    sim.alarmMs = 0;
    sim.regroupMs = 0;
    sim.powerMs = 0;
    sim.powerHeld = false;
    sim.cars.forEach(c => {
        c.oos = false;
        c.asleep = false;
        c.called = false;
        c.tech = false;
        c.extra = [];
        c.hold = 0;
        c.buzz = 0;
        c.homeRun = 0;
        if (c.phase !== "moving") {
            c.phase = "idle";
        } else {
            c.pos = Math.round(c.pos);
            c.phase = "idle";
            c.vel = 0;
            c.dir = null;
        }
    });
};

/** begin the scene, if it can be played now (an empty building, a free car); false: not now */
export const startEgg = (sim: Sim, lab = false): boolean => {
    if (!(lab ? eggPossible() : eggAllowed()) || sim.egg || sim.floors < 3 || sim.alarmMs > 0 || sim.powerMs > 0 || sim.passengers.length || (sim.later || []).length || sim.leak || sim.drill) {
        return false;
    }
    const car = freeCar(sim);
    if (!car) {
        return false;
    }
    car.oos = true;
    car.asleep = true;
    car.hold = 0;
    car.buzz = 0;
    car.extra = [];
    Object.keys(sim.assign).forEach(k => sim.assign[k] === car.id && delete sim.assign[k]);
    sim.egg = { stage: "fetch", ms: 0, car: car.id, start: car.pos, p1: -1, p2: -1 };
    return true;
};

/** one of the two men: he never gets impatient and is never counted */
const man = (sim: Sim, from: number, to: number, role: "egg1" | "egg2") => {
    const id = sim.nextId;
    const egg = sim.egg!;
    sim.egg = undefined; // (the door is shut to everybody else while the scene lasts: see spawn)
    spawn(sim, from, to, 1);
    sim.egg = egg;
    const p = sim.passengers.find(q => q.id === id)!;
    p.role = role;
    p.patienceMs = 1e12;
    p.phoneAt = -1;
    p.hopper = false;
    p.side = "right";
    p.exitSide = role === "egg1" ? "left" : "right";
    return p;
};

const rideMs = (e: EggState, to: number) => Math.max(1800, Math.abs(to - e.start) * MS_PER_FLOOR);

/** the scene is over (or cut short): the car goes back into service */
const release = (sim: Sim) => {
    const car = sim.cars[sim.egg!.car];
    if (car) {
        car.oos = false;
        car.asleep = false;
        car.vel = 0;
        car.dir = null;
        car.pos = Math.round(car.pos);
        car.phase = "idle";
    }
    sim.egg = undefined;
};

/** drive the scene (after every step of the simulation) */
export const stepEgg = (sim: Sim, dt: number) => {
    const e = sim.egg;
    if (!e) {
        return;
    }
    const car = sim.cars[e.car];
    if (!car || sim.alarmMs > 0 || sim.powerMs > 0) {
        sim.passengers = sim.passengers.filter(p => p.id !== e.p1 && p.id !== e.p2);
        release(sim);
        return;
    }
    const p1 = sim.passengers.find(p => p.id === e.p1);
    const p2 = sim.passengers.find(p => p.id === e.p2);
    const top = sim.floors - 1;
    const next = (stage: EggStage) => {
        e.stage = stage;
        e.ms = 0;
        e.start = car.pos;
    };
    /** the car glides to a floor; true when it is there */
    const drive = (to: number): boolean => {
        const k = Math.min(1, e.ms / rideMs(e, to));
        if (e.start === to || k >= 1) {
            car.pos = to;
            car.vel = 0;
            car.dir = null;
            car.phase = "idle";
            return true;
        }
        car.phase = "moving";
        car.dir = to > e.start ? "up" : "down";
        car.vel = 1;
        car.pos = e.start + (to - e.start) * k * k * (3 - 2 * k);
        return false;
    };
    const doors = (phase: "opening" | "closing", ms: number): boolean => {
        car.phase = e.ms < ms ? phase : phase === "opening" ? "open" : "idle";
        car.timer = Math.max(0, ms - e.ms);
        return e.ms >= ms;
    };
    e.ms += dt;
    switch (e.stage) {
        case "fetch":
            if (drive(0)) {
                const a = man(sim, 0, top, "egg1");
                const b = man(sim, EGG_MEET, top, "egg2");
                a.side = "left";
                e.p1 = a.id;
                e.p2 = b.id;
                next("come");
            }
            break;
        case "come":
            // Adaś walks up to the doors, which open for him
            if (doors("opening", DOOR_OPEN_MS) && p1 && p1.arriveMs <= 0) {
                p1.state = "boarding";
                p1.carId = car.id;
                p1.slot = 0;
                p1.place = 0;
                p1.ord = 0;
                p1.timer = BOARD_EGG_MS;
                next("enter");
            }
            break;
        case "enter":
            if (e.ms >= BOARD_EGG_MS + 200) {
                next("shut");
            }
            break;
        case "shut":
            if (doors("closing", DOOR_CLOSE_MS)) {
                next("ride");
            }
            break;
        case "ride":
            if (drive(EGG_MEET)) {
                next("open");
            }
            break;
        case "open":
            if (doors("opening", DOOR_OPEN_MS) && p2 && p2.arriveMs <= 0) {
                next("line1");
            }
            break;
        case "line1":
            if (e.ms >= EGG_LINES[0].ms + EGG_LINGER_MS && p2) {
                p2.state = "boarding";
                p2.carId = car.id;
                p2.slot = 2;
                p2.place = 2;
                p2.ord = 1;
                p2.timer = BOARD_EGG_MS;
                next("board");
            }
            break;
        case "board":
            if (e.ms >= BOARD_EGG_MS + 200) {
                next("line2");
            }
            break;
        case "line2":
            if (e.ms >= EGG_LINES[1].ms + EGG_LINGER_MS) {
                next("line3");
            }
            break;
        case "line3":
            if (e.ms >= EGG_LINES[2].ms + EGG_LINGER_MS) {
                next("close");
            }
            break;
        case "close":
            if (doors("closing", DOOR_CLOSE_MS)) {
                next("up");
            }
            break;
        case "up":
            if (drive(top)) {
                next("arrive");
            }
            break;
        case "arrive":
            if (doors("opening", DOOR_OPEN_MS)) {
                [p1, p2].forEach((p, i) => {
                    if (p) {
                        p.state = "exiting";
                        p.timer = EXIT_MS + i * 500;
                    }
                });
                next("leave");
            }
            break;
        case "leave":
            if (e.ms >= 1500) {
                release(sim);
            }
            break;
    }
};
