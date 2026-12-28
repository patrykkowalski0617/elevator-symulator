import {
    Sim,
    Passenger,
    isDown,
    callEngineer,
    patienceLeft,
    cheersLeft,
    poke,
    prioritize,
    spawn,
    breakDown,
    sayNoRush
} from "../simulation/engine";
import { EventId } from "./runplan";
import { t, tn } from "../i18n";

// What the special events do to the building, and what the automatic helpers do for you.
// Pure functions on the simulation: the game, the catalog scenes and the bots all use these.

// (the cut has no length of its own any more: powerHeld keeps it until the player resets the breaker; this is only what powerMs holds meanwhile)
export const POWER_CUT_MS = 18000;
// the concierge: floors per second, and how little patience a guest may have left to be cheered
export const CONCIERGE_SLOW = 0.5;
export const CONCIERGE_FAST = 0.9;
export const CONCIERGE_GUESTS = 2; // guests he cheers up at one stop
export const CONCIERGE_GUESTS_FAST = 4;
export const HEAT_WAVE_MS = 90000;

const pick = (rnd: () => number, n: number) => Math.floor(rnd() * n);

/** a apartment showing: an real estate agent and three buyers, from the same place to the same floor. The agent keeps them chatting, so they
 *  wait a little longer than most (VIEWING_PATIENCE) */
export const VIEWING_PATIENCE = 1.15;
export const spawnTourGroup = (sim: Sim, rnd: () => number): boolean => {
    if (sim.floors < 3) {
        return false;
    }
    const lobby = rnd() < 0.6;
    const from = lobby ? 0 : 1 + pick(rnd, sim.floors - 1);
    const to = lobby ? 1 + pick(rnd, sim.floors - 1) : 0;
    const first = sim.passengers.length;
    const n = spawn(sim, from, to, 4);
    // the agent at the front holds a clipboard and the keys, the buyers take photos
    sim.passengers.slice(first, first + n).forEach((p, i) => {
        p.role = i === 0 ? "tourlead" : "tour";
        p.patienceMs *= VIEWING_PATIENCE;
    });
    return n > 0;
};

/** What the day remembers, so that the events of a run tell one story: a flat that was left empty on moving day gets new tenants,
 *  and the new tenants throw a house-warming, which may end with burnt snacks and a fire alarm. */
export interface Story {
    vacant: number; // a floor somebody has moved out of (-1: none)
    home: number; // a floor the new tenants have just moved into (-1: none)
    partyAt: number; // seconds of the run of the last house-warming (-1: none)
    partyFloor: number;
}
export const newStory = (): Story => ({ vacant: -1, home: -1, partyAt: -1, partyFloor: -1 });

export interface EventResult {
    text: string; // for the toast
    tone: string;
}

/** a special event of the plan happens now; returns what to tell the player */
export const runEvent = (sim: Sim, id: EventId, rnd: () => number, story: Story = newStory()): EventResult | null => {
    const top = sim.floors - 1;
    if (top < 2) {
        return null;
    }
    switch (id) {
        case "moving": {
            // carts with furniture, all from one upper floor down to the lobby
            const from = 2 + pick(rnd, top - 1);
            // (one group: the movers come from the same side, ride together and walk off the same way)
            const n = spawn(sim, from, 0, 3, false, "cart");
            if (n) {
                story.vacant = from;
            }
            return n ? { text: t("📦 Somebody is moving out of floor {0}: three carts of furniture wait for a car.", from), tone: "surge" } : null;
        }
        case "tenants": {
            // new tenants: the apartment that was left empty, or one of the newest floors; their furniture goes up from the lobby
            const to = story.vacant > 0 && story.vacant <= top ? story.vacant : Math.max(1, top - pick(rnd, 2));
            const chain = story.vacant === to;
            const n = spawn(sim, 0, to, 2, false, "cart");
            if (!n) {
                return null;
            }
            story.vacant = -1;
            story.home = to;
            return {
                text: chain ? t("🛋 New tenants for the empty flat on floor {0}! Their furniture waits in the lobby.", to) : t("🛋 New tenants move in on floor {0}! Their furniture waits in the lobby.", to),
                tone: "surge"
            };
        }
        case "party": {
            // a crowd goes up to a party, and an hour later (in the game: a minute) some of it needs to come back
            // the new tenants celebrate in their new home; without new tenants, somebody else does
            const chain = story.home > 0 && story.home <= top;
            const to = chain ? story.home : 1 + pick(rnd, top);
            const first = sim.passengers.length;
            const n = spawn(sim, 0, to, 6);
            // dressed for the occasion: a party hat and a bow tie
            // they come as one crowd: from the same side (one group) and, as they came together, they leave towards the same side too
            // (only the ones just spawned: slice(-0) would take everybody in the building when nobody could come)
            const crowd = sim.passengers.slice(first, first + n);
            const way = crowd.length ? crowd[0].side : "left";
            crowd.forEach(p => {
                p.party = true;
                p.side = way;
                p.exitSide = way === "left" ? "right" : "left";
            });
            if (!n) {
                return null;
            }
            story.home = -1;
            story.partyAt = sim.time / 1000;
            story.partyFloor = to;
            return { text: chain ? t("🎉 The new tenants of floor {0} throw a house-warming! The guests wait in the lobby.", to) : t("🎉 A house-warming on floor {0}! The guests wait in the lobby.", to), tone: "surge" };
        }
        case "delegation": {
            // the owner shows the tower to investors: important guests in a row
            // one group: they come from the same side, ride to the same floor and walk off the same way
            const n = spawn(sim, 0, 1 + pick(rnd, top), 3, true);
            return n ? { text: "🎩 The owner brings investors: three suits in the lobby at once!", tone: "vip" } : null;
        }
        case "heat":
            sim.heatMs = HEAT_WAVE_MS;
            return { text: "🥵 Heat wave! People who arrive now are less patient.", tone: "bad" };
        case "power": {
            // the power stays out until the player resets the breaker at the fuse box (engine.ts restorePower)
            sim.powerMs = POWER_CUT_MS;
            sim.powerHeld = true;
            const stuck = sim.passengers.filter(p => p.state === "riding").length;
            return {
                text: stuck
                    ? tn(stuck, "⚡ Power cut! {0} person is stuck. Click the fuse box on the ground floor, by the stairs!", "⚡ Power cut! {0} people are stuck. Click the fuse box on the ground floor, by the stairs!", stuck)
                    : "⚡ Power cut! Click the fuse box on the ground floor, by the stairs!",
                tone: "bad"
            };
        }
    }
    return null;
};

/**
 * The old man who says "no rush" (the game calls him when the bar is low): an elderly guest in the busiest lobby, or one who already waits, calms
 * the people next to him. Returns how many were calmed (0: nobody to calm, nothing happened).
 */
export const callOldMan = (sim: Sim, rnd: () => number): number => {
    let best: { floor: number; side: "left" | "right"; n: number } | null = null;
    for (let f = 0; f < sim.floors; f++) {
        ((["left", "right"] as const)).forEach(side => {
            const n = sim.passengers.filter(p => p.state === "waiting" && p.from === f && p.side === side && p.arriveMs <= 0).length;
            if (n >= 2 && (!best || n > best.n)) {
                best = { floor: f, side, n };
            }
        });
    }
    if (!best) {
        return 0;
    }
    const spot = best as { floor: number; side: "left" | "right"; n: number };
    let old = sim.passengers.find(p => p.kind === "elder" && p.state === "waiting" && p.from === spot.floor && p.side === spot.side && p.arriveMs <= 0);
    if (!old) {
        let to = Math.floor(rnd() * Math.max(1, sim.floors - 1));
        if (to >= spot.floor) {
            to++;
        }
        const id = sim.nextId;
        if (spawn(sim, spot.floor, Math.min(sim.floors - 1, to), 1, false, "elder") === 0) {
            return 0;
        }
        old = sim.passengers.find(p => p.id === id);
        if (!old) {
            return 0;
        }
        old.side = spot.side;
        old.arriveMs = 0;
    }
    return sayNoRush(sim, old);
};

/** one car goes out of service (never two at once: the user asked for the "two cars down" to go) */
export const runBreakdown = (sim: Sim): number => (breakDown(sim) === null ? 0 : 1);

// ---- the automatic helpers -----------------------------------------------------------------

export interface AutoMemory {
    dispatchMs: number;
}

export const newAutoMemory = (): AutoMemory => ({ dispatchMs: 0 });

const RIDER_STATES = ["waiting"];

/**
 * The helpers you have bought do their work. Returns the actions taken: "engineer", "dispatch", "cheer"
 * (the game uses them to say what happened, the bots to count them).
 */
export const runAutomatics = (
    sim: Sim,
    bought: { [id: string]: number },
    dtMs: number,
    mem: AutoMemory
): string[] => {
    const done: string[] = [];
    const con = sim.concierge;
    if (sim.alarmMs > 0) {
        if (bought.concierge && con) {
            // like everybody else he leaves by the stairs, at his own pace (and stops waving)
            if (!con.evac) {
                con.evac = true;
                // only some go back to the task they were on: the rest pick a new one in the lobby (a coin of the clock)
                const resume = con.target >= 0 && con.left > 0 && (Math.floor(sim.time / 1000) * 2654435761 >>> 0) % 2 === 0;
                con.back = resume ? con.target : -1;
                con.backLeft = resume ? con.left : 0;
                con.target = 0;
                con.left = 0;
            }
            con.waveMs = 0;
            const step = ((bought.concierge >= 2 ? CONCIERGE_FAST : CONCIERGE_SLOW) * dtMs) / 1000;
            if (con.pos > 0) {
                con.dir = -1;
                con.pos = Math.max(0, con.pos - step);
            }
        }
        return done;
    }
    if (con && con.evac) {
        // the alarm is over: back to the task, or (most often) to waiting for the next one
        con.evac = false;
        con.target = con.back !== undefined ? con.back : -1;
        con.left = con.backLeft || 0;
        if (con.target < 0) {
            con.last = -1;
        }
    }
    if (bought.engineer) {
        sim.cars.forEach(c => {
            if (isDown(sim, c) && !c.called && callEngineer(sim, c.id)) {
                done.push("engineer");
            }
        });
    }
    mem.dispatchMs = Math.max(0, mem.dispatchMs - dtMs);
    const worst = (limit: number, needCheer: boolean) => {
        let best: { id: number; floor: number; left: number } | null = null;
        sim.passengers.forEach(p => {
            if (!RIDER_STATES.includes(p.state) || p.kind === "tech") {
                return;
            }
            const left = patienceLeft(p, sim);
            if (left < limit && (!best || left < best.left) && (!needCheer || cheersLeft(p) > 0)) {
                best = { id: p.id, floor: p.from, left };
            }
        });
        return best as { id: number; floor: number; left: number } | null;
    };
    if (bought.dispatcher && mem.dispatchMs <= 0) {
        const w = worst(0.35, false);
        if (w && !sim.priority && sim.priorityCd <= 0) {
            if (prioritize(sim, w.floor)) {
                done.push("dispatch");
                sim.dispatchMs = 2500;
            }
        }
        mem.dispatchMs = 2000;
    }
    if (!bought.concierge) {
        sim.concierge = null;
    } else {
        // he picks the floor where the most guests need a kind word, walks the stairs there, waves at a few of
        // them (he does not have to come close) and picks the next floor. Level 2: faster, and more guests per stop.
        const c = sim.concierge || (sim.concierge = { pos: 0, dir: 1, waveMs: 0, last: -1, target: -1, left: 0 });
        const speed = bought.concierge >= 2 ? CONCIERGE_FAST : CONCIERGE_SLOW;
        const quota = bought.concierge >= 2 ? CONCIERGE_GUESTS_FAST : CONCIERGE_GUESTS;
        const needy = (f: number) =>
            sim.passengers.filter(p => p.state === "waiting" && p.kind !== "tech" && p.from === f && p.arriveMs <= 0 && cheersLeft(p) > 0);
        c.waveMs = Math.max(0, c.waveMs - dtMs);
        if (c.target >= sim.floors) {
            c.target = -1;
        }
        // the guests of the target have gone: look for another one
        if (c.target > 0 && c.left > 0 && needy(c.target).length === 0 && Math.abs(c.pos - c.target) > 0.01) {
            c.target = -1;
        }
        if (c.target < 0 && c.waveMs <= 0) {
            let best = -1;
            let bestScore = 0.3;
            for (let f = 0; f < sim.floors; f++) {
                if (f === c.last) {
                    continue;
                }
                // a VIP counts double: the concierge knows who pays for the penthouse
                const score = needy(f).reduce((s, p) => s + (1.2 - patienceLeft(p, sim)) * (p.vip ? 2 : 1), 0) - 0.1 * Math.abs(f - c.pos);
                if (score > bestScore) {
                    best = f;
                    bestScore = score;
                }
            }
            if (best < 0) {
                c.last = -1; // nobody needs him: back to the lobby to wait
                best = 0;
            }
            c.target = best;
            c.left = quota;
        }
        if (c.target >= 0 && c.waveMs <= 0) {
            const d = c.target - c.pos;
            if (Math.abs(d) > 0.01) {
                const step = (speed * dtMs) / 1000;
                c.dir = d > 0 ? 1 : -1;
                c.pos = Math.abs(d) <= step ? c.target : c.pos + c.dir * step;
            } else if (c.left > 0) {
                let who: Passenger | null = null;
                needy(c.target).forEach(p => {
                    if (!who || (p.vip && !(who as Passenger).vip) || ((p.vip === (who as Passenger).vip) && patienceLeft(p, sim) < patienceLeft(who, sim))) {
                        who = p;
                    }
                });
                if (who) {
                    poke(sim, (who as Passenger).id, "click");
                    c.waveMs = 900;
                    c.left--;
                    done.push("cheer");
                } else {
                    c.left = 0;
                }
            }
            if (Math.abs(c.target - c.pos) <= 0.01 && c.left <= 0 && c.waveMs <= 0) {
                c.last = c.target;
                c.target = -1;
            }
        }
    }
    return done;
};
