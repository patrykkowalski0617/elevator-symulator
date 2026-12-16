// The attention of the player is a budget. Everything that happens in the game is an EVENT that asks for some of it:
// a new guest, a purchase, a dialog, an alarm, a breakdown. The game should always have something going on, but never
// too much at once: the player's perception has to keep up, and should be surprised regularly (see BALANCE_STUDY.md).
//
// Every kind of event has a weight (how many units of attention it asks for at its peak) and a span (how many seconds
// it keeps asking: the demand fades out linearly). The load at any moment is the sum of what is still asked.
// The bots measure this load through a whole run; the target is a band, not a number:
//   below BORED_BELOW      the player is bored (nothing to look at)
//   BAND_FROM .. BAND_TO   the pleasant zone: busy, but everything can be followed
//   above OVERLOAD_ABOVE   too much at once

// what the attention goes to: getting to know the world (characters, things, surprises) or avoiding defeat.
// Easy is for the world, Hard is for survival, Normal is in between.
export type Side = "world" | "survival";
const SURVIVAL = ["giveup_near", "crowd", "breakdown", "breakdown_double", "alarm", "power", "heat", "express_stops"];
export const sideOf = (kind: string): Side => (SURVIVAL.includes(kind) ? "survival" : "world");

export interface AttentionKind {
    w: number; // attention units at the moment it happens
    span: number; // seconds until it no longer asks for anything
    what: string;
}

export const ATTENTION: { [kind: string]: AttentionKind } = {
    // guests
    guest_new: { w: 1.2, span: 10, what: "a kind of guest the player has not met before (elder, tour group, ...)" },
    guest_special: { w: 0.8, span: 12, what: "a wheelchair, a pram or a trolley: it needs the right car" },
    vip: { w: 1.0, span: 25, what: "a VIP, until delivered" },
    kid: { w: 1.0, span: 15, what: "the kid pressing the buttons" },
    giveup_near: { w: 0.5, span: 6, what: "a guest who is about to give up (cheer, send a car)" },
    crowd: { w: 0.5, span: 8, what: "four or more people on one floor" },
    // things that go wrong
    breakdown: { w: 2.0, span: 30, what: "a broken car that wants an engineer" },
    breakdown_double: { w: 3.0, span: 35, what: "two broken cars" },
    alarm: { w: 2.5, span: 20, what: "the fire alarm" },
    power: { w: 2.0, span: 18, what: "a power cut: stuck riders, nothing moves" },
    heat: { w: 1.0, span: 15, what: "a heat wave: shorter patience" },
    // planned events
    moving: { w: 2.0, span: 25, what: "moving day: three trolleys" },
    party: { w: 1.5, span: 25, what: "an office party: a crowd going to one floor" },
    delegation: { w: 2.5, span: 25, what: "a VIP delegation: three crowns at once" },
    // the shop and the building
    unlock: { w: 0.6, span: 8, what: "something new on the shelf of the shop" },
    afford: { w: 0.8, span: 12, what: "the player can afford something and has to decide" },
    purchase: { w: 0.5, span: 6, what: "the flash and the new thing in the building" },
    express_stops: { w: 0.4, span: 10, what: "an express stop that is worth switching" },
    pick: { w: 3.0, span: 15, what: "the dialog with the choice of one of three perks" },
    growth: { w: 1.5, span: 10, what: "the building grows by two floors" },
    milestone: { w: 1.0, span: 8, what: "the message that everything is reached" }
};

export const BORED_BELOW = 1.0;
export const BAND_TO = 4.5;
export const OVERLOAD_ABOVE = 6.0;

export interface AttentionEvent {
    t: number; // seconds of the run
    kind: string;
    n?: number; // how many of them at once (default 1)
}

/** the load at the moment t: what the events of the last seconds still ask for */
export const loadAt = (events: AttentionEvent[], from: number, t: number, side?: Side): number => {
    let sum = 0;
    for (let i = from; i < events.length; i++) {
        const e = events[i];
        if (e.t > t) {
            break;
        }
        const k = ATTENTION[e.kind];
        if (!k || (side && sideOf(e.kind) !== side)) {
            continue;
        }
        const left = 1 - (t - e.t) / k.span;
        if (left > 0) {
            sum += k.w * (e.n || 1) * left;
        }
    }
    return sum;
};

export interface AttentionSummary {
    mean: number;
    bored: number; // % of the time below BORED_BELOW
    band: number; // % of the time in the pleasant zone
    over: number; // % of the time above OVERLOAD_ABOVE
    maxBored: number; // the longest stretch (s) below BORED_BELOW after the first minute
    byEra: number[]; // the mean load in every era
    world: number; // the mean load of discovery: characters, things, surprises
    surv: number; // the mean load of survival: guests about to give up, breakdowns, alarms
    worldGap: number; // the longest stretch (s) after the first minute with next to nothing new to discover
}

/** samples: the load once per tick (every tickS seconds, from t = 0) */
export const summarize = (samples: number[], tickS: number, eraS: number, eras: number, worldSamples: number[] = [], survSamples: number[] = []): AttentionSummary => {
    let bored = 0;
    let band = 0;
    let over = 0;
    let run = 0;
    let maxBored = 0;
    let sum = 0;
    const era: number[] = new Array(eras).fill(0);
    const eraN: number[] = new Array(eras).fill(0);
    samples.forEach((l, i) => {
        const t = i * tickS;
        sum += l;
        const e = Math.min(eras - 1, Math.floor(t / eraS));
        era[e] += l;
        eraN[e]++;
        if (l < BORED_BELOW) {
            bored++;
            if (t >= 60) {
                run += tickS;
                maxBored = Math.max(maxBored, run);
            }
        } else {
            run = 0;
            if (l <= BAND_TO) {
                band++;
            }
        }
        if (l > OVERLOAD_ABOVE) {
            over++;
        }
    });
    const n = Math.max(1, samples.length);
    const avg = (a: number[]) => Math.round((10 * a.reduce((x, y) => x + y, 0)) / Math.max(1, a.length)) / 10;
    let wRun = 0;
    let worldGap = 0;
    worldSamples.forEach((l, i) => {
        if (i * tickS < 60) {
            return;
        }
        wRun = l < 0.3 ? wRun + tickS : 0;
        worldGap = Math.max(worldGap, wRun);
    });
    return {
        world: avg(worldSamples),
        surv: avg(survSamples),
        worldGap: Math.round(worldGap),
        mean: Math.round((10 * sum) / n) / 10,
        bored: Math.round((100 * bored) / n),
        band: Math.round((100 * band) / n),
        over: Math.round((100 * over) / n),
        maxBored: Math.round(maxBored),
        byEra: era.map((s, i) => Math.round((10 * s) / Math.max(1, eraN[i])) / 10)
    };
};
