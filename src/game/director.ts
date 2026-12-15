import { Level, LEVELS } from "./levels";
import { flowAt } from "./game";

// The director of the one long game (see DESIGN_LONG_GAME.md): it decides, from the
// time of the run alone, how big the building is, how many people come and which
// things may happen. Pure functions: the simulation and the bots use the same ones.

export const ERA_S = 360; // one era: six minutes

export interface Era {
    floors: number;
    perFloor: number; // groups of people per minute for every floor
    vip: number; // seconds between VIPs, 0 = none
    specials: ("wheelchair" | "stroller" | "cart")[];
    kids: boolean;
    breakdowns: boolean;
    alarms: boolean;
}

// the first ninety seconds of every run are the same and calm: nothing but ordinary people
export const OPENING_S = 90;

export const ERAS: Era[] = [
    { floors: 5, perFloor: 1.3, vip: 0, specials: ["wheelchair", "stroller"], kids: false, breakdowns: false, alarms: false },
    { floors: 7, perFloor: 1.4, vip: 60, specials: ["wheelchair", "stroller"], kids: false, breakdowns: true, alarms: false },
    { floors: 9, perFloor: 1.5, vip: 45, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: false },
    { floors: 11, perFloor: 1.55, vip: 40, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true },
    { floors: 13, perFloor: 1.6, vip: 35, specials: ["wheelchair", "stroller", "cart"], kids: true, breakdowns: true, alarms: true }
];

export const RUN_S = ERAS.length * ERA_S; // the whole run: thirty minutes

export const eraIndexAt = (timeS: number) => Math.min(ERAS.length - 1, Math.floor(timeS / ERA_S));
export const eraAt = (timeS: number): Era => ERAS[eraIndexAt(timeS)];

/** the level the engine sees now: the building as it is at this moment */
export const levelAt = (timeS: number): Level => ({
    ...LEVELS[LEVELS.length - 1],
    id: "endless",
    floors: eraAt(timeS).floors,
    durationS: 0,
    goal: 0
});

const RUSH = 1.8;
const QUIET = 0.7;

/**
 * groups of people per minute: it grows with the size of the building, and a little
 * inside every era (the new floors fill up), then it stays where it is (the last era is the plateau)
 */
export const crowdLong = (timeS: number): number => {
    const i = eraIndexAt(timeS);
    const era = ERAS[i];
    const within = i === ERAS.length - 1 && timeS >= RUN_S ? 1 : (timeS % ERA_S) / ERA_S;
    const rhythm = flowAt(levelAt(timeS), timeS) === "day" ? QUIET : RUSH;
    return era.floors * era.perFloor * (0.85 + 0.3 * within) * rhythm;
};
