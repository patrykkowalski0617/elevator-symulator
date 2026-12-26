import { toolReady } from "./tools";
import { Level, LEVELS } from "./levels";
import { Kind } from "../simulation/engine";
import { admitDemand, refThroughput, DRAIN_WALK_S } from "./throughput";
import { secondsToHush, isLateNight } from "./clock";
import { offHours } from "./hours";
import { isHushed, flowAt, isNight, hourAt, newArrival, ARRIVAL_RATE, DIFFICULTIES, setEndlessPay, ENDLESS_PAY } from "./game";
import { EventId, GROWTH_AT, RunPlan } from "./runplan";
import { isWeekend, weekdayAt } from "./clock";
import { BORED_BELOW } from "./attention";
import { DAY_S, WEEK_END_S, dayIndexAt } from "./week";
import { PaceState, HOLD_ABOVE, canStart, noted, paceLoad, pickVaried, rate, started } from "./pacing";

// The director of the one long game (see DESIGN_LONG_GAME.md): it decides, from the
// time of the run alone, how big the building is, how many people come and which
// things may happen. Pure functions: the simulation and the bots use the same ones.

export const ERA_S = DAY_S; // one era is one day of the week (week.ts): a day is a level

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

// What every day of the week brings (a day is a level, week.ts): Monday teaches, every next day adds one thing, Friday evening is the peak of the
// week, the weekend has no morning rush (rhythmAt) and Sunday evening is the finale.
export const ERAS: Era[] = [
    { perFloor: 3.0, vip: 0, specials: ["wheelchair", "stroller"], kids: false, breakdowns: false, alarms: false }, // Monday: the basics
    { perFloor: 3.8, vip: 60, specials: ["wheelchair", "stroller"], kids: false, breakdowns: true, alarms: false }, // Tuesday: VIPs and breakdowns
    { perFloor: 4.1, vip: 50, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: false }, // Wednesday: carts and kids
    { perFloor: 4.3, vip: 45, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }, // Thursday: the fire alarm
    { perFloor: 4.45, vip: 40, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }, // Friday: the heaviest evening
    { perFloor: 4.3, vip: 40, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }, // Saturday
    { perFloor: 4.3, vip: 35, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true } // Sunday: the finale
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

export const RUN_S = WEEK_END_S; // the whole run: one week, won on Sunday night (week.ts)

// what every delivery pays in the long game (tuned with the bots: the whole shop is bought after 20-25 minutes)
export const LONG_PAY = 0.85;

// the difficulties of the long game (tuned with the bots, see BALANCE_STUDY.md): Hard is what Normal used to be,
// Normal is a little kinder (a first-time player has to be able to get through the first floors)
// the values of the last studies (g9/g10 in BALANCE_STUDY.md): warmth is how much a good delivery warms the bar
export const LONG_NORMAL = { crowd: 1.1, patience: 0.38, loss: 1.25, warmth: 0.77, coins: 1.3 };
export const LONG_EASY = { crowd: 0.7, patience: 0.4, loss: 1.1, warmth: 0.8, coins: 1.3 }; // Easy is for the story and the secrets: few guests, a quiet tower, time to look around
export const LONG_HARD = { crowd: 1.35, patience: 0.36, loss: 1.3, warmth: 0.75, coins: 1.3 };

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
const NIGHT = 0.15; // 4:00-5:00 of the clock on the wall: the first early birds
const LATE = 0.5; // 22:00-24:00: the city is still awake
const SMALL_HOURS = 0.3; // 0:00-2:00: people come home from a party, a late shift, the cinema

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
    if (isLateNight(hour)) {
        return hour >= 22 ? LATE : SMALL_HOURS;
    }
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

/**
 * THE BAR AND THE CHARACTERS. The difficulty is not changed by secret rules but by characters whom the game calls when the story needs them (the user: "drama
 * with the plot, not with hidden cheats"): the old man who says "no rush" and the jokes lift the bar when it is low, the dog, the latecomer, the smelly
 * guest and the quarrel dent it when it is too green (barLift, barBite, the weights of the surprises in curiosities.ts). The one rule left on the bar itself
 * is the man in the bowler hat: while he is about, the complaints weigh half as much again.
 */
export const SCRUTINY_LOSS = 1.5;
export const SCRUTINY_S = 40;
export const senseAt = (t: number, scrutinyUntil: number): { loss: number; warmth: number } => ({ loss: t < scrutinyUntil ? SCRUTINY_LOSS : 1, warmth: 1 });

/** the lobbies are crowded beyond this many waiting people (the reference of the alarm relief, no longer a valve on the arrivals) */
export const softOf = (crowd: number): number => (crowd <= 0.8 ? 16 : 20 + 20 * (crowd - 0.8));

/** the most people who wait on one floor before the next one is sent elsewhere (the lobby, where everybody starts, may be fuller) */
export const FLOOR_CAP = 3;
export const LOBBY_CAP = 6;
export const floorHasRoom = (waiting: number[] | undefined, floor: number): boolean => !waiting || (waiting[floor] || 0) < (floor === 0 ? LOBBY_CAP : FLOOR_CAP);

export const BORED_BOOST = 2.5;
/** A latecomer sprints for a car that opens its doors: an everyday thing, as often whatever the bar says (no rubber band, GAME_PROFILE.md);
 *  never in the empty night or just before it (he is somebody new coming in, and the night needs an empty building) */
export const latecomerChance = (timeS: number): number => (timeS > OPENING_S && secondsToHush(timeS) > DRAIN_WALK_S ? 0.33 : 0);

/** The old man who says "no rush" (the people next to him calm down): a regular of the house, now and then, whatever the bar says. */
export const oldManDue = (t: number, lastAt: number, tickMs: number, rnd: () => number): boolean => t > OPENING_S && !offHours("oldman", hourAt(t)) && toolReady("oldman", lastAt, t) && rnd() < tickMs / 40000;

export interface DayState {
    t: number; // seconds of the run
    tickMs: number;
    crowd: number; // the multiplier of the difficulty
    sat?: number; // the satisfaction of the tenants now (the alarm relief reads it)
    waiting?: number; // how many people stand in the lobbies now (the alarm relief reads it)
    people?: number; // everybody who is in the building now (sim.passengers): the throughput governor reads it
    floorWaiting?: number[]; // how many people wait on every floor now: no floor gets more than FLOOR_CAP of them
    mu?: number; // the throughput of the building now, people per minute (throughput.ts); without it nothing is thinned (the tests)
    broken: boolean; // a car is already out of service
    gentle?: boolean; // Bedtime (bedtime.ts): no fire alarm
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
/** a car breaks down about this often (ms, without the maintenance contract): a rare thing, once or twice a day, not every minute */
export const BREAKDOWN_MS = 150000;

export const planTick = (s: DayState, rnd: () => number): DayPlan => {
    const { t, tickMs } = s;
    const level = levelAt(t);
    const era = eraAt(t);
    const calm = t < OPENING_S;
    const plan: DayPlan = { arrival: null, vip: null, special: null, guest: null, kid: false, breakdown: false, alarm: false, event: null };

    // the empty night: nobody new comes while the hush is on (and before it the throughput lets in only whoever the cars can still carry away in time)
    if (!calm && isHushed(hourAt(t))) {
        plan.breakdown = false;
        return plan;
    }
    // THE THROUGHPUT (throughput.ts): one more person comes in only when the cars can serve him; this is the only rule that thins the arrivals
    const toHush = secondsToHush(t);
    // the demand comes from the building a sensible manager has today (refThroughput), not from the player's own: a player who built better than that
    // has shorter queues, one who fell behind has longer ones (his own cars are only a safety cap and the measure of the night)
    const muRef = refThroughput(dayIndexAt(t), level.floors);
    const room = (count = 1): boolean => s.people === undefined || s.mu === undefined || admitDemand(s.people, muRef, s.mu, toHush, count);
    if (t < 0.6 || rnd() < ((crowdLong(t) * s.crowd * ARRIVAL_RATE) / 60000) * tickMs) {
        plan.arrival = newArrival(level, rnd, t);
        if (t >= 0.6 && (!room(plan.arrival.count) || !floorHasRoom(s.floorWaiting, plan.arrival.from))) {
            plan.arrival = null;
        }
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
    // late in the evening the guests (a VIP, a cart, a kid, a tour) come only while the cars can still carry them away before the empty night: they are
    // people coming in too (a cart left waiting at 2:00 kept the building from emptying)
    const guestRoom = toHush >= 60 || room(1);
    // everybody keeps the hours of a real person (hours.ts): no stroller at one in the morning, no removal van at midnight
    const hour = hourAt(t);
    const awake = (id: string) => !offHours(id, hour);
    if (!calm && guestRoom && awake("vip") && era.vip && rnd() < (tickMs / (era.vip * 1000)) * mult * bored && !third("vip") && go("vip")) {
        const a = newArrival(level, rnd);
        plan.vip = { from: a.from, to: a.to };
        mark("vip");
    }
    // between the rush hours there are more guests with their own needs
    if (!calm && guestRoom && rnd() < (tickMs / (flowAt(t) === "day" ? 19000 : 38000)) * mult) {
        const specials = era.specials.filter(awake);
        const kind = (!specials.length ? null : pace ? pickVaried(pace, specials, t, rnd) : specials[Math.floor(rnd() * specials.length)]) as Kind | null;
        if (kind && go(kind)) {
            plan.special = kind;
            mark(kind);
        }
    }
    if (!calm && guestRoom && awake("kid") && era.kids && rnd() < (tickMs / 70000) * mult && go("kid") && (!pace || pace.history[pace.history.length - 1] !== "kid")) {
        plan.kid = true;
        mark("kid");
    }
    plan.breakdown = !calm && toHush > 45 && !nearGrowth(t) && era.breakdowns && !s.broken && rnd() < (tickMs * bored) / (BREAKDOWN_MS * (1 + 0.5 * s.maintenance)) && (!pace || paceLoad(pace, t) < HOLD_ABOVE + 1);
    const ei = eraIndexAt(t);
    if (!calm && guestRoom && rnd() < (tickMs / 55000) * mult) {
        const kinds = [] as string[];
        if (ei >= s.plan.elderEra && awake("elder")) {
            kinds.push("elder");
        }
        if (ei >= s.plan.tourEra && awake("tour")) {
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
    if (next && t >= next.t && toHush > 45 && !s.alarmActive && !(next.id === "power" && nearGrowth(t)) && !(next.id === "power" && (t - s.lastAlarmAt < APART_S || s.powerReady === false)) && (!pace || paceLoad(pace, t) < HOLD_ABOVE || t > next.t + 30)) {
        plan.event = next.id;
        if (pace) {
            noted(pace, next.id, t);
        }
    }
    plan.alarm = !s.gentle && era.alarms && toHush > 45 && !nearGrowth(t) && !s.alarmActive && t > 60 && !s.plan.events.some(e => e.id === "power" && Math.abs(e.t - t) < APART_S) && toolReady("alarm", s.lastAlarmAt, t) && rnd() < (tickMs * bored) / 150000 && (!pace || paceLoad(pace, t) < HOLD_ABOVE);
    if (pace && plan.alarm) {
        noted(pace, "alarm", t);
    }
    // the people the pacer sent are people of the building too: they come in only when the cars can serve them
    if (!room()) {
        plan.vip = null;
        plan.special = null;
        plan.guest = null;
        plan.kid = false;
    }
    return plan;
};
