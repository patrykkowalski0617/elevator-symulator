import { isHushed } from "./clock";
import { GROWTH_AT } from "./runplan";
import { UPGRADES } from "./game";

/**
 * THE FINAL DIALOG ("The tower is complete": keep playing / new game) opens when ALL of this is true at once:
 *  1. every floor is built (the top floor, 10, has been reached: all of GROWTH_AT has happened),
 *  2. the shop is bought out (every upgrade at its last level),
 *  3. it is the empty night (clock.ts: isHushed) and the building has emptied out (nobody is left in the simulation).
 * Reaching floor 10 or buying the last upgrade alone never opens it: it waits for the first night that empties the building.
 * The nightly emptying of the building belongs to another instance; this is the only place that reads its result.
 */
export const towerComplete = (grown: number, bought: { [id: string]: number }, hour: number, peopleInBuilding: number): boolean =>
    grown >= GROWTH_AT.length &&
    UPGRADES.every(u => (bought[u.id] || 0) >= u.prices.length) &&
    isHushed(hour) &&
    peopleInBuilding === 0;
