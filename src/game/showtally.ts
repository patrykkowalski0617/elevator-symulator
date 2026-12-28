// What the bots count about the surprises and scenes of a run (longstudy.ts fills it, shows.driver.ts prints it). Not part of the game.
import { Sim } from "../simulation/engine";
import { CURIOSITIES } from "./curiosities";
import { offHours } from "./hours";
import { isDark } from "./clock";
import { CHAT_END_MS, JOKE_LAUGH_MS, isChat } from "./jokes";
import { ShowContext, showPossible } from "./showrunner";

type Count = { [id: string]: number };
export interface ShowTally {
    inHours: Count; // samples (one a second) in which it was its time of day
    possible: Count; // ...and it could have been drawn
    drawn: Count;
    shown: Count; // really seen
    due: Count; // the showings it should have had by its share (CuriosityState.due)
    gaveUp: Count; // a scene that waited for its place in vain
    talks: number[]; // for every joke and chat: the share of its words that were said (1 = all of them, the punchline too)
    open: { id: number; total: number; left: number; words: number }[]; // the talks going on
}
export const newTally = (): ShowTally => ({ inHours: {}, possible: {}, drawn: {}, shown: {}, due: {}, gaveUp: {}, talks: [], open: [] });
export const bump = (c: Count, id: string) => {
    c[id] = (c[id] || 0) + 1;
};
export const tallyPossible = (tally: ShowTally, c: ShowContext) => {
    CURIOSITIES.filter(x => !x.manual && x.weight > 0).forEach(x => {
        if (!offHours(x.id, c.hour) && (x.when === "any" || (x.when === "night") === isDark(c.hour))) {
            bump(tally.inHours, x.id);
            if (showPossible(c, x.id)) {
                bump(tally.possible, x.id);
            }
        }
    });
    tally.due = c.mem.cur.due;
};
/** every joke and chat from its first word: how far it got (the teller's time left is the measure; after the last word comes the laugh or a silence) */
export const followTalks = (tally: ShowTally, sim: Sim) => {
    sim.passengers.forEach(p => {
        if (p.jokeMs > 0 && p.jokeRole === 0 && !tally.open.some(o => o.id === p.id)) {
            tally.open.push({ id: p.id, total: p.jokeTotal, left: p.jokeMs, words: p.jokeTotal - (isChat(p.jokeIdx) ? CHAT_END_MS : JOKE_LAUGH_MS) });
        }
    });
    tally.open = tally.open.filter(o => {
        const p = sim.passengers.find(x => x.id === o.id);
        const on = !!p && (p.state === "waiting" || p.state === "boarding" || p.state === "riding");
        if (on && p!.jokeMs > 0) {
            o.left = p!.jokeMs;
            return true;
        }
        // (the last step of the clock may take the rest: a talk that ran out while he was still there was said to its end)
        tally.talks.push(on && o.left <= 500 ? 1 : Math.min(1, (o.total - o.left) / o.words));
        return false;
    });
};
