import {
    Sim,
    isDown,
    callEngineer,
    patienceLeft,
    cheersLeft,
    poke,
    prioritize,
    spawn,
    breakDown
} from "../simulation/engine";
import { EventId } from "./runplan";

// What the special events do to the building, and what the automatic helpers do for you.
// Pure functions on the simulation: the game, the catalog scenes and the bots all use these.

export const POWER_CUT_MS = 18000;
export const HEAT_WAVE_MS = 90000;

const pick = (rnd: () => number, n: number) => Math.floor(rnd() * n);

/** a tour group: four people from the same place going to the same floor, one after another */
export const spawnTourGroup = (sim: Sim, rnd: () => number): boolean => {
    if (sim.floors < 3) {
        return false;
    }
    const lobby = rnd() < 0.6;
    const from = lobby ? 0 : 1 + pick(rnd, sim.floors - 1);
    const to = lobby ? 1 + pick(rnd, sim.floors - 1) : 0;
    return spawn(sim, from, to, 4) > 0;
};

export interface EventResult {
    text: string; // for the toast
    tone: string;
}

/** a special event of the plan happens now; returns what to tell the player */
export const runEvent = (sim: Sim, id: EventId, rnd: () => number): EventResult | null => {
    const top = sim.floors - 1;
    if (top < 2) {
        return null;
    }
    switch (id) {
        case "moving": {
            // trolleys with furniture, all from one upper floor down to the lobby
            const from = 2 + pick(rnd, top - 1);
            let n = 0;
            for (let i = 0; i < 3; i++) {
                n += spawn(sim, from, 0, 1, false, "cart");
            }
            return n ? { text: `📦 Moving day! Trolleys with furniture wait on floor ${from}.`, tone: "surge" } : null;
        }
        case "party": {
            // a crowd goes up to a party, and an hour later (in the game: a minute) some of it needs to come back
            const to = 1 + pick(rnd, top);
            const n = spawn(sim, 0, to, 6);
            return n ? { text: `🎉 Office party on floor ${to}! A crowd waits in the lobby.`, tone: "surge" } : null;
        }
        case "delegation": {
            // important guests in a row
            let n = 0;
            for (let i = 0; i < 3; i++) {
                n += spawn(sim, 0, 1 + pick(rnd, top), 1, true);
            }
            return n ? { text: "🎩 A VIP delegation arrives in the lobby: three crowns at once!", tone: "vip" } : null;
        }
        case "heat":
            sim.heatMs = HEAT_WAVE_MS;
            return { text: "🥵 Heat wave! People who arrive now are less patient.", tone: "bad" };
        case "power": {
            sim.powerMs = POWER_CUT_MS;
            const stuck = sim.passengers.filter(p => p.state === "riding").length;
            return {
                text: stuck
                    ? `⚡ Power cut! The cars stand still, ${stuck} ${stuck === 1 ? "person is" : "people are"} stuck inside.`
                    : "⚡ Power cut! The cars stand still for a while.",
                tone: "bad"
            };
        }
    }
    return null;
};

/** one or two cars go out of service at once (the second one only in a building with three cars or more) */
export const runBreakdown = (sim: Sim, double: boolean): number => {
    let n = breakDown(sim) === null ? 0 : 1;
    if (n && double && sim.cars.length >= 3 && breakDown(sim, false, true) !== null) {
        n++;
    }
    return n;
};

// ---- the automatic helpers -----------------------------------------------------------------

export interface AutoMemory {
    dispatchMs: number;
    cheerMs: number;
}

export const newAutoMemory = (): AutoMemory => ({ dispatchMs: 0, cheerMs: 0 });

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
    if (sim.alarmMs > 0) {
        return done;
    }
    if (bought.engineer) {
        sim.cars.forEach(c => {
            if (isDown(sim, c) && !c.called && callEngineer(sim, c.id)) {
                done.push("engineer");
            }
        });
    }
    mem.dispatchMs = Math.max(0, mem.dispatchMs - dtMs);
    mem.cheerMs = Math.max(0, mem.cheerMs - dtMs);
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
            }
        }
        mem.dispatchMs = 2000;
    }
    if (bought.concierge && mem.cheerMs <= 0) {
        const w = worst(0.3, true);
        if (w) {
            poke(sim, w.id, "click");
            done.push("cheer");
        }
        mem.cheerMs = bought.concierge >= 2 ? 3500 : 6000;
    }
    return done;
};
