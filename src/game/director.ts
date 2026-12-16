import { Level, LEVELS } from "./levels";
import { Kind } from "../simulation/engine";
import { flowAt, isNight, hourAt, newArrival, DIFFICULTIES, setEndlessPay, ENDLESS_PAY } from "./game";
import { EventId, RunPlan } from "./runplan";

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
export const LONG_PAY = 0.85;

// the difficulties of the long game (tuned with the bots, see BALANCE_STUDY.md): Hard is what Normal used to be,
// Normal is a little kinder (a first-time player has to be able to get through the first floors)
export const LONG_NORMAL = { crowd: 0.98, patience: 1.02, loss: 0.96, coins: 1.02 };
export const LONG_HARD = { crowd: 1, patience: 1, loss: 1, coins: 1 };

const PAY_ORIGINAL = ENDLESS_PAY;
const HARD_ORIGINAL = { ...DIFFICULTIES.hard };
const NORMAL_ORIGINAL = { ...DIFFICULTIES.normal };

/** the long game has its own pay and its own Hard; the old levels get theirs back */
export const setLongRules = (on: boolean) => {
    setEndlessPay(on ? LONG_PAY : PAY_ORIGINAL);
    Object.assign(DIFFICULTIES.hard, on ? LONG_HARD : HARD_ORIGINAL);
    Object.assign(DIFFICULTIES.normal, on ? LONG_NORMAL : NORMAL_ORIGINAL);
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

// the first minutes are gentler: the crowd grows to its full size over the first two and a half minutes
const WARM_UP_S = 150;
const RUSH = 1.7;
const QUIET = 0.8;
const NIGHT = 0.3; // 23:00-5:00 of the clock on the wall

/**
 * groups of people per minute: it grows with the size of the building, and a little
 * inside every era (the new floors fill up), then it stays where it is (the last era is the plateau)
 */
export const crowdLong = (timeS: number): number => {
    const i = eraIndexAt(timeS);
    const era = ERAS[i];
    const within = i === ERAS.length - 1 && timeS >= RUN_S ? 1 : (timeS % ERA_S) / ERA_S;
    const rhythm = isNight(hourAt(timeS)) ? NIGHT : flowAt(timeS) === "day" ? QUIET : RUSH;
    const warmUp = Math.min(1, 0.45 + (0.55 * timeS) / WARM_UP_S);
    return era.floors * era.perFloor * (0.85 + 0.3 * within) * rhythm * warmUp;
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
    plan: RunPlan; // the plan of this run (seed)
    eventIdx: number; // how many of the planned events have already been handed out
}

export interface DayPlan {
    arrival: { from: number; to: number; count: number } | null;
    vip: { from: number; to: number } | null;
    special: Kind | null;
    guest: "elder" | "tour" | null; // the guests that are new in this run: they come in the era the plan says
    kid: boolean;
    breakdown: boolean;
    double: boolean; // the breakdown takes a second car with it
    alarm: boolean;
    event: EventId | null; // a special event of the plan
}

export const planTick = (s: DayState, rnd: () => number): DayPlan => {
    const { t, tickMs } = s;
    const level = levelAt(t);
    const era = eraAt(t);
    const calm = t < OPENING_S;
    const plan: DayPlan = { arrival: null, vip: null, special: null, guest: null, kid: false, breakdown: false, double: false, alarm: false, event: null };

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
    const ei = eraIndexAt(t);
    if (!calm && rnd() < tickMs / 55000) {
        plan.guest = ei >= s.plan.elderEra && (ei < s.plan.tourEra || rnd() < 0.5) ? "elder" : ei >= s.plan.tourEra ? "tour" : null;
    }
    plan.double = plan.breakdown && ei >= 2 && rnd() < 0.3;
    const next = s.plan.events[s.eventIdx];
    if (next && t >= next.t && !s.alarmActive) {
        plan.event = next.id;
    }
    plan.alarm = era.alarms && !s.alarmActive && t > 60 && t - s.lastAlarmAt > 240 && rnd() < tickMs / 220000;
    return plan;
};
