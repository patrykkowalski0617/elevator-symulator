// The plan of one run. Every run has a seed; the seed decides what the day brings and in
// which order: when the shop opens its shelves, which of the new guests come first, when
// the special events happen and which three perks are offered at every new floor.
// The first ninety seconds are the same for everybody. Same seed, same plan.
// Pure functions, no randomness besides the seed: the game and the bots read the same plan.

import { hourAt } from "./clock";
import { UPGRADES } from "./game";
import { DAY_S, nightAt } from "./week";

export const OPENING = 90; // seconds that are never touched by the plan
/** the seconds of the run when the tower grows by one floor (the director builds the floors from it): a new shelf of the shop opens at every one of them */
export const LEVEL_STEP_S = 60; // the levels of one upgrade come at least this far apart
export const SHELF_AFTER_S = 5; // the new shelf appears this long after the new floor
/** the tower grows in the NIGHT (week.ts): at 01:00 of Monday ... Saturday night, while the building is empty; Sunday night ends the week */
export const GROWTH_AT = [0, 1, 2, 3, 4, 5].map(nightAt);
const ERA = DAY_S; // a day is a level (week.ts): the same as ERA_S of the director (it imports this file, not the other way round)

/** a small deterministic random generator */
export const rngFor = (seed: number) => {
    let s = (Math.floor(Math.abs(seed)) % 4294967296) || 1;
    return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
};

const shuffled = <T,>(items: T[], rnd: () => number): T[] => {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

// ---- perks: three are offered at every new floor, you take one ---------------------------

export interface Pick {
    id: string;
    name: string;
    desc: string;
    icon: string;
}

export const PICKS: Pick[] = [
    { id: "patient", icon: "⏳", name: "Patient tenants", desc: "Everybody waits 12% longer before getting grumpy." },
    { id: "rent", icon: "💵", name: "Higher rent", desc: "Ka-ching! Every ride pays 15% more." },
    { id: "kind", icon: "🕊", name: "Forgiving building", desc: "A lost guest hurts the satisfaction 15% less." },
    { id: "doors", icon: "🚪", name: "Greased doors", desc: "Hop in, hop out: people get in and out 10% faster." },
    { id: "dispatch", icon: "📟", name: "Direct line", desc: "Send a car twice as often." },
    { id: "calm", icon: "🎶", name: "Soundproofing", desc: "Missed cars and teasing bother people 20% less." },
    { id: "hold", icon: "✋", name: "Gentle door sensor", desc: "A held door stays open 50% longer." }
];

export interface Mods {
    patience: number;
    pay: number;
    loss: number;
    boardScale: number;
    prioCd: number;
    calm: number;
    hold: number;
}

export const NO_MODS: Mods = { patience: 1, pay: 1, loss: 1, boardScale: 1, prioCd: 1, calm: 1, hold: 1 };

/** what the picks of a run add up to */
export const modsOf = (picks: string[]): Mods => {
    const m = { ...NO_MODS };
    picks.forEach(id => {
        if (id === "patient") m.patience *= 1.12;
        if (id === "rent") m.pay *= 1.15;
        if (id === "kind") m.loss *= 0.85;
        if (id === "doors") m.boardScale *= 0.9;
        if (id === "dispatch") m.prioCd *= 0.5;
        if (id === "calm") m.calm *= 0.8;
        if (id === "hold") m.hold *= 1.5;
    });
    return m;
};

// ---- special events ----------------------------------------------------------------------

export type EventId = "moving" | "tenants" | "party" | "delegation" | "heat" | "power";

// the first era in which an event may happen
const POWER_GAP_S = 900; // a power cut is a once-or-twice-a-week thing
const EVENT_FROM: { [id in EventId]: number } = { moving: 0, tenants: 0, party: 0, heat: 0, delegation: 1, power: 3 }; // the day (week.ts) an event may come from

// The hours of the clock (hourAt) when each event may be planned, so that the day tells a story: nobody moves house or brings
// investors at three in the morning, a house-warming is an evening thing. The ends leave room for the pacer, which may hold an
// event back up to 30 seconds (three hours of the clock). A power cut does not care about the time.
export const EVENT_HOURS: { [id in EventId]: [number, number] } = {
    moving: [7, 18],
    tenants: [7, 18],
    party: [17, 22], // an evening thing, over before the night closes the day
    delegation: [8, 15],
    heat: [9, 16],
    power: [0, 24]
};
export const fitsHour = (id: EventId, hour: number): boolean => {
    const [from, to] = EVENT_HOURS[id];
    return (hour >= from && hour < to) || (to > 24 && hour < to - 24);
};

export interface ScheduledEvent {
    t: number; // seconds of the run
    id: EventId;
}

// ---- the shelves of the shop ------------------------------------------------------------

/** shop items that are on the shelf from the very start */
export const FROM_START = ["car", "doors", "coffee", "music"];
const LATER = ["sensor", "indicator", "maintenance", "engineer", "parking", "vipkey", "express", "speed", "dispatcher", "concierge", "service"];

export interface RunPlan {
    seed: number;
    unlock: { [shopId: string]: number }; // second of the run when an item appears in the shop
    picks: string[][]; // the three offered at every new floor (index 0 = the first growth, see GROWTH_AT in the director)
    events: ScheduledEvent[];
    elderEra: number; // the era when the elders start to come
    tourEra: number; // the era when the tour groups start to come
    /** when every level of every upgrade comes to the shop (seconds): the shelves of one building level hold the same number of things */
    levelAt: { [id: string]: number[] };
}

export const makeRunPlan = (seed: number): RunPlan => {
    const rnd = rngFor(seed * 7919 + 13);
    // The shelves of the shop: every new floor brings something new to the cart (one shelf opens a few seconds AFTER the tower grows, never in the same second as the growth), and the
    // slots between them are filled too. The maintenance contract and the engineer come early (breakdowns start with the second era). The express
    // car, the fast drives, the dispatcher and the service elevator need money and cars: they come in the last four slots, never at the start.
    const unlock: { [id: string]: number } = {};
    FROM_START.forEach(id => (unlock[id] = 0));
    // The order matters where an item needs something to be there (the user's other instance measured: only 13% of the runs had a sensible order):
    // the cheap indicator and sensor go in the early slots in a drawn order; the VIP key comes with the first VIPs (era 1), group control when there are
    // two cars, the concierge in era 2; the drives first among the heavy ones, then the service lift and the express car in a drawn order, the dispatcher
    // last. The last slot (g5, about 27 min) is for single-level items only: the next level of a drive or an express car would open after the end of the run.
    const [g0, g1, g2, g3, g4, g5] = GROWTH_AT.map(at => at + SHELF_AFTER_S + Math.round(rnd() * 3));
    // Every new shelf opens in the night (the shop is visited at the night closing of a day, week.ts), never in the middle of a rush:
    // Monday night the VIP key (VIPs come from Tuesday), the maintenance contract (breakdowns come from Tuesday) and one cheap item; Tuesday night the
    // group control and the remote monitoring; Wednesday night the concierge and the other cheap item; Thursday night the drives; Friday night the
    // service lift and the express car; Saturday night the dispatcher.
    const cheap = shuffled(["indicator", "sensor"], rnd);
    unlock[cheap[0]] = g0;
    unlock.vipkey = g0;
    unlock.maintenance = g0;
    unlock.parking = g1;
    unlock.engineer = g1;
    unlock[cheap[1]] = g2;
    unlock.concierge = g2;
    unlock.speed = g3;
    unlock.service = g4;
    unlock.express = g4;
    unlock.dispatcher = g5;
    const picks: string[][] = [];
    for (let e = 1; e < 7; e++) {
        picks.push(shuffled(PICKS.map(p => p.id), rnd).slice(0, 3));
    }
    // an event about every two and a half minutes, in a drawn order, and none is repeated before all have come
    const events: ScheduledEvent[] = [];
    let t = 200 + rnd() * 40;
    let deck: EventId[] = [];
    let guard = 0;
    let lastPower = -Infinity;
    while (t < 5400 && guard++ < 3000) {
        const era = Math.floor(t / ERA);
        if (!deck.length) {
            deck = shuffled(Object.keys(EVENT_FROM) as EventId[], rnd);
        }
        // a power cut is a rare thing: never twice within twelve minutes, even though it is in the deck
        t = Math.round(t); // whole seconds, so that the hour checked is the hour of the event
        const hour = hourAt(t);
        const ok = (id: EventId) => EVENT_FROM[id] <= era && fitsHour(id, hour) && !(id === "power" && t - lastPower < POWER_GAP_S);
        let id: EventId | undefined = deck.find(ok);
        if (id) {
            deck.splice(deck.indexOf(id), 1);
        } else {
            // nothing left in the deck fits this hour: the kind that fits and has come least often so far (the deck keeps the rest
            // for their own time of day); at night nothing fits, and the event waits for the morning
            const fit = (Object.keys(EVENT_FROM) as EventId[]).filter(ok);
            if (!fit.length) {
                t += 10;
                continue;
            }
            const times = (k: EventId) => events.filter(e => e.id === k).length;
            id = fit.reduce((best, k) => (times(k) < times(best) ? k : best), fit[Math.floor(rnd() * fit.length)]);
        }
        lastPower = id === "power" ? t : lastPower;
        events.push({ t, id });
        t += 130 + rnd() * 50;
    }
    // EVERY LEVEL of every upgrade has a time of its own, and the levels are spread evenly over the building levels (a new floor opens
    // a new shelf): the shop is never empty while there is money, and what is on the shelf can always be bought (only the price and the
    // coins decide, no timer on a button). The levels of one upgrade come one after the other, never more than one at once.
    const slots = [0, g0, g1, g2, g3, g4, g5];
    const slotOf = (tt: number) => slots.reduce((b, st, i) => (tt >= st ? i : b), 0);
    const counts = slots.map(() => 0);
    const levelAt: { [id: string]: number[] } = {};
    const when = (slot: number) => (slot === 0 ? 0 : slots[slot] + Math.round(rnd() * 3));
    const ids = Object.keys(unlock);
    const slotsOfItem: { [id: string]: number[] } = {};
    ids.forEach(id => {
        const sl = slotOf(unlock[id]);
        slotsOfItem[id] = [sl];
        counts[sl]++;
    });
    const maxLevels = Math.max(...UPGRADES.map(u => u.prices.length));
    for (let k = 2; k <= maxLevels; k++) {
        shuffled(ids, rnd).forEach(id => {
            const up = UPGRADES.find(u => u.id === id);
            if (!up || up.prices.length < k) {
                return;
            }
            const prev = slotsOfItem[id][k - 2];
            // the extra cars come early: the express car and the service elevator need them
            let lo = id === "car" ? Math.max(k - 1, prev) : prev;
            lo = Math.min(lo, slots.length - 1);
            let best = lo;
            for (let i = lo; id !== "car" && i < slots.length; i++) {
                if (counts[i] < counts[best]) {
                    best = i;
                }
            }
            slotsOfItem[id][k - 1] = best;
            counts[best]++;
        });
    }
    ids.forEach(id => {
        const at: number[] = [];
        slotsOfItem[id].forEach((sl, i) => at.push(i === 0 ? unlock[id] : Math.max(when(sl), at[i - 1] + LEVEL_STEP_S)));
        levelAt[id] = at;
    });
    return {
        seed,
        unlock,
        levelAt,
        picks,
        events,
        elderEra: Math.floor(rnd() * 2),
        tourEra: 1 + Math.floor(rnd() * 3)
    };
};

/** every level after the first of an upgrade (not the cars) comes to the shop LEVEL_STEP_S later than the one before: a rich player meets the lower
 *  levels one by one. It is the shelf that decides, not a timer on the button: the next level is simply not in the shop yet. */
export const isOpen = (plan: RunPlan, up: { id: string; prices: number[] }, have: number, timeS: number): boolean => {
    const at = plan.levelAt?.[up.id]?.[Math.min(have, up.prices.length - 1)];
    return at === undefined ? isUnlocked(plan, up.id, timeS) : timeS >= at;
};

export const isUnlocked = (plan: RunPlan, id: string, timeS: number): boolean => {
    const at = plan.unlock[id];
    return at === undefined || timeS >= at;
};

/** the era (0-based) a new pick belongs to: picks are offered when era 1, 2, 3 and 4 begin */
export const pickEra = (timeS: number): number => Math.floor(timeS / ERA);

/** a fresh random seed that is easy to read out and type: six digits */
export const newSeed = (): number => 100000 + Math.floor(Math.random() * 900000);

/** the seed typed in the menu, or null when it is not a number */
export const parseSeed = (text: string): number | null => {
    const n = Number(text.trim());
    return /^\d{1,9}$/.test(text.trim()) && n > 0 ? n : null;
};
