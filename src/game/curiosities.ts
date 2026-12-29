import { bowlerOnRound } from "./bowler";
import { plantLobbies } from "./plants";
import { MOP_FLOORS } from "./cleaner";
import { offHours } from "./hours";
import { BOOST_BELOW, HOLD_ABOVE } from "./pacing";
import { ARRIVE_MS, CHARGE_MS, Passenger, SLEEPER_PATIENCE_MS, Side, Sim, spawn } from "../simulation/engine";
import { gapOf, TOOLS } from "./tools";
import { CHATS, jokeTotalMs, JOKES } from "./jokes";
import { QUARRELS, quarrelTotalMs } from "./quarrels";

// LITTLE SURPRISES. Rare, harmless, charming things that make the world look alive: a bird crossing the sky, somebody
// taking out the phone, somebody jumping over the railing. They are not threats and they are not the work of the player;
// they are there to be noticed. The beginning of a run is the quietest part of the game (nothing to fix yet, nothing to
// buy), so that is where most of them live: about one every 50 seconds in the first four minutes, then they thin out
// (one every two minutes at ten minutes, one every few minutes later), so that they stay a surprise.
//
// How it works: this module is a catalog (CURIOSITIES) plus a small scheduler (planCuriosity). The scheduler knows when the
// last one was, which one, and how many; it draws the next one with weights (variety: never the same twice in a row, an
// unseen one is preferred) and waits an irregular time (0.6 to 1.5 times the gap of that moment). Whoever calls it (the game,
// the bots) decides what the id means: the sky things are only drawn by the interface (AmbientLife), the guest things change
// the simulation a little (applyCuriosity) and are written down in the study as attention events.

export interface Curiosity {
    id: string;
    name: string;
    kind: "filler" | "guest" | "scene"; // filler: not a surprise but a filler of the empty sky above a low building (the game launches them by its own timer, see fillerPlan), drawn by the interface; guest: changes a guest of the simulation; scene: a little play in the building
    when: "day" | "night" | "any";
    minT: number; // not before this second of the run
    weight: number;
    cooldown: number; // seconds before the same one may come again
    // the rare guests and events that the game hands out by its own plan (runplan, pacer): they are in this catalog so that the test lab
    // has all of the rare things in one place, but the scheduler below never draws them
    manual?: boolean;
    // How often it may come: common (the default) are the everyday ones; rare ones (a cleaner on his round, a plant, a jumper) come a few times
    // in a long run; very rare ones (somebody painting the stairs, a flying saucer) once in a long while. Weight and cooldown follow the tier.
    rarity?: "rare" | "veryrare";
}
export const RARITY_WEIGHT = { common: 1, rare: 0.45, veryrare: 0.15 };
/** how often one should come compared with the others: as such a thing happens in life */
export const shareWeight = (c: Curiosity): number => c.weight * RARITY_WEIGHT[c.rarity || "common"];

export const CURIOSITIES: Curiosity[] = [
    { id: "bird", name: "A bird", kind: "filler", when: "day", minT: 0, weight: 3, manual: true, cooldown: 60 },
    { id: "flock", name: "A flock of birds", kind: "filler", when: "day", minT: 40, weight: 2, manual: true, cooldown: 300, rarity: "rare" },
    { id: "plane", name: "A plane", kind: "filler", when: "any", minT: 50, weight: 1.6, manual: true, cooldown: 300, rarity: "rare" },
    // the balloon is the kid's: it flies away when a kid gets out of the elevator (useHeartbeat), never on its own
    { id: "balloon", name: "A balloon", kind: "filler", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true, rarity: "rare" },
    { id: "bat", name: "A bat", kind: "filler", when: "night", minT: 0, weight: 3, manual: true, cooldown: 60 },
    { id: "ufo", name: "A flying saucer", kind: "filler", when: "any", minT: 240, weight: 0.25, manual: true, cooldown: 2400, rarity: "veryrare" },
    { id: "phone", name: "The guest on the phone", kind: "guest", when: "any", minT: 12, weight: 2.4, cooldown: 70 },
    { id: "charger", name: "The guest with a dead battery", kind: "guest", when: "any", minT: 30, weight: 1.3, cooldown: 240, rarity: "rare" },
    { id: "bulb", name: "The caretaker", kind: "scene", when: "night", minT: 60, weight: 1.6, cooldown: 200 },
    { id: "window", name: "The resident at the window", kind: "scene", when: "any", minT: 25, weight: 1.8, cooldown: 120 },
    { id: "painter", name: "The painter", kind: "scene", when: "any", minT: 80, weight: 1.2, cooldown: 1200, rarity: "veryrare" },
    { id: "quarrel", name: "The quarrelling neighbors", kind: "guest", when: "any", minT: 70, weight: 1.4, cooldown: 110 },
    // two strangers in line: one tells a joke (from game/jokes.ts), the other answers, and at the end they laugh
    { id: "joke", name: "The joker", kind: "guest", when: "any", minT: 60, weight: 1.3, cooldown: 120 },
    // two neighbors in line: a short ordinary talk ("hello, neighbor"), from the same machinery as the joke
    { id: "chat", name: "The chatty neighbors", kind: "guest", when: "any", minT: 50, weight: 1.1, cooldown: 140 },
    { id: "shopper", name: "The shopper", kind: "guest", when: "day", minT: 55, weight: 1.6, cooldown: 110 },
    { id: "courier", name: "The courier", kind: "guest", when: "day", minT: 65, weight: 1.4, cooldown: 130 },
    { id: "mop", name: "The cleaner", kind: "scene", when: "any", minT: 75, weight: 1.3, cooldown: 480, rarity: "rare" },
    { id: "plant", name: "The gardener", kind: "scene", when: "day", minT: 90, weight: 1, cooldown: 480, rarity: "rare" },
    { id: "stroller", name: "Stroller", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "moving", name: "Moving day", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "party", name: "The party guests", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "tenants", name: "New tenants", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "wheelchair", name: "Wheelchair", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "cart", name: "Cart", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "kid", name: "Kid", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "elder", name: "Elder", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true },
    { id: "alarm", name: "Alarm", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true, rarity: "rare" },
    { id: "power", name: "Power cut", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0, manual: true, rarity: "veryrare" },
    { id: "dogwalker", name: "The dog walker", kind: "guest", when: "day", minT: 70, weight: 1.2, cooldown: 360, rarity: "rare" },
    // home after the night shift in the small hours, off to it in the late evening (canApplyCuriosity checks the hour)
    { id: "nightshift", name: "The night-shift worker", kind: "guest", when: "any", minT: 30, weight: 1.6, cooldown: 240 },
    // the man in the bowler hat: he shuts the windows, rides the elevator with a notebook and walks the new floors (see the catalog)
    { id: "inspector", name: "The man in the bowler hat", kind: "guest", when: "day", minT: 150, weight: 1, cooldown: 600, rarity: "rare" },
    // big headphones on: the music makes the wait pass, so they have half as much patience again
    { id: "headphones", name: "The music lover", kind: "guest", when: "any", minT: 45, weight: 1.4, cooldown: 200 },
    // lets one go as he leaves the elevator (green puff): the smell stays in the car, whoever gets in makes a face
    { id: "gas", name: "The smelly guest", kind: "guest", when: "any", minT: 80, weight: 1, cooldown: 260, rarity: "rare" },
    // a cold: sneezes again and again (the others in line or the car are not amused), then is embarrassed
    { id: "sniffle", name: "The sniffler", kind: "guest", when: "any", minT: 90, weight: 1, cooldown: 300, rarity: "rare" },
    { id: "railing", name: "The railing jumper", kind: "guest", when: "any", minT: 100, weight: 0.9, cooldown: 420, rarity: "rare" },
    // ---- the new ones (SCENES_PLAN.md): the pool grows, the gap between two surprises stays the same ----
    // the pizza man: in from the street with the box held flat, up to a flat, back down without it a little later
    { id: "pizza", name: "The pizza delivery", kind: "guest", when: "any", minT: 60, weight: 1.2, cooldown: 140 },
    // two people of one party come in hand in hand and go to one floor together
    { id: "hands", name: "Holding hands", kind: "guest", when: "any", minT: 40, weight: 1.2, cooldown: 120 },
    // in pajamas, eyes shut: down to a floor he does not live on, a sway, and home again (a click or a lift wakes him)
    { id: "sleeper", name: "The sleepwalker", kind: "guest", when: "night", minT: 0, weight: 1, cooldown: 600, rarity: "rare" },
    // the bike takes the second place in the car (CYCLIST_ON: off until the lead's study)
    { id: "cyclist", name: "The cyclist", kind: "guest", when: "any", minT: 60, weight: 1.2, cooldown: 150 },
    // the neighbor drills behind the wall of a lobby with a line: the line loses patience (nothing stops it: he drills until the job is done)
    { id: "drill", name: "The neighbor with a drill", kind: "scene", when: "any", minT: 90, weight: 0.8, cooldown: 400, rarity: "rare" },
    // a pipe bursts in a flat: it drips from the ceiling of the lobby below, the plumber rides up and fixes it
    { id: "leak", name: "The plumber", kind: "scene", when: "any", minT: 100, weight: 0.8, cooldown: 900, rarity: "rare" },
    // the lost cat: three episodes in a loop (CAT_EPISODES), one at a time; the scheduler draws "cat", the episode is the next one
    { id: "cat", name: "The lost cat", kind: "scene", when: "any", minT: 60, weight: 1, cooldown: 600, rarity: "rare" },
    // the episodes themselves and the trace are never drawn (canApplyCuriosity says no): the heartbeat plays them, the lab calls them by name
    // (not "manual": a manual chip of the lab goes to the shafts' own list)
    { id: "catrun", name: "The lost cat: 1 The escape", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0 },
    { id: "catsearch", name: "The lost cat: 2 The search", kind: "scene", when: "any", minT: 0, weight: 0, cooldown: 0 },
    { id: "cathome", name: "The lost cat: 3 Home at last", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0 },
    { id: "catlady", name: "The lost cat: the lady and her cat", kind: "guest", when: "any", minT: 0, weight: 0, cooldown: 0 }
];

// ---- the lost cat ----------------------------------------------------------------------------------------------------------
/** the episodes of the lost cat, in their order; they go round and round (cats run away again and again), one at a time */
export const CAT_EPISODES = ["catrun", "catsearch", "cathome"];
const CAT_KEY = "lift-cat-episode";
let catEpMem = 0; // without a storage (the tests): kept here
const store = (): Storage | null => {
    try {
        return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
    } catch (e) {
        return null;
    }
};
/** the episode that comes next (0, 1, 2): remembered between the runs */
export const catEpisode = (): number => {
    const st = store();
    const v = st ? Number(st.getItem(CAT_KEY) || 0) : catEpMem;
    return Number.isFinite(v) && v >= 0 ? v % CAT_EPISODES.length : 0;
};
/** an episode has been played: the next one comes next time */
export const catPlayed = (id: string) => {
    const i = CAT_EPISODES.indexOf(id);
    if (i < 0) {
        return;
    }
    const n = (i + 1) % CAT_EPISODES.length;
    const st = store();
    if (st) {
        st.setItem(CAT_KEY, String(n));
    } else {
        catEpMem = n;
    }
};
/** the floor of the cat lady (the regular of the run, useHeartbeat regularOf): the search and the homecoming happen there */
let catHome = 1;
let coat = 0;
/** the cat of this tower: the lady's floor and its coat (0 ginger tabby, 1 black, 2 gray, 3 calico), both from the seed of the run */
export const setCatHome = (floor: number, seed = 0) => {
    catHome = Math.max(1, floor);
    coat = Math.abs(Math.floor(seed / 3)) % 4;
};
export const catCoat = () => coat;
export const catHomeFloor = (floors: number) => Math.max(1, Math.min(catHome, floors - 1));
/** one cat on the screen at a time: the one at somebody's feet, the one in the lady's arms, or a cat scene that plays (catScene) */
let catSceneUntil = 0;
export const catSceneOn = (untilMs: number) => {
    catSceneUntil = untilMs;
};
export const catOnScreen = (sim: Sim): boolean => sim.passengers.some(p => !!p.pet) || Date.now() < catSceneUntil;

// ---- the cyclist -----------------------------------------------------------------------------------------------------------
/** OFF until the lead has studied it with the bots: the bike takes a second place in the car (a change of the throughput) */
export const CYCLIST_ON = true;
/** to work in the morning (down to the lobby), home in the late afternoon (up from it) */
const cyclistDown = (h: number) => h >= 6 && h < 9;
const cyclistUp = (h: number) => h >= 16 && h < 19;

// ---- the plumber -----------------------------------------------------------------------------------------------------------
/** how long the plumber works in the flat above the leak before he comes back down (ms) */
export const PLUMBER_WORK_MS = 9000;
/** a leak starts only when the plumber can be done before the night closes the day (one hour of the clock is 10 s: the whole job is a few hours) */
export const leakHourOk = (h: number) => h < 0 || (h >= 4.5 && h < 22);

export interface CuriosityState {
    next: number; // the earliest second for the next one
    lastAt: { [id: string]: number };
    history: string[];
    count: number;
    due: { [id: string]: number }; // how many showings each one should have had by now (its share of every draw while its hours last)
    shown: { [id: string]: number }; // how many it really had
}

export const FIRST_AT = 0; // the first one happens the moment the game starts
// A thing is shown for the first time in the beginning of a run (the night ones when the night comes). What the player has already
// seen may come back later, and then only when nothing much is going on (the load is below BOOST_BELOW).
export const EARLY_END = 300;
/** Easy is for the story and the secrets: a base gap (seconds) between surprises for the whole run (the scheduler still draws 0.6-1.5 of it, so never a fixed beat), new and known alike, whatever the load. 0 = the usual curve. */
export const curiosityTune = { gap: 0 };
/** the base gap of the surprises on every difficulty, for the whole week (the user: the tower must live all the time, the rare things rare and the everyday
 *  things everyday; the catalog's rarity and the gap of every tool decide which one): Easy is for the story, Hard for survival */
/**
 * THE WORKERS OF THE BUILDING (the painter, the cleaner, the gardener, the caretaker with the lamp): at most ONE of them is in the building at a time (the user
 * saw the painter and the cleaner at once: too much). A worker is "in" from the moment his scene starts until he has left (for the painter and the cleaner:
 * until they have ridden down; for the others: at most WORKER_S seconds).
 */
export const WORKERS = ["painter", "mop", "plant", "bulb", "leak"];
// (the plumber: also while he is in the building, useHeartbeat workerBusy)
export const WORKER_S: { [id: string]: number } = { painter: 240, mop: 240, plant: 100, bulb: 45, leak: 60 };
/** may this surprise start now? (false only for a worker while another worker is in the building) */
export const workerFree = (id: string, busy: boolean): boolean => !busy || !WORKERS.includes(id);
export const SURPRISE_GAP: { [diff: string]: number } = { easy: 24, normal: 30, hard: 34 };
export const newCuriosities = (): CuriosityState => ({ next: FIRST_AT, lastAt: {}, history: [], count: 0, due: {}, shown: {} });
/** it has really been seen (a draw alone is not that: a part may wait for its actor in vain, a scene for its lobby) */
export const recordShown = (st: CuriosityState, id: string) => {
    st.shown[id] = (st.shown[id] || 0) + 1;
};
/** how much more (or less) often one is drawn that is behind (or ahead of) its share: the rare moments for a quarrel are not lost on the everyday ones */
export const fairness = (st: CuriosityState, id: string): number => Math.max(0.2, Math.min(5, ((st.due[id] || 0) + 0.5) / ((st.shown[id] || 0) + 0.5)));

/** seconds between two surprises at this moment of the run (before the random 0.6 to 1.5): short at the beginning, long later */
export const curiosityGap = (t: number): number => {
    if (curiosityTune.gap > 0) {
        return curiosityTune.gap;
    }
    // the player told us (Easy, five minutes in): too many to follow, and no attention left for the shop. Twice as rare as before.
    if (t < 240) {
        return 30;
    }
    // the user: the surprises should come about every 30 s all through the run (the scheduler draws 0.6-1.5 of this, and the attention load still holds them back)
    return 30 + Math.min(10, (t - 240) * 0.02); // 30 to 40
};

/**
 * Is a surprise due? Returns the id or null. `can` says whether this one can be shown now (is there somebody on the first floor, ...);
 * `load` is the attention load now (pacing.ts): nothing starts while the player has more than enough to do.
 */
export const planCuriosity = (st: CuriosityState, t: number, night: boolean, rnd: () => number, load: number, can: (id: string) => boolean, seen: (id: string) => boolean = () => false, sat: number = 70, hour = -1): string | null => {
    if (t < st.next) {
        return null;
    }
    if (load >= HOLD_ABOVE) {
        st.next = t + 5;
        return null;
    }
    const known = (c: Curiosity) => st.lastAt[c.id] !== undefined || seen(c.id);
    // whose time of day it is (whether or not it can be shown this second)
    const inSeason = CURIOSITIES.filter(
        c =>
            !c.manual &&
            c.weight > 0 &&
            t >= c.minT &&
            (c.when === "any" || (c.when === "night") === night) &&
            !offHours(c.id, hour) // everybody keeps the hours of a real person (hours.ts)
    );
    const all = inSeason.filter(
        c =>
            (st.lastAt[c.id] === undefined || t - st.lastAt[c.id] >= (TOOLS[c.id] ? Math.max(c.cooldown, gapOf(c.id, st.lastAt[c.id])) : c.cooldown)) &&
            // new: only at the beginning (or at night, for the night ones); known: later only in a dull moment
            (curiosityTune.gap > 0 || (known(c) ? t < EARLY_END || load < BOOST_BELOW : t < EARLY_END || c.when === "night")) &&
            can(c.id)
    );
    // never the same one twice in a row: better to wait a moment than to repeat. And a rare one does not fill the gap that the everyday ones leave
    // while they rest: it comes only while it is not ahead of its share
    const list = all.filter(c => c.id !== st.history[st.history.length - 1] && !(c.rarity && (st.shown[c.id] || 0) > (st.due[c.id] || 0)));
    if (!list.length) {
        st.next = t + 4;
        return null;
    }
    const weights = list.map(c => {
        let w = shareWeight(c) * fairness(st, c.id);
        if (st.history[st.history.length - 1] === c.id) {
            w *= 0.05;
        } else if (st.history.slice(-3).includes(c.id)) {
            w *= 0.4;
        }
        if (!known(c)) {
            w *= 3; // the first time is the best time: the new ones come first
        }
        return w;
    });
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    let pick = list[list.length - 1];
    for (let i = 0; i < list.length; i++) {
        r -= weights[i];
        if (r <= 0) {
            pick = list[i];
            break;
        }
    }
    const total = inSeason.reduce((a, c) => a + shareWeight(c), 0);
    inSeason.forEach(c => (st.due[c.id] = (st.due[c.id] || 0) + shareWeight(c) / total));
    st.lastAt[pick.id] = t;
    st.history.push(pick.id);
    if (st.history.length > 6) {
        st.history.shift();
    }
    st.count++;
    // A player who knows the surprises (from earlier runs) gets the old ones more often later in the run, where they are only repeats:
    // the more of the catalog is known, the shorter the gap (down to 45%). The first run keeps the full gap.
    const pool = CURIOSITIES.filter(c => !c.manual);
    const familiarity = pool.filter(c => known(c) || c.id === pick.id).length / pool.length;
    const later = t < EARLY_END || curiosityTune.gap > 0 ? 1 : Math.max(0.45, 1 - 0.55 * familiarity);
    st.next = t + curiosityGap(t) * later * (0.35 + 1.6 * rnd()); // 0.35 to 1.95 of the gap: irregular, never a fixed beat
    return pick.id;
};

// ---- the guest ones: what they change in the simulation ----------------------------------------------------------------

const waitingAlone = (sim: Sim, p: Sim["passengers"][number]) =>
    p.state === "waiting" && p.arriveMs <= 0 && p.kind === "person" && !p.vip && !p.held && !sim.passengers.some(q => q.id !== p.id && q.group === p.group && q.state === "waiting");

// somebody who has been on the phone while waiting alone and still has patience, and nobody is at the outlet: the battery is dead
const chargerGuest = (sim: Sim) =>
    (!sim.passengers.some(q => q.charging && q.coffeeMs > 0) &&
        sim.passengers.find(p => waitingAlone(sim, p) && !p.role && p.phoned && p.phoneMs <= 0 && p.coffeeMs <= 0 && !p.hopper && p.size <= 1 && p.waitedMs - p.soothedMs < p.patienceMs * 0.45)) ||
    null;

const phoneGuest = (sim: Sim) => {
    let best: Sim["passengers"][number] | null = null;
    sim.passengers.forEach(p => {
        if (waitingAlone(sim, p) && !p.phoned && p.phoneMs <= 0 && p.waitedMs - p.soothedMs < p.patienceMs * 0.55) {
            if (!best || p.waitedMs > best.waitedMs) {
                best = p;
            }
        }
    });
    return best as Sim["passengers"][number] | null;
};

const railingGuest = (sim: Sim) =>
    sim.passengers.find(p => waitingAlone(sim, p) && !p.role && !p.bags && !p.parcel && p.coffeeMs <= 0 && p.from === 1 && p.to === 0 && !p.hopper && p.size <= 1 && p.waitedMs - p.soothedMs < p.patienceMs * 0.6) || null;

// two people next to each other in one line (different parties, nobody important, nobody about to give up)
// `together`: for a talk, two who ride to the same floor come first (they can finish it in the cabin)
const quarrelPair = (sim: Sim, together = false): [Sim["passengers"][number], Sim["passengers"][number]] | null => {
    const ok = (p: Sim["passengers"][number]) =>
        p.state === "waiting" && p.arriveMs <= 0 && p.kind === "person" && !p.vip && !p.held && p.quarrelMs <= 0 && p.jokeMs <= 0 && p.phoneMs <= 0 && p.waitedMs - p.soothedMs < p.patienceMs * 0.55 && !p.role && p.hand === undefined && !p.pet;
    const list = sim.passengers.filter(ok);
    let any: [Sim["passengers"][number], Sim["passengers"][number]] | null = null;
    for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
            if (list[i].from === list[j].from && list[i].side === list[j].side && list[i].group !== list[j].group) {
                if (!together || list[i].to === list[j].to) {
                    return [list[i], list[j]];
                }
                any = any || [list[i], list[j]];
            }
        }
    }
    return any;
};

// THE COSTUMES. A character with a look of its own (a hat, a uniform, a dog, a parcel, the shopping) comes into the building already dressed for
// the part: the user saw an ordinary guest in the line suddenly grow a hat. So the costume goes on somebody who is only just walking in (the first
// moments of his walk from the door, ARRIVE_MS); when nobody is walking in, the part is booked and the next fitting newcomer gets it. A behaviour
// without a costume (the phone, the headphones, the sneezing, the joke) may still start in the middle of the wait, as it would in life.
export const COSTUMED = ["quarrel", "courier", "dogwalker", "nightshift", "inspector", "shopper", "pizza", "hands", "cyclist"];
const FRESH_MS = 400; // "only just walking in": the first ticks of the walk from the door
// A booked part waits for its actor as long as it takes (never dropped: a pizza man booked late at night comes the next evening), and is put on
// only within its hours. Each part waits on its own, so a long wait (two who come in together) holds up no other.
const booked = new WeakMap<Sim, Set<string>>();
const justIn = (p: Passenger) => p.state === "waiting" && p.arriveMs >= ARRIVE_MS - FRESH_MS && p.kind === "person" && !p.vip && !p.held;
const arrivingAlone = (sim: Sim, p: Passenger) => justIn(p) && !sim.passengers.some(q => q.id !== p.id && q.group === p.group && q.state === "waiting");
// without a clock (the catalog scenes, the test lab) the part goes to somebody who already waits, so that the scene can be shown at once
const aloneNow = (sim: Sim, p: Passenger) => (sim.clockH < 0 ? waitingAlone(sim, p) : arrivingAlone(sim, p));

// somebody who has just come in from the street and waits for a car alone: they carry the shopping home
const shopperGuest = (sim: Sim) => sim.passengers.find(p => aloneNow(sim, p) && p.from === 0 && inOwnClothes(p)) || null;

const courierGuest = (sim: Sim) => sim.passengers.find(p => aloneNow(sim, p) && p.from === 0 && inOwnClothes(p)) || null;
// the quarrelling neighbors come in together, already at odds (two of one party, walking in side by side)
const arrivingPair = (sim: Sim): [Passenger, Passenger] | null => {
    if (sim.clockH < 0) {
        return quarrelPair(sim);
    }
    const fresh = sim.passengers.filter(p => justIn(p) && plainGuest(p));
    for (const a of fresh) {
        const mates = sim.passengers.filter(q => q.group === a.group && q.state === "waiting");
        if (mates.length === 2 && mates.every(q => justIn(q) && plainGuest(q))) {
            return [mates[0], mates[1]];
        }
    }
    return null;
};

/** wears nothing of a part and leads nobody: a costume may go on him */
const inOwnClothes = (p: Sim["passengers"][number]) => !p.bags && !p.parcel && !p.role && !p.party && !p.quarrelled && p.size <= 1 && p.hand === undefined && !p.pet;
const plainGuest = (p: Sim["passengers"][number]) => inOwnClothes(p) && !p.hopper;
// no clock (the catalog scenes, the test lab): any time of the day will do
const hour = (sim: Sim) => sim.clockH;
const anyTime = (sim: Sim) => sim.clockH < 0;
// the dog goes out for a walk in the morning (down to the lobby) and comes home later in the day (up from the lobby)
const dogGuest = (sim: Sim) => {
    const morning = hour(sim) >= 6 && hour(sim) < 12;
    return sim.passengers.find(p => aloneNow(sim, p) && (anyTime(sim) ? p.from === 0 || p.to === 0 : morning ? p.to === 0 && p.from > 0 : p.from === 0) && plainGuest(p)) || null;
};
// home from the night shift in the early morning (up from the lobby), off to it in the evening (down to the lobby)
const nightGuest = (sim: Sim) => {
    const h = hour(sim);
    const home = h >= 5 && h < 8; // the night shift ends at dawn
    const out = h >= 20 && h < 23;
    if (anyTime(sim)) {
        return sim.passengers.find(p => waitingAlone(sim, p) && plainGuest(p)) || null;
    }
    return (home || out ? sim.passengers.find(p => aloneNow(sim, p) && (home ? p.from === 0 : p.to === 0) && plainGuest(p)) : null) || null;
};
const inspectorGuest = (sim: Sim) => sim.passengers.find(p => waitingAlone(sim, p) && plainGuest(p)) || null;
const bowlerGuest = (sim: Sim) => sim.passengers.find(p => aloneNow(sim, p) && plainGuest(p)) || null;
// one thing at a time: nobody at the outlet or on a coffee break is given another; the headphones alone go with the phone (tools.ts, BEHAVIOURS)
const musicGuest = (sim: Sim) => sim.passengers.find(p => waitingAlone(sim, p) && plainGuest(p) && p.coffeeMs <= 0) || null;
const idleGuest = (sim: Sim) => sim.passengers.find(p => waitingAlone(sim, p) && plainGuest(p) && p.coffeeMs <= 0 && p.phoneMs <= 0) || null;
// the music makes the wait pass: half as much patience again
export const MUSIC_PATIENCE = 1.5;

/** the people who stand next to somebody in line (the same lobby, the same side), the nearest first */
const neighborsOf = (sim: Sim, who: Passenger[], n: number): Passenger[] =>
    sim.passengers
        .filter(q => !who.includes(q) && q.state === "waiting" && q.arriveMs <= 0 && q.from === who[0].from && q.side === who[0].side)
        .slice(0, n);
/** what a character does to the people next to it, as a share of their patience: negative-for-the-bar ones annoy (they lose patience), the kind ones calm (they are forgiven some of the wait) */
export const NEIGHBOR_EFFECT = { gas: 0.25, quarrel: 0.2, sniffle: 0.15, joke: 0.3, chat: 0.2 } as { [id: string]: number };
const annoy = (sim: Sim, who: Passenger[], share: number) => neighborsOf(sim, who, 3).forEach(q => (q.waitedMs += q.patienceMs * share));
const soothe = (sim: Sim, who: Passenger[], share: number) => who.concat(neighborsOf(sim, who, 3)).forEach(q => (q.soothedMs += q.patienceMs * share));

export const canApplyCuriosity = (sim: Sim, id: string): boolean => {
    if (sim.clockH >= 0 && COSTUMED.includes(id)) {
        // a costumed part can always be booked (one at a time); the night shift only in its two windows
        const h = sim.clockH;
        return !(booked.get(sim) || new Set()).has(id) && (id !== "nightshift" || (h >= 5 && h < 8) || (h >= 20 && h < 23)) && (id !== "cyclist" || (CYCLIST_ON && (cyclistDown(h) || cyclistUp(h))));
    }
    if (id === "sleeper") {
        return sim.floors > 2 && !sim.passengers.some(p => p.role === "sleeper");
    }
    if (id === "leak") {
        return sim.floors > 2 && leakHourOk(sim.clockH) && !plumberOut(sim);
    }
    if (id === "drill") {
        return !sim.drill && sim.passengers.some(p => p.state === "waiting" && p.arriveMs <= 0);
    }
    if (id === "cat") {
        return !catOnScreen(sim);
    }
    if (CAT_EPISODES.includes(id) || id === "catlady") {
        return false; // never drawn by themselves: "cat" is drawn, and the heartbeat plays its next episode
    }
    return canApplyNow(sim, id);
};
const canApplyNow = (sim: Sim, id: string): boolean => (id === "inspector" ? !!inspectorGuest(sim) : id === "headphones" ? !!musicGuest(sim) : id === "dogwalker" ? !!dogGuest(sim) : id === "nightshift" ? !!nightGuest(sim) : id === "courier" ? !!courierGuest(sim) : id === "phone" ? !!phoneGuest(sim) : id === "charger" ? !!chargerGuest(sim) : id === "railing" ? !!railingGuest(sim) : id === "shopper" ? !!shopperGuest(sim) : id === "quarrel" || id === "joke" || id === "chat" ? !!quarrelPair(sim) : id === "sniffle" || id === "gas" ? !!idleGuest(sim) : true);

/** carries out a surprise that lives in the simulation; the sky ones return true and are left to the interface */
export const applyCuriosity = (sim: Sim, id: string): boolean => {
    if (COSTUMED.includes(id)) {
        if (sim.clockH < 0) {
            return dress(sim, id); // the catalog and the lab: at once, on somebody who waits
        }
        // booked: dressArrivals (called every tick, the same tick too) puts the costume on the first fitting newcomer
        booked.set(sim, (booked.get(sim) || new Set<string>()).add(id));
        return true;
    }
    return applyOther(sim, id);
};
/** a booked part goes to the first fitting newcomer (call it every tick); returns the part that has just come in dressed, if any (one a tick) */
export const dressArrivals = (sim: Sim): string | null => {
    const parts = booked.get(sim);
    if (!parts) {
        return null;
    }
    const h = sim.clockH;
    for (const id of Array.from(parts)) {
        if (!offHours(id, h) && !(id === "cyclist" && h >= 0 && !cyclistDown(h) && !cyclistUp(h)) && dress(sim, id)) {
            parts.delete(id);
            return id;
        }
    }
    return null;
};
/** puts a costume on a newcomer (or, without a clock, on somebody who waits) */
const dress = (sim: Sim, id: string): boolean => {
    if (id === "inspector" && bowlerOnRound()) {
        return false; // one man: he is out shutting a window or changing a lamp (bowler.ts)
    }
    if (id === "quarrel") {
        const pair = arrivingPair(sim);
        if (pair) {
            const idx = (pair[0].id * 7 + pair[1].id * 13 + Math.floor(sim.time / 1000) * 31) % QUARRELS.length;
            pair.forEach(p => {
                p.quarrelIdx = idx;
                p.quarrelMs = quarrelTotalMs(idx);
            });
            pair[0].quarrelRole = 0;
            pair[1].quarrelRole = 1;
            pair[0].quarrelled = true;
            pair[1].quarrelled = true;
            annoy(sim, pair, NEIGHBOR_EFFECT.quarrel); // the noise: the people next to them lose patience
            return true;
        }
        return false;
    }
    if (id === "courier") {
        const p = courierGuest(sim);
        if (p) {
            p.parcel = true;
            return true;
        }
        return false;
    }
    if (id === "dogwalker" || id === "nightshift" || id === "inspector") {
        const p = id === "dogwalker" ? dogGuest(sim) : id === "nightshift" ? nightGuest(sim) : bowlerGuest(sim);
        if (p) {
            p.role = id === "dogwalker" ? "dog" : id === "nightshift" ? "night" : "inspector";
            return true;
        }
        return false;
    }
    if (id === "shopper") {
        const p = shopperGuest(sim);
        if (p) {
            p.bags = true;
            return true;
        }
        return false;
    }
    if (id === "pizza") {
        // in from the street, alone, on the way up: the box goes to a flat, and he comes back down without it
        const p = sim.passengers.find(q => aloneNow(sim, q) && q.from === 0 && q.to > 0 && plainGuest(q));
        if (p) {
            p.role = "pizza";
            p.phoneAt = -1;
            p.back = { to: 0, ms: PIZZA_BACK_MS, role: "pizzaback" };
            return true;
        }
        return false;
    }
    if (id === "hands") {
        const pair = arrivingPair(sim);
        if (pair && pair[0].to === pair[1].to) {
            pair.forEach((q, i) => {
                q.hand = i;
                q.phoneAt = -1; // they have each other: no phone
                q.side = pair[0].side;
            });
            return true;
        }
        return false;
    }
    if (id === "cyclist") {
        const h = sim.clockH;
        const p = sim.passengers.find(q => aloneNow(sim, q) && plainGuest(q) && (anyTime(sim) ? q.from === 0 || q.to === 0 : cyclistDown(h) ? q.to === 0 && q.from > 0 : q.from === 0));
        if (p) {
            p.role = "cyclist";
            p.size = 2; // the bike stands next to him
            p.hopper = false;
            return true;
        }
        return false;
    }
    return false;
};
/** how long the pizza man is up in the flat before he walks back to the elevator (ms) */
export const PIZZA_BACK_MS = 6000;

/** the sleepwalker comes out of his flat on an upper floor and rides to a floor he does not live on; there he sways, and goes home */
export const sleeperOut = (sim: Sim, rnd: () => number = Math.random): boolean => {
    const top = sim.floors - 1;
    if (top < 2) {
        return false;
    }
    const home = 1 + Math.floor(rnd() * top); // 1..top
    let to = 1 + Math.floor(rnd() * (top - 1)); // 1..top-1: never the street (the ground floor is not his)
    if (to >= home) {
        to++;
    }
    const before = sim.passengers.length;
    if (!spawn(sim, home, to, 1)) {
        return false;
    }
    const p = sim.passengers[before];
    p.role = "sleeper";
    p.sleeping = true;
    p.hopper = false;
    p.phoneAt = -1;
    p.patienceMs = SLEEPER_PATIENCE_MS;
    p.back = { to: home, ms: SLEEPER_SWAY_MS, role: "sleeper" };
    return true;
};
/** how long he stands swaying by the doors on the wrong floor before he calls the car home (ms) */
export const SLEEPER_SWAY_MS = 6000;

/** how long it drips before the plumber walks in from the street (ms): first the leak, then the man who was called to it */
export const PLUMBER_COMES_MS = 10000;
/** a pipe bursts: it starts to drip now (the lobby draws it), and PLUMBER_COMES_MS later the plumber walks in from the street and takes the stairs
 *  up to the floor of the leak; from there the stairs to the flat above, where he works; then down to the leak for his bucket, and the car down */
export const leakAt = (sim: Sim, floor: number): boolean => {
    if (sim.floors < 3) {
        return false;
    }
    const f = Math.max(1, Math.min(floor, sim.floors - 2));
    sim.leak = { floor: f, workMs: PLUMBER_WORK_MS };
    (sim.later = sim.later || []).push({ at: sim.time + PLUMBER_COMES_MS, from: 0, to: f, role: "plumber", side: "left", upTo: f + 1, workMs: PLUMBER_WORK_MS });
    return true;
};
/** the plumber is on his way (called, not in yet) or in the building */
export const plumberOut = (sim: Sim): boolean =>
    sim.passengers.some(p => p.role === "plumber" || p.role === "plumberback") || !!(sim.later && sim.later.some(l => l.role === "plumber" || l.role === "plumberback"));
/** the leak of a run: the floor below a flat (never the top floor), the left lobby (by the stairs, where the plumber passes) */
export const leakFloor = (floors: number, rnd: () => number = Math.random): number => 1 + Math.floor(rnd() * Math.max(1, floors - 2));

/** the neighbor drills behind the wall of this lobby: its line loses DRILL_SHARE of the patience over DRILL_MS (nothing the player does stops it; stopDrill ends it early for the tests and the lab) */
export const DRILL_SHARE = 0.15;
export const DRILL_MS = 15000;
export const startDrill = (sim: Sim, floor: number, side: Side) => {
    sim.drill = { floor, side, ms: DRILL_MS, share: DRILL_SHARE, total: DRILL_MS };
};
export const stopDrill = (sim: Sim) => {
    sim.drill = undefined;
};
/** the lobby where most people wait (the bots have no scene to place: the drill goes where it is heard most) */
export const busiestLobby = (sim: Sim): { floor: number; side: Side } | null => {
    const count: { [k: string]: number } = {};
    sim.passengers.forEach(p => {
        if (p.state === "waiting" && p.arriveMs <= 0) {
            count[p.from + ":" + p.side] = (count[p.from + ":" + p.side] || 0) + 1;
        }
    });
    const best = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    if (!best) {
        return null;
    }
    const [f, side] = best.split(":");
    return { floor: Number(f), side: side as Side };
};

/** the lost cat comes home: a neighbor coming in from the street has it at his feet, and rides with it to the lady's floor */
export const catComesHome = (sim: Sim): boolean => {
    const home = catHomeFloor(sim.floors);
    const before = sim.passengers.length;
    if (!spawn(sim, 0, home, 1)) {
        return false;
    }
    const p = sim.passengers[before];
    p.pet = "cat";
    p.hopper = false;
    p.phoneAt = -1;
    return true;
};
/** the trace of the story: the lady rides with her cat in her arms */
export const catLadyOut = (sim: Sim, rnd: () => number = Math.random): boolean => {
    const home = catHomeFloor(sim.floors);
    const out = rnd() < 0.5;
    const before = sim.passengers.length;
    if (!spawn(sim, out ? home : 0, out ? 0 : home, 1, false, "elder")) {
        return false;
    }
    sim.passengers[before].pet = "catarms";
    return true;
};

const applyOther = (sim: Sim, id: string): boolean => {
    if (id === "phone") {
        const p = phoneGuest(sim);
        if (p) {
            p.phoneAt = 1; // the next beat of the simulation takes the phone out (it needs a positive time)
            return true;
        }
        return false;
    }
    if (id === "charger") {
        const p = chargerGuest(sim);
        if (p) {
            p.charging = true;
            p.coffeeMs = CHARGE_MS; // walks to the outlet, stands there with the cable in, walks back: the waiting stands still meanwhile
            return true;
        }
        return false;
    }
    if (id === "joke" || id === "chat") {
        const pair = quarrelPair(sim, true);
        if (pair) {
            // which joke (or talk): a different one almost every time (from who they are and when)
            const h = pair[0].id * 7 + pair[1].id * 13 + Math.floor(sim.time / 1000) * 31;
            const idx = id === "chat" ? JOKES.length + (h % CHATS.length) : h % JOKES.length;
            pair.forEach((p, i) => {
                p.jokeIdx = idx;
                p.jokeTotal = jokeTotalMs(idx);
                p.jokeMs = p.jokeTotal;
                p.jokeRole = i; // the first one tells it
            });
            soothe(sim, pair, NEIGHBOR_EFFECT[id]); // the laughter and the talk: the wait passes, the line is forgiven a part of it
            return true;
        }
        return false;
    }
    if (id === "sniffle") {
        const p = idleGuest(sim);
        if (p) {
            p.role = "sniffle";
            p.sneezeMs = 2500; // the first sneeze comes soon, so that it is noticed
            annoy(sim, [p], NEIGHBOR_EFFECT.sniffle);
            return true;
        }
        return false;
    }
    if (id === "gas") {
        const p = idleGuest(sim);
        if (p) {
            p.role = "gas";
            annoy(sim, [p], NEIGHBOR_EFFECT.gas);
            return true;
        }
        return false;
    }
    if (id === "headphones") {
        const p = musicGuest(sim);
        if (p) {
            p.role = "music";
            p.patienceMs *= MUSIC_PATIENCE;
            return true;
        }
        return false;
    }
    if (id === "sleeper") {
        return sleeperOut(sim);
    }
    if (id === "leak") {
        // (the bots: no lobby to show it in, only the plumber's trip counts)
        return leakAt(sim, leakFloor(sim.floors));
    }
    if (id === "drill") {
        const at = busiestLobby(sim);
        if (at) {
            startDrill(sim, at.floor, at.side);
        }
        return !!at;
    }
    if (id === "cathome") {
        return catComesHome(sim);
    }
    if (id === "catlady") {
        return catLadyOut(sim);
    }
    if (id === "railing") {
        const p = railingGuest(sim);
        if (p) {
            p.hopper = true;
            p.stunt = true; // he jumps for fun: no satisfaction lost (applyEvent)
            // over the railing in a quarter of a minute, unless a car comes first
            p.patienceMs = Math.max(2000, p.waitedMs - p.soothedMs) + 16000;
            return true;
        }
        return false;
    }
    return true;
};

export const isScene = (id: string) => (CURIOSITIES.find(c => c.id === id) || { kind: "" }).kind === "scene";

/** where a scene happens: the painter on the stairs side, the lamp and the rest on either lobby. With `crowd` (how many people wait in a lobby) it
 *  chooses among the emptiest lobbies: the scenes need room (sceneroom.ts) */
export const sceneTarget = (
    id: string,
    floors: number,
    rnd: () => number,
    crowd?: (floor: number, side: "left" | "right") => number
): { floor: number; side: "left" | "right" } => {
    // the painter always starts at the bottom and works his way up through every flight; the cleaner mops three floors next to each other, any
    // three (the user): the first of them is chosen here (he comes in from the street and takes the stairs up to it, scenes.tsx); the gardener goes
    // to a lobby that has a plant
    let spots: { floor: number; side: "left" | "right" }[] =
        id === "painter"
            ? [{ floor: 0, side: "left" }]
            : id === "mop"
            ? Array.from({ length: Math.max(1, floors - MOP_FLOORS + 1) }, (_, f) => ({ floor: f, side: "left" as const }))
            : id === "plant"
            ? plantLobbies(floors)
            : id === "catsearch"
            ? [{ floor: catHomeFloor(floors), side: "left" as const }, { floor: catHomeFloor(floors), side: "right" as const }]
            : [];
    if (!spots.length) {
        spots = [];
        for (let f = 0; f < Math.max(1, floors); f++) {
            spots.push({ floor: f, side: "left" }, { floor: f, side: "right" });
        }
    }
    if (crowd) {
        const least = Math.min(...spots.map(p => crowd(p.floor, p.side)));
        spots = spots.filter(p => crowd(p.floor, p.side) === least);
    }
    return spots[Math.floor(rnd() * spots.length)];
};

export const isSky = (id: string) => (CURIOSITIES.find(c => c.id === id) || { kind: "" }).kind === "filler";

