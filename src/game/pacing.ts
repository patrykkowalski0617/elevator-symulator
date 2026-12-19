import { AttentionEvent, BAND_TO, BORED_BELOW, loadAt } from "./attention";

// The pacing of the surprises. What the game hands out (a wheelchair, a stroller, an elder, a VIP, a kid, a breakdown, a planned
// event) is not left to dice that are thrown every tick: dice make clumps (three wheelchairs in a minute, then nothing for
// five). The pacer keeps a memory of what was handed out and decides with it:
//   - the gaps are irregular but never tiny: the same kind of guest has a minimum gap of its own (with a random stretch), any two
//     notable guests are at least a few seconds apart, and now and then there is a longer breath on purpose;
//   - the variety: the next special guest is drawn with weights, the kind that has just come is nearly out of the draw and
//     whatever has not been seen for long gets a boost (never wheelchair, wheelchair, wheelchair);
//   - the attention of the player is a budget (attention.ts): when what is already going on asks for much, the rate of new things
//     drops to zero; when nothing has asked for anything for a while, the rate goes up and the next thing comes sooner.

export interface PaceState {
    recent: AttentionEvent[]; // what was handed out lately, with the weights of attention.ts
    lastAt: { [kind: string]: number }; // when each kind came last (seconds of the run)
    history: string[]; // the last few notable guests, newest last
    next: number; // the earliest time for the next notable guest
}

export const newPace = (): PaceState => ({ recent: [], lastAt: {}, history: [], next: 0 });

// the shortest gap between two guests of the same kind, in seconds (it is stretched by a random 0.8 to 1.4)
export const SAME_GAP: { [kind: string]: number } = {
    wheelchair: 55,
    stroller: 55,
    cart: 70,
    kid: 80,
    elder: 90,
    tour: 100,
    vip: 35
};
// the gap between any two notable guests: from..to seconds
export const ANY_GAP_FROM = 6;
export const ANY_GAP_TO = 14;
// one time in this many the breath after a guest is a long one (15 to 40 s more)
export const LONG_BREATH = 0.15;
// above this load of attention nothing new is started; below BOOST_BELOW the rate goes up
export const HOLD_ABOVE = BAND_TO;
export const BOOST_BELOW = 1.6;
// a long quiet stretch pulls the next thing forward
export const QUIET_S = 25;
// the dice are thrown less often than before the pacer (it removes the clumps), so every throw is worth more
export const BASE_BOOST = 2.4;

// how a guest is counted in the attention model
const ATT_KIND: { [kind: string]: string } = {
    wheelchair: "guest_special",
    stroller: "guest_special",
    cart: "guest_special",
    elder: "guest_special",
    tour: "guest_special"
};
export const attentionKind = (kind: string): string => ATT_KIND[kind] || kind;

/** the load of attention at this moment, from what the pacer handed out (older things are forgotten) */
export const paceLoad = (pace: PaceState, t: number): number => {
    while (pace.recent.length && pace.recent[0].t < t - 40) {
        pace.recent.shift();
    }
    return loadAt(pace.recent, 0, t);
};

/** what to multiply the chance of a new thing with: 0 while the player has enough to do, more when there is nothing going on */
export const rate = (pace: PaceState, t: number): number => {
    const load = paceLoad(pace, t);
    if (load >= HOLD_ABOVE) {
        return 0;
    }
    return BASE_BOOST * shape(load, pace, t);
};

const shape = (load: number, pace: PaceState, t: number): number => {
    if (load < BORED_BELOW || (load < BOOST_BELOW && t - (pace.history.length ? Math.max(...Object.values(pace.lastAt)) : 0) > QUIET_S)) {
        return 1.8;
    }
    if (load < BOOST_BELOW) {
        return 1.25;
    }
    // from the boost line down to nothing at the hold line
    return Math.max(0.1, 1 - (0.75 * (load - BOOST_BELOW)) / (HOLD_ABOVE - BOOST_BELOW));
};

/** may a guest of this kind start now? (the minimum gaps: the same kind, and any kind) */
export const canStart = (pace: PaceState, kind: string, t: number, rnd: () => number): boolean => {
    if (t < pace.next) {
        return false;
    }
    const last = pace.lastAt[kind];
    return last === undefined || t - last >= (SAME_GAP[kind] || 40) * (0.8 + 0.6 * rnd());
};

/** which of these kinds comes next: the one that has just been is almost out, the ones of the last three are less likely, the long forgotten more */
export const pickVaried = (pace: PaceState, kinds: string[], t: number, rnd: () => number): string => {
    const h = pace.history;
    const weights = kinds.map(k => {
        let w = 1;
        if (h[h.length - 1] === k) {
            w *= 0.03;
        } else if (h.slice(-3).includes(k)) {
            w *= 0.35;
        }
        const last = pace.lastAt[k];
        if (last === undefined || t - last > 150) {
            w *= 1.6;
        }
        return w;
    });
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < kinds.length; i++) {
        r -= weights[i];
        if (r <= 0) {
            return kinds[i];
        }
    }
    return kinds[kinds.length - 1];
};

/** write down that something notable has been handed out */
export const started = (pace: PaceState, kind: string, t: number, rnd: () => number, n = 1) => {
    pace.recent.push({ t, kind: attentionKind(kind), n });
    pace.lastAt[kind] = t;
    pace.history.push(kind);
    if (pace.history.length > 6) {
        pace.history.shift();
    }
    pace.next = t + ANY_GAP_FROM + rnd() * (ANY_GAP_TO - ANY_GAP_FROM) + (rnd() < LONG_BREATH ? 15 + rnd() * 25 : 0);
};

/** things that are not guests (a breakdown, an alarm, an event) only count for the load, they do not move the next guest */
export const noted = (pace: PaceState, kind: string, t: number, n = 1) => {
    pace.recent.push({ t, kind: attentionKind(kind), n });
};
