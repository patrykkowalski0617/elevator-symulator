// THE STAGES (GAME_PROFILE.md): one game is seven stages, one for every height of the tower: the tower up to floor 4, then up to floor 5 ... up to floor 10.
// A stage lasts one day of the clock (not a day of the week: the user, the tower does not grow by a floor a day for real; there are no weekday names). A STAGE
// IS A LEVEL: it starts at 5:00 in the morning, has its two rushes,
// and ends in the night, when the building has emptied out. The night is the closing of the level: the summary with the stars of the day, the new floor,
// the choice of a strategy for tomorrow, the shop. The game waits on that screen until the player starts the next day.
// A lost stage is played again from the night before it (the building and the coins of that night). The game is won in the night of the last stage.
// (the code still says "day" for a stage: one stage is one day of the clock)
import { ENDLESS_S_PER_H, DAY_START_H } from "./clock";
import { t } from "../i18n";

/** seconds of one day of the clock (05:00 to 05:00) */
export const DAY_S = 24 * ENDLESS_S_PER_H;
export const WEEK_DAYS = 7;
/** the top floor of the tower in the first stage (floors count from 0: five floors are "the tower up to floor 4") */
export const FIRST_TOP_FLOOR = 4;
/** the top floor of the tower during this stage */
export const topFloorOf = (stage: number): number => FIRST_TOP_FLOOR + Math.max(0, Math.min(WEEK_DAYS - 1, stage));
/** "Stage 2" */
export const stageName = (stage: number): string => t("Stage {0}", Math.max(0, Math.min(WEEK_DAYS - 1, stage)) + 1);
/** "the tower up to floor 5" */
export const stageTower = (stage: number): string => t("the tower up to floor {0}", topFloorOf(stage));

/** the day (level) of this second of the run: 0 = Monday, from 05:00 to 05:00 */
export const dayIndexAt = (timeS: number): number => Math.max(0, Math.floor(timeS / DAY_S));
/** the second of the run the morning of this day starts at (05:00) */
export const morningAt = (day: number): number => day * DAY_S;
/** the hour of the clock the night closes the day at: 02:30, when the building is empty and the new floor is built (GROWTH_AT in runplan.ts) */
export const NIGHT_H = 2.5;
/** the second of the run the night of this day comes at */
export const nightAt = (day: number): number => day * DAY_S + (24 + NIGHT_H - (DAY_START_H + 1)) * ENDLESS_S_PER_H;
/** the night waits at most this long for the last people to leave (and for the floor that waits for a broken car to be repaired) */
export const NIGHT_WAIT_S = 15;
/** the end of the game: the night of the last stage */
export const WEEK_END_S = nightAt(WEEK_DAYS - 1);

/** THE GOAL OF THE DAY, shown in the HUD from the morning: survive to the night (one star), with the bar at 50 or more (two), at 75 or more (three) */
export const STAR_BAR = [50, 75];
export const dayStars = (satAtNight: number, survived = true): number => (!survived ? 0 : 1 + (satAtNight >= STAR_BAR[0] ? 1 : 0) + (satAtNight >= STAR_BAR[1] ? 1 : 0));
export const goalText = (sat: number): string =>
    sat >= STAR_BAR[1] ? t("On course for ★★★") : sat >= STAR_BAR[0] ? t("★★ now · {0}% for ★★★", STAR_BAR[1]) : t("★ now · {0}% for ★★", STAR_BAR[0]);

/** what one day was like: the numbers the night summary shows */
export interface DayReport {
    day: number;
    stars: number;
    sat: number;
    delivered: number;
    gaveUp: number;
    avgWaitS: number;
    vipOk: number;
    vipLost: number;
    coins: number;
    floors: number; // the floors after the night (the new one included)
    newFloor: boolean;
}

/** the counters of the game at the morning of a day, so that the night can tell what this day alone brought */
export interface DayStart {
    delivered: number;
    gaveUp: number;
    waitTotalMs: number;
    vipDelivered: number;
    vipLost: number;
}
export const dayStartOf = (g: DayStart): DayStart => ({ delivered: g.delivered, gaveUp: g.gaveUp, waitTotalMs: g.waitTotalMs, vipDelivered: g.vipDelivered, vipLost: g.vipLost });

export const reportOf = (day: number, g: DayStart & { satisfaction: number; coins: number }, start: DayStart, floors: number, newFloor: boolean): DayReport => {
    const delivered = g.delivered - start.delivered;
    return {
        day,
        stars: dayStars(g.satisfaction),
        sat: Math.round(g.satisfaction),
        delivered,
        gaveUp: g.gaveUp - start.gaveUp,
        avgWaitS: delivered > 0 ? Math.round((g.waitTotalMs - start.waitTotalMs) / delivered / 1000) : 0,
        vipOk: g.vipDelivered - start.vipDelivered,
        vipLost: g.vipLost - start.vipLost,
        coins: Math.floor(g.coins),
        floors,
        newFloor
    };
};

/** a line for the stars: ★★☆ */
export const starLine = (n: number, of = 3): string => "★".repeat(Math.max(0, n)) + "☆".repeat(Math.max(0, of - n));
