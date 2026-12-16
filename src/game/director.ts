import { Level, LEVELS } from "./levels";
import { Kind } from "../simulation/engine";
import { flowAt, newArrival, DIFFICULTIES, setEndlessPay, ENDLESS_PAY } from "./game";

// The director of the one long game (see DESIGN_LONG_GAME.md): it decides, from the
// time of the run alone, how big the building is, how many people come and which
// things may happen. Pure functions: the simulation and the bots use the same ones.

export const ERA_S = 360; // one era: six minutes

export interface Era {
    floors: number;
    perFloor: number; // groups of people per minute for every floor
    vip: number; // seconds between VIPs, 0 = none
    specials: ("wheelchair" | "stroller" | "cart")[];
    kids: boolean;
    breakdowns: boolean;
    alarms: boolean;
}

// the first ninety seconds of every run are the same and calm: nothing but ordinary people
export const OPENING_S = 90;

export const ERAS: Era[] = [
    { floors: 5, perFloor: 3.26, vip: 0, specials: ["wheelchair", "stroller"], kids: false, breakdowns: false, alarms: false },
    { floors: 7, perFloor: 3.53, vip: 60, specials: ["wheelchair", "stroller"], kids: false, breakdowns: true, alarms: false },
    { floors: 9, perFloor: 3.77, vip: 45, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: false },
    { floors: 11, perFloor: 3.91, vip: 40, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true },
    { floors: 13, perFloor: 4, vip: 35, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }
];

export const RUN_S = ERAS.length * ERA_S; // the whole run: thirty minutes

// what every delivery pays in the long game (tuned with the bots: the whole shop is bought after 20-25 minutes)
export const LONG_PAY = 0.75;

// the hard difficulty of the long game is gentler than the old one: the old multipliers together made it impossible
export const LONG_HARD = { crowd: 1.05, patience: 1, loss: 1.1, coins: 0.95 };

const PAY_ORIGINAL = ENDLESS_PAY;
const HARD_ORIGINAL = { ...DIFFICULTIES.hard };

/** the long game has its own pay and its own Hard; the old levels get theirs back */
export const setLongRules = (on: boolean) => {
    setEndlessPay(on ? LONG_PAY : PAY_ORIGINAL);
    Object.assign(DIFFICULTIES.hard, on ? LONG_HARD : HARD_ORIGINAL);
};

export const eraIndexAt = (timeS: number) => Math.min(ERAS.length - 1, Math.floor(timeS / ERA_S));
export const eraAt = (timeS: number): Era => ERAS[eraIndexAt(timeS)];

/** the level the engine sees now: the building as it is at this moment */
export const levelAt = (timeS: number): Level => ({
    ...LEVELS[LEVELS.length - 1],
    id: "endless",
    name: "The Long Day",
    blurb: "One day in a tower that keeps growing: it starts with five floors and ends with thirteen.",
    tip: "Cheer up whoever is about to give up, buy upgrades when you can, and keep up: the building grows every six minutes.",
    floors: eraAt(timeS).floors,
});

const RUSH = 1.7;
const QUIET = 0.8;

/**
 * groups of people per minute: it grows with the size of the building, and a little
 * inside every era (the new floors fill up), then it stays where it is (the last era is the plateau)
 */
export const crowdLong = (timeS: number): number => {
    const i = eraIndexAt(timeS);
    const era = ERAS[i];
    const within = i === ERAS.length - 1 && timeS >= RUN_S ? 1 : (timeS % ERA_S) / ERA_S;
    const rhythm = flowAt(timeS) === "day" ? QUIET : RUSH;
    return era.floors * era.perFloor * (0.85 + 0.3 * within) * rhythm;
};

// ---- what happens in one tick -------------------------------------------------------------
// The game (Game.tsx) and the bots (longstudy.ts) both ask this one function, so that they play by the same rules.

/** a car that opens its doors lets a latecomer sprint to it with this chance (never in the calm opening) */
export const latecomerChance = (timeS: number): number => (timeS > OPENING_S ? 0.28 : 0);

export interface DayState {
    t: number; // seconds of the run
    tickMs: number;
    crowd: number; // the multiplier of the difficulty
    broken: boolean; // a car is already out of service
    alarmActive: boolean;
    lastAlarmAt: number; // seconds of the run, -9999 = never
    maintenance: number; // level of the maintenance contract
}

export interface DayPlan {
    arrival: { from: number; to: number; count: number } | null;
    vip: { from: number; to: number } | null;
    special: Kind | null;
    kid: boolean;
    breakdown: boolean;
    alarm: boolean;
}

export const planTick = (s: DayState, rnd: () => number): DayPlan => {
    const { t, tickMs } = s;
    const level = levelAt(t);
    const era = eraAt(t);
    const calm = t < OPENING_S;
    const plan: DayPlan = { arrival: null, vip: null, special: null, kid: false, breakdown: false, alarm: false };

    if (t < 0.6 || rnd() < ((crowdLong(t) * s.crowd) / 60000) * tickMs) {
        plan.arrival = newArrival(level, rnd, t);
    }
    if (!calm && era.vip && rnd() < tickMs / (era.vip * 1000)) {
        const a = newArrival(level, rnd);
        plan.vip = { from: a.from, to: a.to };
    }
    // between the rush hours there are more guests with their own needs
    if (!calm && rnd() < tickMs / (flowAt(t) === "day" ? 19000 : 38000)) {
        plan.special = era.specials[Math.floor(rnd() * era.specials.length)];
    }
    plan.kid = !calm && era.kids && rnd() < tickMs / 70000;
    plan.breakdown = !calm && era.breakdowns && !s.broken && rnd() < tickMs / (75000 * (1 + 0.5 * s.maintenance));
    plan.alarm = era.alarms && !s.alarmActive && t > 60 && t - s.lastAlarmAt > 240 && rnd() < tickMs / 220000;
    return plan;
};
