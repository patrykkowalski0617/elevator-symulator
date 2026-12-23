// THE THROUGHPUT OF THE BUILDING. One honest rule instead of the hidden levers (the thermostat of the arrivals, the valve, the kinder start, the forgiving
// of the give-up waves): the game knows how many people the cars can carry in a minute, and lets one more person in only when the building can serve
// him. Nobody's patience is touched, the bar is not steered: if the cars are saturated, the person simply does not come (yet).
//
//   L      people in the building now (waiting, riding, leaving, the ones of the scenes: everybody who is in sim.passengers)
//   mu     the throughput: people per minute the cars can carry (cars, floors, drives, the cars that are out of service)
//   W      the wait the building is built for, in seconds (THE ONE FROZEN NUMBER, see AGENT_BRIEF.md)
//   Lmax   = mu * W / 60 (Little's law: the people in a system = the rate they are served at times the time they stay)
//
// A person comes in only when L < Lmax. At night the same arithmetic empties the building: nobody comes in when L / mu (the time to carry everybody
// away) does not fit in the time left before the hush, so the building is empty when the hush starts, and no timer is needed.
import { CAR_CAPACITY, DOOR_OPEN_MS, DOOR_CLOSE_MS, BOARD_MS, MAX_SPEED, SPEED_STEP } from "../simulation/engine";

/** THE FROZEN NUMBER: the wait (seconds) the building is built for. Set by the study (BALANCE_STUDY.md), not moved afterwards to tune other things. */
export const BUILT_FOR_WAIT_S = 30;
/** the seconds a car needs to clear a floor-and-lobby trip beyond the driving: the doors twice, the boarding, one more stop on the way */
const STOP_S = (DOOR_OPEN_MS + DOOR_CLOSE_MS) / 1000;
const ACCEL_LOSS_S = 1.5; // starting and braking, per leg
const LOAD_SHARE = 0.75; // an average cabin is not full

/** people per minute one car carries between the lobby and the floors of a building of this height */
export const carThroughput = (floors: number, speedLevel: number, boardScale = 1): number => {
    const mean = Math.max(1, (floors - 1) / 2); // the mean floor of a trip from the lobby (floors counted from 0)
    const drive = (2 * mean) / (MAX_SPEED * (1 + SPEED_STEP * speedLevel));
    // the door operators (boardScale) make the doors and the boarding faster; the drives make the driving faster
    const cycle = (STOP_S * 2 + (CAR_CAPACITY * BOARD_MS) / 1000) * boardScale + 2 * ACCEL_LOSS_S + drive;
    return (60 * CAR_CAPACITY * LOAD_SHARE) / cycle;
};

/** people per minute the whole building can carry: the cars that stand and work (a broken one is not counted) */
/** the group control (parking) sends the idle cars where the next calls come from: a few per cent more people carried */
export const PARKING_GAIN = 1.08;
export const buildingThroughput = (workingCars: number, floors: number, speedLevel: number, boardScale = 1, parking = false): number =>
    workingCars * carThroughput(floors, speedLevel, boardScale) * (parking ? PARKING_GAIN : 1);

export const maxPeople = (mu: number, waitS: number = BUILT_FOR_WAIT_S): number => Math.max(2, (mu * waitS) / 60);

/** the cars never reach the theory: the time to carry everybody away is counted twice over, plus the walk out */
export const DRAIN_SAFETY = 2;
export const DRAIN_WALK_S = 14;

/** how long (seconds) the cars need to carry away L people */
export const drainSeconds = (people: number, mu: number): number => (mu > 0 ? (60 * people) / mu : Infinity);

/**
 * Does one more person (or group) come in now?
 * @param people L, everybody in the building now
 * @param mu the throughput, people per minute
 * @param secondsToHush the seconds left before the empty night starts (0 or less: it is on)
 * @param count the size of the group
 */
export const admit = (people: number, mu: number, secondsToHush: number, count = 1): boolean => {
    if (secondsToHush <= 0) {
        return false;
    }
    if (people + count > maxPeople(mu)) {
        return false;
    }
    // the night: everybody inside must be carried away before the hush (plus a few seconds for the walk out)
    return DRAIN_SAFETY * drainSeconds(people + count, mu) + DRAIN_WALK_S <= secondsToHush;
};
