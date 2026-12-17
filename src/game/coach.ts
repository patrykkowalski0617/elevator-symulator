import { Sim } from "../simulation/engine";
import { GameState } from "./game";

// The opening teaches the actions one at a time, only when the moment for each has come, and stops teaching an action the moment the
// player has done it once. Nothing here changes the game: it only says what could be done now.
export interface Learned {
    cheer: boolean;
    send: boolean;
    shop: boolean;
}
export const newLearned = (): Learned => ({ cheer: false, send: false, shop: false });

const TEACH_UNTIL_S = 300; // after five minutes the player is left alone

/** the lesson for this moment, or null; also notes what the player has already done (the latches in `learned`) */
export const coachText = (sim: Sim, g: GameState, t: number, learned: Learned, touch: boolean): string | null => {
    if (sim.passengers.some(p => p.cheers > 0)) {
        learned.cheer = true;
    }
    if (sim.priority || sim.priorityCd > 0) {
        learned.send = true;
    }
    if (Object.keys(g.bought).some(k => g.bought[k] > 0)) {
        learned.shop = true;
    }
    if (t > TEACH_UNTIL_S) {
        return null;
    }
    if (g.delivered === 0 && t < 25) {
        return "Residents call a car by themselves. Watch the first one arrive.";
    }
    // somebody who has waited more than half of their patience, and has not been cheered yet
    const losing = sim.passengers.some(p => p.state === "waiting" && p.arriveMs <= 0 && p.cheers === 0 && p.waitedMs - p.soothedMs > p.patienceMs * 0.5);
    if (!learned.cheer && losing) {
        return touch ? "Somebody is losing patience (the bar over the head). Tap them: a kind word makes them wait longer." : "Somebody is losing patience (the bar over the head). Click them: a kind word makes them wait longer.";
    }
    if (!learned.send && g.delivered >= 2 && t > 40) {
        return touch ? "Press and hold a floor to send the nearest free car there at once." : "Right-click a floor to send the nearest free car there at once.";
    }
    return null;
};
