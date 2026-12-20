import { Sim } from "../simulation/engine";

// THE OVERRUN LOBBY (like the overcrowded station of Mini Metro): a lobby that holds too many people for too long ends the week. It is a loss with a
// visible cause, and it is what happens to a player who does nothing. The limits per difficulty: how many people on one floor, for how long.
export const OVERRUN: { [diff: string]: { people: number; seconds: number } } = {
    easy: { people: 14, seconds: 60 },
    normal: { people: 12, seconds: 40 },
    hard: { people: 11, seconds: 35 }
};
/** the warnings (seconds left) that are told to the player once */
export const OVERRUN_WARN_LEFT = [20, 10, 5];

export interface OverrunState {
    since: { [floor: number]: number }; // seconds of the run when the floor went over the limit
    warned: { [floor: number]: number }; // how many warnings of the list were told for this floor
    floor: number; // the floor that is closest to the end now (-1: none)
    left: number; // seconds that floor has left (Infinity: none)
    lastT: number;
}
export const newOverrun = (): OverrunState => ({ since: {}, warned: {}, floor: -1, left: Infinity, lastT: 0 });

/** people waiting in the lobby of this floor (both sides): the ones who are still walking in do not count yet */
export const lobbyPeople = (sim: Sim, floor: number): number => sim.passengers.filter(p => p.state === "waiting" && p.from === floor && p.arriveMs <= 0).length;

/**
 * Call it every beat. Returns the floor that is overrun for good (the week ends) or -1, and the floor that is told a warning now (or -1).
 */
export const stepOverrun = (st: OverrunState, sim: Sim, t: number, diff: string): { lost: number; warn: number; left: number } => {
    const lim = OVERRUN[diff] || OVERRUN.normal;
    st.lastT = t;
    let lost = -1;
    let warn = -1;
    let left = Infinity;
    let leftFloor = -1;
    for (let f = 0; f < sim.floors; f++) {
        if (lobbyPeople(sim, f) >= lim.people) {
            if (st.since[f] === undefined) {
                st.since[f] = t;
                st.warned[f] = 0;
            }
            const l = lim.seconds - (t - st.since[f]);
            if (l <= 0) {
                lost = f;
            }
            if (l < left) {
                left = l;
                leftFloor = f;
            }
            const w = st.warned[f] || 0;
            if (w < OVERRUN_WARN_LEFT.length && l <= OVERRUN_WARN_LEFT[w]) {
                st.warned[f] = w + 1;
                warn = f;
            }
        } else if (st.since[f] !== undefined) {
            delete st.since[f]; // the lobby cleared: the count starts again
            delete st.warned[f];
        }
    }
    st.floor = leftFloor;
    st.left = left;
    return { lost, warn, left };
};
