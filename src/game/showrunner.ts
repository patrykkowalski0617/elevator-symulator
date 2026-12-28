// THE SHOWRUNNER. Everything that decides which little surprise or scene comes, and whether it really gets to be seen, in ONE place:
// the game (useHeartbeat) and the bots (longstudy.ts) both call it, so what the study counts is what the player gets. (It had been
// written out in the heartbeat only, and the bots skipped half of the rules: they could not see that a quarrel was booked and lapsed.)
// No DOM here: how a thing is put on the screen is `launch`, given by the caller.
import { Sim } from "../simulation/engine";
import {
    CAT_EPISODES, COSTUMED, CuriosityState, WORKERS, WORKER_S, applyCuriosity, canApplyCuriosity, catEpisode, dressArrivals,
    isScene, planCuriosity, plumberOut, recordShown, sceneTarget, workerFree
} from "./curiosities";
import { isDark } from "./clock";
import { nearGrowth, oldManDue } from "./director";
import { offHours } from "./hours";
import { callOldMan } from "./runevents";
import { EXEMPT, SCENE_ROOM_S, SEEK_GIVE_UP_S, SceneRoom, lobbyCrowd, roomBlocks, windowCrowd } from "./sceneroom";
import { sceneLit } from "./weather";

/** the new scenes that start at once, where they belong (not in an empty lobby: the drill wants a line, the cat runs past one, the leak is where the pipe is) */
export const AT_ONCE = ["drill", "leak", "catrun"];
/** these wait for a lamp, a window or a quiet lobby that a new floor would disturb */
const NOT_NEAR_GROWTH = ["quarrel", "joke", "chat", "window", "bulb", "inspector"];
/** the elevator group (oldManDue): this share of the times somebody puts on headphones instead of the old man speaking */
const PHONES_SHARE = 0.35;

export type Place = { floor: number; side: "left" | "right" };

/** what the showrunner remembers between the beats of one run */
export interface ShowMemory {
    cur: CuriosityState;
    room: SceneRoom;
    workerUntil: number; // a worker of the building (WORKERS) is in until then
    liftAt: number; // when the elevator group (old man / headphones) came last
}

export interface ShowContext {
    sim: Sim;
    mem: ShowMemory;
    t: number; // seconds of the run
    tickMs: number;
    hour: number;
    dayH?: number; // the sun of today (the lamps follow it)
    load: number; // the attention load now (pacing.ts)
    sat: number;
    quiet?: boolean; // no new surprise now (the player is deciding what to buy, the last night)
    rnd: () => number;
    seen?: (id: string) => boolean;
    allowed?: (id: string) => boolean; // a further filter of the caller (Bedtime)
    launch: (id: string, at?: Place) => boolean; // puts it on the screen (and into the simulation)
}

export interface ShowResult {
    drawn: string | null; // what the scheduler drew in this beat ("cat", not its episode)
    shown: string[]; // what really got to be seen in this beat (ids as in CURIOSITIES; a cat episode by its own id)
    gaveUp: string | null; // a scene that waited for its place in vain
}

const workerBusy = (c: ShowContext): boolean =>
    c.t < c.mem.workerUntil || c.sim.passengers.some(p => p.paint || p.cleaner || p.role === "plumber" || p.role === "plumberback") || plumberOut(c.sim) ||
    (!!c.mem.room.seeking && WORKERS.includes(c.mem.room.seeking.id));

/** could this one be drawn at this moment (but for its hours and cooldown, which the scheduler knows itself)? */
export const showPossible = (c: ShowContext, id: string): boolean =>
    (!c.allowed || c.allowed(id)) && sceneLit(id, c.hour, c.dayH) && canApplyCuriosity(c.sim, id) && workerFree(id, workerBusy(c)) && !(nearGrowth(c.t) && NOT_NEAR_GROWTH.includes(id));

export const runShows = (c: ShowContext): ShowResult => {
    const { sim, mem, t, rnd } = c;
    const out: ShowResult = { drawn: null, shown: [], gaveUp: null };
    const shown = (id: string) => {
        // (the three episodes of the lost cat are one surprise for the scheduler; the trace and the homecoming count as it)
        recordShown(mem.cur, CAT_EPISODES.includes(id) ? "cat" : id);
        out.shown.push(id);
    };
    const workerIn = (id: string) => {
        if (WORKERS.includes(id)) {
            mem.workerUntil = t + (WORKER_S[id] || 60);
        }
    };
    const drawn = c.quiet ? null : planCuriosity(mem.cur, t, isDark(c.hour), rnd, c.load, id => showPossible(c, id), c.seen, c.sat, c.hour);
    out.drawn = drawn;
    // the scheduler draws "the lost cat": what plays is its next episode
    const curId = drawn === "cat" ? CAT_EPISODES[catEpisode()] : drawn;

    // the elevator group: the old man "no rush", or a guest who puts on headphones and listens until he leaves
    if (oldManDue(t, mem.liftAt, c.tickMs, rnd)) {
        const phones = rnd() < PHONES_SHARE && canApplyCuriosity(sim, "headphones") && c.launch("headphones");
        if (phones) {
            mem.cur.lastAt.headphones = t; // the scheduler knows: no second music lover right after
            shown("headphones");
        }
        if (phones || callOldMan(sim, rnd) > 0) {
            mem.liftAt = t;
        }
    }

    const room = mem.room;
    if (curId) {
        if (!isScene(curId)) {
            // a part with a costume is only booked now: it is seen when the newcomer walks in dressed for it (dressArrivals below)
            if (c.launch(curId) && !COSTUMED.includes(curId)) {
                shown(curId);
            }
        } else if (AT_ONCE.includes(curId) || EXEMPT.includes(curId)) {
            // the new scenes find their own place; the painter and the cleaner do not wait for an empty lobby (sceneroom.ts): the emptiest place is enough
            const at = EXEMPT.includes(curId) ? sceneTarget(curId, sim.floors, rnd, (f, side) => lobbyCrowd(sim, f, side)) : undefined;
            if (c.launch(curId, at)) {
                workerIn(curId);
                shown(curId);
            }
        } else if (!room.seeking && t >= room.until) {
            // a scene waits for an empty lobby (sceneroom.ts); one at a time
            room.seeking = { id: curId, since: t };
        }
    }

    // the costumed parts come in already dressed: the first fitting newcomer gets a booked one
    const dressed = dressArrivals(sim);
    if (dressed) {
        shown(dressed);
    }

    if (room.seeking) {
        const sk = room.seeking;
        // the window needs one or two people with an ordinary guest among them, the others an empty lobby (sceneroom.ts)
        const crowd = (f: number, side: "left" | "right") => (sk.id === "window" ? windowCrowd(sim, f, side) : lobbyCrowd(sim, f, side));
        const best = sceneTarget(sk.id, sim.floors, rnd, crowd);
        if (!sk.spot || crowd(best.floor, best.side) < crowd(sk.spot.floor, sk.spot.side)) {
            sk.spot = best;
        }
        if (t - sk.since > SEEK_GIVE_UP_S || offHours(sk.id, c.hour) || !sceneLit(sk.id, c.hour, c.dayH)) {
            // no fitting place for a minute: this scene does not happen now (the building is never emptied for it); and a scene that waited past its
            // hours (hours.ts) is dropped too: the lamp breaks only while the lamps are on, the painter does not start at midnight
            room.seeking = undefined;
            out.gaveUp = sk.id;
        } else if (crowd(sk.spot.floor, sk.spot.side) === 0 && !(t < mem.workerUntil || sim.passengers.some(p => p.paint || p.cleaner))) {
            c.launch(sk.id, sk.spot);
            workerIn(sk.id);
            room.floor = sk.spot.floor;
            room.until = t + (SCENE_ROOM_S[sk.id] || 15);
            room.playId = sk.id;
            room.seeking = undefined;
            shown(sk.id);
        }
    }
    return out;
};

/** the lobby of a scene stays free: the newcomer lives on another floor, or does not come this time */
export const keepRoomFree = (room: SceneRoom, sim: Sim, t: number, a: { from: number; to: number }, rnd: () => number): boolean => {
    if (!roomBlocks(room, t, a.from)) {
        return true;
    }
    const other = 1 + Math.floor(rnd() * Math.max(1, sim.floors - 1));
    if (a.from > 0 && other !== a.to && !roomBlocks(room, t, other)) {
        a.from = other;
        return true;
    }
    return false;
};

/** how a surprise happens in a simulation with no screen (the bots): the scenes of the wall only take their time, the rest is applied */
export const launchHeadless = (sim: Sim, id: string, callCleaner: (sim: Sim, floor: number) => boolean, at?: Place): boolean => {
    if (id === "mop") {
        return at && at.floor > 0 ? callCleaner(sim, at.floor) : true;
    }
    return ["painter", "window", "bulb", "plant", "catrun", "catsearch"].includes(id) ? true : applyCuriosity(sim, id);
};
