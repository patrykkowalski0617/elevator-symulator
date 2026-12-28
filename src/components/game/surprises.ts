import { ARRIVE_MS, Sim, spawn } from "../../simulation/engine";
import { socketSide } from "../../layout";
import { clearForEgg, eggFloors, eggPossible, startEgg } from "../../game/easteregg";
import {
    CAT_EPISODES,
    COSTUMED,
    applyCuriosity,
    busiestLobby,
    catComesHome,
    catEpisode,
    catHomeFloor,
    catLadyOut,
    catPlayed,
    catSceneOn,
    isScene,
    isSky,
    leakAt,
    leakFloor,
    sceneTarget,
    sleeperOut,
    startDrill
} from "../../game/curiosities";
import { CAT_RUN_S, SEARCH_S, happen } from "../floor/Happenings";
import { AMBIENT_EVENT } from "./AmbientLife";
import { SceneId, playScene } from "../floor/scenes";
import { callCleaner } from "../../game/cleaner";

/** shows one of the little surprises (the same for the game and for the test lab); false when it cannot be shown now */
export const launchSurprise = (sim: Sim, id: string, rnd: () => number, force = false, at?: { floor: number; side: "left" | "right" }): boolean => {
    if (id === "easteregg-winda" || id === "easteregg-wiertla") {
        const scene = id === "easteregg-winda" ? "winda" : "wiertla";
        if (!eggPossible() || sim.egg || sim.floors < eggFloors(scene)) {
            return false;
        }
        clearForEgg(sim);
        return startEgg(sim, scene, true);
    }
    if (NEW_ONES.includes(id)) {
        return newOne(sim, id, rnd, force, at);
    }
    if (isSky(id)) {
        window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: id }));
        return true;
    }
    if (isScene(id)) {
        const place = at || sceneTarget(id, sim.floors, rnd);
        if (id === "window" && force) {
            // the test lab makes the occasion: the window is opened by a guest of the queue, so a lone guest is already waiting in that lobby
            spawn(sim, place.floor, place.floor === 0 ? 1 : 0, 1);
            const g = sim.passengers[sim.passengers.length - 1];
            g.side = place.side;
            g.arriveMs = 0;
            g.waitedMs = 0;
            g.soothedMs = 0;
            g.patienceMs = Math.max(g.patienceMs, 30000);
            g.hopper = false;
        }
        if (id === "mop" && place.floor > 0) {
            return callCleaner(sim, place.floor); // upstairs he rides in the elevator: he mops when he is there
        } else {
            playScene({ id: id as SceneId, floor: place.floor, side: place.side, force });
        }
        return true;
    }
    if (force) {
        // the test lab makes the occasion: lone guests who are already waiting
        const lone = (from: number, to: number) => {
            spawn(sim, from, to, 1);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.waitedMs = 0;
            p.soothedMs = 0;
            p.patienceMs = Math.max(p.patienceMs, 30000);
            p.hopper = false; // a plain guest (a guest on the first floor is marked as a future jumper; the surprises want an ordinary one)
            return p;
        };
        // the pizza man comes in from the street; the cyclist rides down to work in the morning, up from the street the rest of the day
        const morning = sim.clockH >= 6 && sim.clockH < 9;
        const fromGround = id === "shopper" || id === "courier" || id === "dogwalker" || id === "pizza" || (id === "cyclist" && !morning);
        const p = lone(fromGround ? 0 : 1, fromGround ? 2 : 0);
        if (id === "charger") {
            p.phoned = true; // the battery ran flat on the phone they were looking at
        }
        if (id === "quarrel" || id === "joke" || id === "chat" || id === "hands") {
            const q = lone(1, 0);
            q.side = p.side;
            if (id === "quarrel" || id === "hands") {
                // the quarrelling neighbors come in together (curiosities.ts, COSTUMED): one party, both only just walking in
                q.group = p.group;
                q.arriveMs = ARRIVE_MS;
            }
        }
        // a part with a costume goes to somebody who is only just walking in (curiosities.ts, COSTUMED)
        if (COSTUMED.includes(id)) {
            p.arriveMs = ARRIVE_MS;
        }
        // the smelly guest is the one the lab has just made (not any guest who happens to be waiting somewhere else)
        if (id === "gas") {
            p.role = "gas";
            return true;
        }
        // the night shift of the lab goes at any hour (in a run it needs the late evening or the small hours)
        if (id === "nightshift") {
            p.role = "night";
            return true;
        }
        const ok = applyCuriosity(sim, id);
        if (ok && id === "railing") {
            p.patienceMs = 5000; // fed up in five seconds
        }
        return ok;
    }
    return applyCuriosity(sim, id);
};

// ---- the new scenes and guests (SCENES_PLAN.md) ------------------------------------------------------------------------------
const NEW_ONES = ["drill", "leak", "cat", "catrun", "catsearch", "cathome", "catlady", "sleeper"];

/** the people waiting in one lobby now */
const lineOf = (sim: Sim, floor: number, side: "left" | "right") => sim.passengers.filter(p => p.state === "waiting" && p.arriveMs <= 0 && p.from === floor && p.side === side);
/** the lobby on the left (the stairs, where the cat runs) with the longest line */
const longestLeftLine = (sim: Sim): number => {
    let best = 0;
    let most = -1;
    for (let f = 0; f < sim.floors; f++) {
        const n = lineOf(sim, f, "left").length;
        if (n > most) {
            most = n;
            best = f;
        }
    }
    return best;
};
/** the lab makes the occasion: two lone guests already waiting in that lobby */
const twoWaiting = (sim: Sim, floor: number, side: "left" | "right") => {
    for (let i = 0; i < 2; i++) {
        spawn(sim, floor, floor === 0 ? 1 : 0, 1);
        const g = sim.passengers[sim.passengers.length - 1];
        g.side = side;
        g.arriveMs = 0;
        g.waitedMs = 0;
        g.soothedMs = 0;
        g.patienceMs = Math.max(g.patienceMs, 30000);
        g.hopper = false;
    }
};

const newOne = (sim: Sim, id: string, rnd: () => number, force: boolean, at?: { floor: number; side: "left" | "right" }): boolean => {
    if (id === "cat") {
        // the episodes go round: the next one plays (the game picks it in useHeartbeat; this is for the lab)
        const ep = CAT_EPISODES[catEpisode()];
        const ok = newOne(sim, ep, rnd, force, at);
        if (ok) {
            catPlayed(ep);
        }
        return ok;
    }
    if (id === "sleeper") {
        return sleeperOut(sim, rnd); // any hour in the lab; in a run only at night (CURIOSITIES when, hours.ts)
    }
    if (id === "cathome") {
        return catComesHome(sim);
    }
    if (id === "catlady") {
        return catLadyOut(sim, rnd);
    }
    if (id === "catrun") {
        // the cat dashes past a line (the stairs are on the left): the line turns its heads
        const floor = at && !force ? at.floor : longestLeftLine(sim);
        if (force && !lineOf(sim, floor, "left").length) {
            twoWaiting(sim, floor, "left");
        }
        lineOf(sim, floor, "left").forEach(p => {
            if (!p.held && !p.pokeMood) {
                p.pokeMood = "catspot";
                p.pokeMs = 3500;
            }
        });
        catSceneOn(Date.now() + CAT_RUN_S * 1000 + 500);
        happen({ id: "catrun", floor, side: "left" });
        return true;
    }
    if (id === "catsearch") {
        const floor = catHomeFloor(sim.floors);
        const side = at && at.floor === floor ? at.side : "left";
        catSceneOn(Date.now() + SEARCH_S * 1000 + 500);
        happen({ id: "catsearch", floor, side });
        return true;
    }
    if (id === "drill") {
        // on a phone the left lobby has no windows: the neighbour drills there, in the middle of its bare wall
        let place = socketSide.left ? (lineOf(sim, longestLeftLine(sim), "left").length ? { floor: longestLeftLine(sim), side: "left" as const } : null) : busiestLobby(sim);
        if (!place && socketSide.left && force) {
            place = { floor: at ? at.floor : longestLeftLine(sim), side: "left" };
            twoWaiting(sim, place.floor, place.side);
        }
        if (!place) {
            if (!force) {
                return false;
            }
            place = at || sceneTarget("drill", sim.floors, rnd);
            twoWaiting(sim, place.floor, place.side);
        }
        startDrill(sim, place.floor, place.side);
        happen({ id: "drill", floor: place.floor, side: place.side });
        return true;
    }
    if (id === "leak") {
        // never on the top floor: the flat above is where the pipe burst
        if (sim.floors < 3) {
            return false;
        }
        const floor = Math.max(1, Math.min(leakFloor(sim.floors, rnd), sim.floors - 2));
        if (!leakAt(sim, floor)) {
            return false;
        }
        happen({ id: "leak", floor, side: "left" });
        return true;
    }
    return false;
};
