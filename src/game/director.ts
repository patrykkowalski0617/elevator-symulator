import { alarmRelief, toolReady } from "./tools";
import { Level, LEVELS } from "./levels";
import { Kind } from "../simulation/engine";
import { flowAt, isNight, hourAt, newArrival, ARRIVAL_RATE, DIFFICULTIES, setEndlessPay, ENDLESS_PAY } from "./game";
import { EventId, GROWTH_AT, RunPlan } from "./runplan";
import { isWeekend, weekdayAt } from "./clock";
import { BORED_BELOW } from "./attention";
import { PaceState, HOLD_ABOVE, canStart, noted, paceLoad, pickVaried, rate, started } from "./pacing";

// The director of the one long game (see DESIGN_LONG_GAME.md): it decides, from the
// time of the run alone, how big the building is, how many people come and which
// things may happen. Pure functions: the simulation and the bots use the same ones.

export const ERA_S = 360; // one era: six minutes

export interface Era {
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
    { perFloor: 3.0, vip: 0, specials: ["wheelchair", "stroller"], kids: false, breakdowns: false, alarms: false },
    { perFloor: 4.08, vip: 60, specials: ["wheelchair", "stroller"], kids: false, breakdowns: true, alarms: false },
    { perFloor: 4.43, vip: 45, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true },
    { perFloor: 4.48, vip: 40, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true },
    { perFloor: 4.15, vip: 35, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }
];

/**
 * The tower grows by ONE floor at these seconds of the run: the first after 4 minutes, then the gaps lengthen by 12 s each time, up to 5 minutes
 * between the last two (4:00, 4:12, 4:24, 4:36, 4:48, 5:00). Every new floor brings a choice of a perk: the longer the run, the more visits at the shop.
 */
export const FLOORS_START = 5;
export { GROWTH_AT };
// A new floor waits for what must be finished first (an alarm, a power cut, a broken car, a quarrel, the caretaker at the window): it is late by
// growthLate[i] seconds, at most GROWTH_WAIT_S. Nothing that blocks it starts in the last GROWTH_QUIET_S seconds before the time (the user).
export const GROWTH_WAIT_S = 45;
export const GROWTH_QUIET_S = 30;
export const growthLate: number[] = GROWTH_AT.map(() => 0);
export const resetGrowth = () => growthLate.fill(0);
export const growthAt = (timeS: number): number => GROWTH_AT.filter((at, i) => timeS >= at + growthLate[i]).length; // 0 = the first five floors
/** call each beat with whether something that must finish is going on: pushes the next floor back (up to GROWTH_WAIT_S) */
export const deferGrowth = (timeS: number, busy: boolean, built: number): void => {
    // built = how many floors the tower has grown by already; the next one is due at GROWTH_AT[built]
    if (busy && built < GROWTH_AT.length && timeS >= GROWTH_AT[built] && timeS - GROWTH_AT[built] < GROWTH_WAIT_S) {
        growthLate[built] = timeS - GROWTH_AT[built] + 1.5;
    }
};
/** is a new floor due within the next GROWTH_QUIET_S seconds? (then nothing that blocks it may start) */
export const nearGrowth = (timeS: number): boolean => GROWTH_AT.some((at, i) => timeS > at + growthLate[i] - GROWTH_QUIET_S && timeS < at + growthLate[i]);
export const floorsAt = (timeS: number): number => FLOORS_START + growthAt(timeS);

export const RUN_S = ERAS.length * ERA_S; // the whole run: thirty minutes

// what every delivery pays in the long game (tuned with the bots: the whole shop is bought after 20-25 minutes)
export const LONG_PAY = 0.85;

// the difficulties of the long game (tuned with the bots, see BALANCE_STUDY.md): Hard is what Normal used to be,
// Normal is a little kinder (a first-time player has to be able to get through the first floors)
// the values of the last studies (g9/g10 in BALANCE_STUDY.md): warmth is how much a good delivery warms the bar
export const LONG_NORMAL = { crowd: 1.0, patience: 0.3, loss: 1.3, warmth: 0.75, coins: 1.0 };
export const LONG_EASY = { crowd: 0.7, patience: 0.27, loss: 1.2, warmth: 0.8, coins: 1.0 }; // Easy is for the story and the secrets: few guests, a quiet tower, time to look around
export const LONG_HARD = { crowd: 1.25, patience: 0.34, loss: 1.3, warmth: 0.68, coins: 1.0 };

const PAY_ORIGINAL = ENDLESS_PAY;
const HARD_ORIGINAL = { ...DIFFICULTIES.hard };
const NORMAL_ORIGINAL = { ...DIFFICULTIES.normal };
const EASY_ORIGINAL = { ...DIFFICULTIES.easy };

/** the long game has its own pay and its own Hard; the old levels get theirs back */
export const setLongRules = (on: boolean) => {
    setEndlessPay(on ? LONG_PAY : PAY_ORIGINAL);
    Object.assign(DIFFICULTIES.hard, on ? LONG_HARD : HARD_ORIGINAL);
    Object.assign(DIFFICULTIES.normal, on ? LONG_NORMAL : NORMAL_ORIGINAL);
    Object.assign(DIFFICULTIES.easy, on ? LONG_EASY : EASY_ORIGINAL);
};

// the test lab can set the number of floors by hand (null: the building grows by itself as always)
export const labFloors = { value: null as number | null };

export const eraIndexAt = (timeS: number) => Math.max(0, Math.min(ERAS.length - 1, Math.floor(timeS / ERA_S) || 0));
export const eraAt = (timeS: number): Era => ERAS[eraIndexAt(timeS)];

/** the level the engine sees now: the building as it is at this moment */
export const levelAt = (timeS: number): Level => ({
    ...LEVELS[LEVELS.length - 1],
    id: "endless",
    floors: labFloors.value === null ? floorsAt(timeS) : labFloors.value,
});

// the first minutes are gentler: the crowd grows to its full size over the first two and a half minutes
const WARM_UP_S = 150;
const RUSH = 1.8;
const QUIET = 0.7;
const NIGHT = 0.08; // 1:00-5:00 of the clock on the wall

/**
 * The tension director: the bar of satisfaction is the dramaturgy. While the tenants are content (a green bar) the building asks
 * more of you: more people come. In the yellow it pushes only a little, carefully, and in the red it eases, so that a bad moment
 * can be survived and the bar never sits at the top for the whole run. A multiplier on the arrivals, from 0.7 to 1.3.
 * (the studies switch it off with `tension.on = false` to see the building without it)
 */
export const tension = { on: true }; // the studies are tuned with it on (BALANCE_STUDY.md); LONG_NOTENSION=1 switches it off there
// the thermostat is an invisible lever (see the detectability in the study): only this share of its push is used, the characters (tools.ts) do the rest
export const TENSION_SHARE = 0.2;
const TENSION_RAMP_S = 420; // the push of the green builds up over the first seven minutes: the first era is gentler
export const tensionAt = (sat: number, t: number = TENSION_RAMP_S): number => {
    const raw = tensionRaw(sat);
    return raw > 1 ? 1 + (raw - 1) * TENSION_SHARE * Math.min(1, 0.25 + (0.75 * t) / TENSION_RAMP_S) : raw;
};
const tensionRaw = (sat: number): number =>
    !tension.on
        ? 1
        : sat >= 85
        ? 1.3
        : sat >= 60
        ? 1.12 + (0.18 * (sat - 60)) / 25 // green: the push grows with the contentment
        : sat >= 30
        ? 1 + (0.12 * (sat - 30)) / 30 // yellow: a careful push
        : sat >= 15
        ? 0.8 + (0.2 * (sat - 15)) / 15 // red: it eases
        : 0.7;

/**
 * The quiet help: the patience of the people who arrive now follows the bar. A building in trouble gets guests who wait a little longer
 * (up to +12%), a building where all is well gets guests a little less patient (down to -5%). Nobody sees it: it is a few seconds of a wait.
 * Stronger on Easy, weaker on Hard; it only shapes new arrivals, and it never reaches below the base or above 1.12 x strength.
 */
export const MERCY_STRENGTH = { easy: 1.5, normal: 1, hard: 0.5 } as { [diff: string]: number };
export const mercy = { on: false }; // the quiet help of the patience is gone: only the kinder start (earlyEase) is left
/**
 * THE BAR AND THE CHARACTERS. The difficulty is not changed by secret rules but by characters whom the game calls when the story needs them (the user: "drama
 * with the plot, not with hidden cheats"): the old man who says "no rush" and the jokes lift the bar when it is low, the dog, the latecomer, the smelly
 * guest and the quarrel dent it when it is too green (barLift, barBite, the weights of the surprises in curiosities.ts). The one rule left on the bar itself
 * is the man in the bowler hat: while he is about, the complaints weigh half as much again.
 */
export const SCRUTINY_LOSS = 1.5;
export const SCRUTINY_S = 40;
export const senseAt = (t: number, scrutinyUntil: number): { loss: number; warmth: number } => ({ loss: t < scrutinyUntil ? SCRUTINY_LOSS : 1, warmth: 1 });

/** the first minutes are kinder: new guests are up to 50% more patient at the start of the run, down to the usual after EARLY_EASE_S seconds
 *  (the first era of the bots: the bar 59-63 against a target of 70, though the lobbies were nearly empty and the guests simply left too quickly) */
export const EARLY_EASE_S = 600;
export const earlyEase = (t: number): number => 1 + 0.6 * Math.max(0, 1 - t / EARLY_EASE_S);
export const mercyAt = (sat: number, diff: string, t: number = EARLY_EASE_S): number => {
    if (!mercy.on) {
        return earlyEase(t);
    }
    const k = MERCY_STRENGTH[diff] ?? 1;
    const d = sat < 30 ? 0.12 * Math.min(1, (30 - sat) / 30 + 0.35) : sat < 60 ? (0.04 * (60 - sat)) / 30 : sat >= 85 ? -0.05 * Math.min(1, (sat - 85) / 15 + 0.4) : 0;
    return (1 + d * k) * earlyEase(t);
};

/**
 * groups of people per minute: it grows with the size of the building, and a little
 * inside every era (the new floors fill up), then it stays where it is (the last era is the plateau)
 */
/**
 * The rhythm of the week (from life: the run is a whole week, Monday to Sunday). On weekdays two rushes (the commute), on Friday the evening is a
 * bit heavier. At the weekend nobody hurries to work: no morning rush, a steady midday (shopping, visits, walks) and a softer evening.
 */
export const WEEK = { on: true };
export const rhythmAt = (timeS: number): number => {
    const hour = hourAt(timeS);
    if (isNight(hour)) {
        return NIGHT;
    }
    const flow = flowAt(timeS);
    if (!WEEK.on) {
        return flow === "day" ? QUIET : RUSH;
    }
    if (isWeekend(timeS)) {
        return flow === "morning" ? QUIET * 0.8 : hour >= 10 && hour < 14 ? 1.2 : flow === "evening" ? RUSH * 0.65 : QUIET * 1.15;
    }
    return flow === "day" ? QUIET : weekdayAt(timeS) === 4 && flow === "evening" ? RUSH * 1.15 : RUSH;
};

/**
 * Waves on top of the clock: the crowd is never the same for long (two slow swells of 53 and 97 seconds that never line up, so the lobbies fill up and
 * empty out; the user: "the crowding is big most of the time, it could be more varied"). The mean over a long time is 1.
 */
export const WAVE = { on: true, depth: 1.4 };
export const waveAt = (timeS: number): number =>
    !WAVE.on ? 1 : Math.max(0.3, 1 + WAVE.depth * (0.4 * Math.sin((2 * Math.PI * timeS) / 53) + 0.3 * Math.sin((2 * Math.PI * timeS) / 97 + 1.3)));
export const crowdLong = (timeS: number): number => {
    const i = eraIndexAt(timeS);
    const era = ERAS[i];
    const within = i === ERAS.length - 1 && timeS >= RUN_S ? 1 : (timeS % ERA_S) / ERA_S;
    const rhythm = rhythmAt(timeS);
    const warmUp = Math.min(1, 0.45 + (0.55 * timeS) / WARM_UP_S);
    return floorsAt(timeS) * era.perFloor * (0.85 + 0.3 * within) * rhythm * warmUp * waveAt(timeS);
};

// ---- what happens in one tick -------------------------------------------------------------
// The game (Game.tsx) and the bots (longstudy.ts) both ask this one function, so that they play by the same rules.

/** a car that opens its doors lets a latecomer sprint to it with this chance (never in the calm opening) */
export const BORED_BOOST = 2.5;
/**
 * The valve of the building: when many people already wait in the lobbies, fewer new ones arrive. The limit is for the whole building (not per floor).
 * Up to SOFT people nothing changes; beyond that the arrivals thin out and stop at twice SOFT. The easier the level, the lower the limit
 * (the user, Easy, 8 floors, 14:50: about ten people on every floor).
 */
/** Easy is for the story and the scenes: no crowds there, the valve closes much earlier (the user: "remember, Easy is for the story, no crowds") */
export const VALVE = { on: true, base: 20, perCrowd: 20, easy: 16 };
export const softOf = (crowd: number): number => (crowd <= 0.8 ? VALVE.easy : VALVE.base + VALVE.perCrowd * (crowd - 0.8));
export const crowdValve = (waiting: number, crowd: number): number => {
    if (!VALVE.on) {
        return 1;
    }
    const soft = softOf(crowd);
    return Math.max(0, Math.min(1, 2 - waiting / soft));
};
/** A latecomer sprints for a car that opens its doors; a bar that is too green brings more of them, and they are in such a hurry that they have hardly any patience
 *  (a story-reason for a dent in the bar instead of a secret rule) */
export const latecomerChance = (timeS: number, sat: number = 70): number => (timeS > OPENING_S ? 0.28 * (sat >= 85 ? 2.2 : sat >= 75 ? 1.5 : 1) : 0);

/** A bar that is too low brings the old man who says "no rush": the people next to him calm down (the quiet cheat of the mercy becomes a character). */
export const LIFT_BELOW = 55;
export const LIFT_GAP_S = 50;
export const barLift = (sat: number, t: number, lastAt: number, tickMs: number, rnd: () => number): boolean =>
    t > OPENING_S && sat < LIFT_BELOW && toolReady("oldman", lastAt, t) && rnd() < tickMs / 8000;

/** A bar that sits at the top for too long brings the dog walker: the dog barks and the people next to it give up. The game chooses the moment. */
export const BITE_ABOVE = 85;
export const BITE_GAP_S = 90;
export const barBite = (sat: number, t: number, lastAt: number, tickMs: number, rnd: () => number): boolean =>
    t > OPENING_S && sat >= BITE_ABOVE && toolReady("dogwalker", lastAt, t) && rnd() < tickMs / 20000;

export interface DayState {
    t: number; // seconds of the run
    tickMs: number;
    crowd: number; // the multiplier of the difficulty
    sat?: number; // the satisfaction of the tenants now (0-100): the tension director reads it
    waiting?: number; // how many people stand in the lobbies now: new arrivals thin out when the lobbies are full (crowdValve)
    broken: boolean; // a car is already out of service
    alarmActive: boolean;
    lastAlarmAt: number; // seconds of the run, -9999 = never
    maintenance: number; // level of the maintenance contract
    plan: RunPlan; // the plan of this run (seed)
    eventIdx: number; // how many of the planned events have already been handed out
    powerReady?: boolean; // a car is moving with riders: the power cut waits for this (undefined: no waiting, as in the bots)
    pace?: PaceState; // the memory of the pacer (pacing.ts); without it the dice are thrown every tick
}

export interface DayPlan {
    arrival: { from: number; to: number; count: number } | null;
    vip: { from: number; to: number } | null;
    special: Kind | null;
    guest: "elder" | "tour" | null; // the guests that are new in this run: they come in the era the plan says
    kid: boolean;
    breakdown: boolean;
    alarm: boolean;
    event: EventId | null; // a special event of the plan
}

// the fire alarm and the power cut are the two building-wide emergencies: they keep at least this far apart (the user saw them back to back)
export const APART_S = 150;

export const planTick = (s: DayState, rnd: () => number): DayPlan => {
    const { t, tickMs } = s;
    const level = levelAt(t);
    const era = eraAt(t);
    const calm = t < OPENING_S;
    const plan: DayPlan = { arrival: null, vip: null, special: null, guest: null, kid: false, breakdown: false, alarm: false, event: null };

    if (t < 0.6 || rnd() < ((crowdLong(t) * s.crowd * ARRIVAL_RATE * crowdValve(s.waiting === undefined ? 0 : s.waiting, s.crowd) * tensionAt(s.sat === undefined ? 70 : s.sat, t)) / 60000) * tickMs) {
        plan.arrival = newArrival(level, rnd, t);
    }
    // the pacer (pacing.ts) decides when a notable guest may start and which one: irregular gaps, variety, and the attention of the player
    const pace = s.pace;
    const mult = pace ? rate(pace, t) : 1;
    const go = (kind: string) => !pace || canStart(pace, kind, t, rnd);
    const mark = (kind: string) => pace && started(pace, kind, t, rnd);
    // When the player has nothing to look at (the attention is below BORED_BELOW), the building asks for something: the things that need a hand
    // (a VIP, a breakdown, an alarm) come up to 2.5 times more often. The user, on the 8th floor: "nothing to do, the elevators send themselves, boring".
    const bored = !!pace && t > OPENING_S && paceLoad(pace, t) < BORED_BELOW ? BORED_BOOST : 1;
    // never a third of a kind in a row (the pacer varies the specials by itself; the VIPs have only this rule)
    const third = (kind: string) => !!pace && pace.history.length >= 2 && pace.history.slice(-2).every(k => k === kind);
    if (!calm && era.vip && rnd() < (tickMs / (era.vip * 1000)) * mult * bored && !third("vip") && go("vip")) {
        const a = newArrival(level, rnd);
        plan.vip = { from: a.from, to: a.to };
        mark("vip");
    }
    // between the rush hours there are more guests with their own needs
    if (!calm && rnd() < (tickMs / (flowAt(t) === "day" ? 19000 : 38000)) * mult) {
        const kind = (pace ? pickVaried(pace, era.specials, t, rnd) : era.specials[Math.floor(rnd() * era.specials.length)]) as Kind;
        if (go(kind)) {
            plan.special = kind;
            mark(kind);
        }
    }
    if (!calm && era.kids && rnd() < (tickMs / 70000) * mult && go("kid") && (!pace || pace.history[pace.history.length - 1] !== "kid")) {
        plan.kid = true;
        mark("kid");
    }
    plan.breakdown = !calm && !nearGrowth(t) && era.breakdowns && !s.broken && rnd() < (tickMs * bored) / (75000 * (1 + 0.5 * s.maintenance)) && (!pace || paceLoad(pace, t) < HOLD_ABOVE + 1);
    const ei = eraIndexAt(t);
    if (!calm && rnd() < (tickMs / 55000) * mult) {
        const kinds = [] as string[];
        if (ei >= s.plan.elderEra) {
            kinds.push("elder");
        }
        if (ei >= s.plan.tourEra) {
            kinds.push("tour");
        }
        if (kinds.length) {
            const kind = pace ? pickVaried(pace, kinds, t, rnd) : kinds[kinds.length > 1 && rnd() < 0.5 ? 0 : kinds.length - 1];
            if (go(kind)) {
                plan.guest = kind as "elder" | "tour";
                mark(kind);
            }
        }
    }
    if (pace && plan.breakdown) {
        noted(pace, "breakdown", t);
    }
    const next = s.plan.events[s.eventIdx];
    // a planned event waits (up to 30 s) while the player has more than enough to do
    if (next && t >= next.t && !s.alarmActive && !(next.id === "power" && nearGrowth(t)) && !(next.id === "power" && (t - s.lastAlarmAt < APART_S || s.powerReady === false)) && (!pace || paceLoad(pace, t) < HOLD_ABOVE || t > next.t + 30)) {
        plan.event = next.id;
        if (pace) {
            noted(pace, next.id, t);
        }
    }
    plan.alarm = era.alarms && !nearGrowth(t) && !s.alarmActive && t > 60 && !s.plan.events.some(e => e.id === "power" && Math.abs(e.t - t) < APART_S) && toolReady("alarm", s.lastAlarmAt, t) && rnd() < (tickMs * bored * alarmRelief(s.waiting === undefined ? 0 : s.waiting, softOf(s.crowd), s.sat === undefined ? 70 : s.sat)) / 150000 && (!pace || paceLoad(pace, t) < HOLD_ABOVE || alarmRelief(s.waiting === undefined ? 0 : s.waiting, softOf(s.crowd), s.sat === undefined ? 70 : s.sat) > 1);
    if (pace && plan.alarm) {
        noted(pace, "alarm", t);
    }
    return plan;
};
