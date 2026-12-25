import { ARRIVE_MS, Sim, spawn } from "../../simulation/engine";
import { COSTUMED, applyCuriosity, isScene, isSky, sceneTarget } from "../../game/curiosities";
import { AMBIENT_EVENT } from "./AmbientLife";
import { SceneId, playScene } from "../floor/scenes";

/** shows one of the little surprises (the same for the game and for the test lab); false when it cannot be shown now */
export const launchSurprise = (sim: Sim, id: string, rnd: () => number, force = false, at?: { floor: number; side: "left" | "right" }): boolean => {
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
        if (id === "mop") {
            // the cleaner always comes in from the street on the ground floor and takes the stairs up to the first of the floors he mops (place.floor)
            playScene({ id: "mop", floor: 0, side: "left", from: place.floor, force });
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
        const fromGround = id === "shopper" || id === "courier" || id === "dogwalker";
        const p = lone(fromGround ? 0 : 1, fromGround ? 2 : 0);
        if (id === "charger") {
            p.phoned = true; // the battery ran flat on the phone they were looking at
        }
        if (id === "quarrel" || id === "joke" || id === "chat") {
            const q = lone(1, 0);
            q.side = p.side;
            if (id === "quarrel") {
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
