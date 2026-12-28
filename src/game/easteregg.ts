// THE EASTER EGGS, only in the Polish version and never in Bedtime. They wait in a queue (EGG_ORDER): the first one plays the first time the building empties
// out, the next one the next time, and so on; each once a run. Nobody else comes in while one lasts.
//   "winda": Adaś calls the car on the ground floor, on the first floor his neighbour (olive coat, fur collar, black flat cap) gets in, three lines, up.
//   "wiertla": Adaś and his second neighbour get in on the ground floor and talk all the way up; the neighbour, who lives one floor BELOW Adaś, gets off
//   first and Adaś one floor higher, both to the same side. When they have gone home, the drill starts behind that neighbour's wall (the usual scene).
// A scene drives its car itself (the car is out of the service and "asleep": it answers nobody).
import { DOOR_CLOSE_MS, DOOR_OPEN_MS, EXIT_MS, Sim, spawn } from "../simulation/engine";
import { getLang } from "../i18n";
import { isBedtime } from "./bedtime";

export type EggSceneId = "winda" | "wiertla";
export const EGG_ORDER: EggSceneId[] = ["winda", "wiertla"];
/** 1: Adaś, 2: his neighbour of "winda", 3: his second neighbour */
export type EggMan = 1 | 2 | 3;

/** a bubble: who speaks, in which recording (public/sounds/easteregg/<clip>.mp3), from when to when in it, and the words */
export interface EggCaption {
    who: EggMan;
    clip: string;
    at: number;
    ms: number;
    text: string;
    /** not said aloud: he only thinks it (a cloud instead of a bubble, his head does not move) */
    thought?: boolean;
}

export const WINDA_LINES: EggCaption[] = [
    { who: 1, clip: "winda-adas-1", at: 0, ms: 2900, text: "No wsiada pan czy nie? Na co pan czeka? Okrętu się pan spodziewałeś?" },
    { who: 2, clip: "winda-sasiad", at: 0, ms: 1500, text: "Na górę jedzie?" },
    { who: 1, clip: "winda-adas-2", at: 0, ms: 2000, text: "A gdzie ma jechać? W bok?" }
];
/** the recordings of "wiertla", one after another, and their lengths */
export const WIERTLA_CLIPS: { clip: string; ms: number }[] = [
    { clip: "wiertla-adas", ms: 10900 },
    { clip: "wiertla-sasiad2", ms: 7950 }
];
// (the long sentence of Adaś goes over four bubbles, so that they stay readable)
export const WIERTLA_LINES: EggCaption[] = [
    { who: 1, thought: true, clip: "wiertla-adas", at: 0, ms: 3400, text: "13 lat temu w mieszkaniu pode mną zamieszkał jakiś kretyn," },
    { who: 1, thought: true, clip: "wiertla-adas", at: 3500, ms: 2200, text: "zatrudniony gdzieś podobno jako aktor," },
    { who: 1, thought: true, clip: "wiertla-adas", at: 5720, ms: 3040, text: "który codziennie od przyjścia z roboty przez resztę dnia i część nocy" },
    { who: 1, thought: true, clip: "wiertla-adas", at: 8760, ms: 1900, text: "wierci dziury w ścianach i suficie." },
    { who: 3, clip: "wiertla-sasiad2", at: 0, ms: 3700, text: "Dzisiaj przychodzą do mnie koledzy z wiertłami udarowymi." },
    { who: 3, clip: "wiertla-sasiad2", at: 5900, ms: 1800, text: "Będziemy razem borować dziury." }
];
/** a breath between the two recordings */
const CLIP_GAP_MS = 500;
export const WIERTLA_TALK_MS = WIERTLA_CLIPS.reduce((n, c) => n + c.ms + CLIP_GAP_MS, 0);
/** the slowest the car of "wiertla" may crawl: the building must be tall enough for the ride to last as long as the talk */
const SLOWEST_MS_PER_FLOOR = 4000;
/** the floor of the second neighbour, the lowest that is high enough for the whole talk (Adaś lives one above) */
export const WIERTLA_LOW = Math.max(2, Math.ceil(WIERTLA_TALK_MS / SLOWEST_MS_PER_FLOOR));
/** how many floors (with the ground floor) a scene needs */
export const eggFloors = (id: EggSceneId): number => (id === "winda" ? 3 : WIERTLA_LOW + 2);
/** the side of the building the two of "wiertla" live on */
export const WIERTLA_HOME: "left" | "right" = "right";

/** the bubble stays a moment after the voice */
export const EGG_LINGER_MS = 1100;
export const EGG_LAB_LABEL: { [id in EggSceneId]: string } = { winda: "Scenka: winda w górę (easter egg)", wiertla: "Scenka: wiertła (easter egg)" };
const BOARD_EGG_MS = 1000;
const MS_PER_FLOOR = 900;

export type EggStage =
    | "walk" | "fetch" | "come" | "enter" | "shut" // both scenes: he calls the car, it comes, he gets in
    | "ride" | "open" | "line1" | "board" | "line2" | "line3" | "close" | "up" // winda
    | "talk" | "first" | "off" | "shut2" | "next" // wiertla
    | "arrive" | "leave";

export interface EggState {
    scene: EggSceneId;
    stage: EggStage;
    /** time in this stage */
    ms: number;
    car: number;
    /** where the current ride began */
    start: number;
    p1: number;
    p2: number;
}

const OFF_ALL = "lift-egg-off-all";
const OFF_KEY: { [id in EggSceneId]: string } = { winda: "lift-egg-off", wiertla: "lift-egg-off-wiertla" };
const read = (key: string): boolean => {
    try {
        return window.localStorage.getItem(key) === "1";
    } catch (e) {
        return false;
    }
};
const write = (key: string, off: boolean) => {
    try {
        window.localStorage.setItem(key, off ? "1" : "0");
    } catch (e) {
        // private mode: the choice just is not kept
    }
};
/** the player has turned them all off (the catalog, the tab of the easter eggs) */
export const eggsAllOff = (): boolean => read(OFF_ALL);
export const setEggsAllOff = (off: boolean) => write(OFF_ALL, off);
/** ...or this one */
export const eggOff = (id: EggSceneId): boolean => read(OFF_KEY[id]);
export const setEggOff = (id: EggSceneId, off: boolean) => write(OFF_KEY[id], off);

/** there are such scenes here at all (the lab plays them even when they are turned off) */
export const eggPossible = (): boolean => getLang() === "pl" && !isBedtime();
export const eggAllowed = (id: EggSceneId): boolean => eggPossible() && !eggsAllOff() && !eggOff(id);
/** the scene whose turn it is: the first of the queue that has not played in this run and is not turned off */
export const nextEgg = (done: EggSceneId[]): EggSceneId | undefined => EGG_ORDER.find(id => done.indexOf(id) < 0 && eggAllowed(id));

/** what sounds now: the recording, how far into it, and the bubble (null: silence) */
export const eggSaying = (e: EggState): { clip: string; ms: number; line: EggCaption; index: number } | null => {
    if (e.scene === "winda") {
        const i = e.stage === "line1" ? 0 : e.stage === "line2" ? 1 : e.stage === "line3" ? 2 : -1;
        return i < 0 ? null : { clip: WINDA_LINES[i].clip, ms: e.ms, line: WINDA_LINES[i], index: i };
    }
    if (e.stage !== "talk") {
        return null;
    }
    let from = 0;
    for (const c of WIERTLA_CLIPS) {
        const ms = e.ms - from;
        // (the last bubble lingers as those of the first scene do)
        const tail = c === WIERTLA_CLIPS[WIERTLA_CLIPS.length - 1] ? EGG_LINGER_MS : 0;
        if (ms >= 0 && ms < c.ms + CLIP_GAP_MS + tail) {
            let index = -1;
            WIERTLA_LINES.forEach((l, i) => {
                if (l.clip === c.clip && ms >= l.at) {
                    index = i;
                }
            });
            return index < 0 ? null : { clip: c.clip, ms, line: WIERTLA_LINES[index], index };
        }
        from += c.ms + CLIP_GAP_MS;
    }
    return null;
};
/** who is speaking now (the voice sounds, not only the bubble lingers): the man, or 0 */
export const eggTalker = (e: EggState): EggMan | 0 => {
    const s = eggSaying(e);
    return s && !s.line.thought && s.ms < s.line.at + s.line.ms ? s.line.who : 0;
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
    sim.eggDrill = undefined;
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

/** begin a scene, if it can be played now (an empty building, tall enough, a free car); false: not now */
export const startEgg = (sim: Sim, scene: EggSceneId, lab = false): boolean => {
    if (!(lab ? eggPossible() : eggAllowed(scene)) || sim.egg || sim.floors < eggFloors(scene) || sim.alarmMs > 0 || sim.powerMs > 0 || sim.passengers.length || (sim.later || []).length || sim.leak || sim.drill) {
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
    sim.egg = { scene, stage: "walk", ms: 0, car: car.id, start: car.pos, p1: -1, p2: -1 };
    return true;
};

/** one of the men: he walks in, never gets impatient and is never counted */
const man = (sim: Sim, from: number, to: number, who: EggMan, side: "left" | "right", exitSide: "left" | "right") => {
    const id = sim.nextId;
    const egg = sim.egg!;
    sim.egg = undefined; // (the door is shut to everybody else while the scene lasts: see spawn)
    spawn(sim, from, to, 1);
    sim.egg = egg;
    const p = sim.passengers.find(q => q.id === id)!;
    p.role = "egg" + who;
    p.patienceMs = 1e12;
    p.phoneAt = -1;
    p.hopper = false;
    p.side = side;
    p.exitSide = exitSide;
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
    if (!car || sim.alarmMs > 0 || sim.powerMs > 0 || sim.floors < eggFloors(e.scene)) {
        sim.passengers = sim.passengers.filter(p => p.id !== e.p1 && p.id !== e.p2);
        release(sim);
        return;
    }
    const talking = e.scene === "wiertla";
    if (e.p1 < 0) {
        // they come in from the street (or, on the first floor, from the flat) before any car moves: the car comes only when called
        const a = talking ? man(sim, 0, WIERTLA_LOW + 1, 1, "left", WIERTLA_HOME) : man(sim, 0, sim.floors - 1, 1, "left", "left");
        const b = talking ? man(sim, 0, WIERTLA_LOW, 3, "right", WIERTLA_HOME) : man(sim, 1, sim.floors - 1, 2, "right", "right");
        e.p1 = a.id;
        e.p2 = b.id;
        return;
    }
    const p1 = sim.passengers.find(p => p.id === e.p1);
    const p2 = sim.passengers.find(p => p.id === e.p2);
    const next = (stage: EggStage) => {
        e.stage = stage;
        e.ms = 0;
        e.start = car.pos;
    };
    /** the car glides to a floor (in `ms`, or at its usual pace); true when it is there */
    const drive = (to: number, ms = rideMs(e, to)): boolean => {
        const k = Math.min(1, e.ms / ms);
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
    /** into the car: the first takes the left end, the second the right one */
    const board = (p: typeof p1, second: boolean) => {
        if (p) {
            p.state = "boarding";
            p.carId = car.id;
            p.slot = second ? 2 : 0;
            p.place = p.slot;
            p.ord = second ? 1 : 0;
            p.timer = BOARD_EGG_MS;
        }
    };
    /** out of the car and home */
    const leave = (p: typeof p1) => {
        if (p) {
            p.state = "exiting";
            p.timer = EXIT_MS;
        }
    };
    e.ms += dt;
    switch (e.stage) {
        case "walk":
            // at the doors: now they call the car
            if (p1 && p1.arriveMs <= 0 && p2 && p2.arriveMs <= 0) {
                next("fetch");
            }
            break;
        case "fetch":
            if (drive(0)) {
                next("come");
            }
            break;
        case "come":
            if (doors("opening", DOOR_OPEN_MS)) {
                board(p1, false);
                if (talking) {
                    board(p2, true);
                }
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
                next(talking ? "talk" : "ride");
            }
            break;
        case "ride":
            if (drive(1)) {
                next("open");
            }
            break;
        case "open":
            if (doors("opening", DOOR_OPEN_MS)) {
                next("line1");
            }
            break;
        case "line1":
            if (e.ms >= WINDA_LINES[0].ms + EGG_LINGER_MS) {
                board(p2, true);
                next("board");
            }
            break;
        case "board":
            if (e.ms >= BOARD_EGG_MS + 200) {
                next("line2");
            }
            break;
        case "line2":
            if (e.ms >= WINDA_LINES[1].ms + EGG_LINGER_MS) {
                next("line3");
            }
            break;
        case "line3":
            if (e.ms >= WINDA_LINES[2].ms + EGG_LINGER_MS) {
                next("close");
            }
            break;
        case "close":
            if (doors("closing", DOOR_CLOSE_MS)) {
                next("up");
            }
            break;
        case "up":
            if (drive(sim.floors - 1)) {
                next("arrive");
            }
            break;
        case "talk":
            // the ride lasts as long as the talk
            if (drive(WIERTLA_LOW, WIERTLA_TALK_MS + EGG_LINGER_MS)) {
                next("first");
            }
            break;
        case "first":
            if (doors("opening", DOOR_OPEN_MS)) {
                leave(p2);
                next("off");
            }
            break;
        case "off":
            if (e.ms >= 1500) {
                next("shut2");
            }
            break;
        case "shut2":
            if (doors("closing", DOOR_CLOSE_MS)) {
                next("next");
            }
            break;
        case "next":
            if (drive(WIERTLA_LOW + 1)) {
                next("arrive");
            }
            break;
        case "arrive":
            if (doors("opening", DOOR_OPEN_MS)) {
                leave(p1);
                if (!talking) {
                    leave(p2);
                }
                next("leave");
            }
            break;
        case "leave":
            // "winda" gives the car back as they walk off; after "wiertla" the drill waits until both have gone home
            if (talking ? !p1 && !p2 : e.ms >= 1500) {
                if (talking) {
                    sim.eggDrill = { floor: WIERTLA_LOW, side: WIERTLA_HOME };
                }
                release(sim);
            }
            break;
    }
};
