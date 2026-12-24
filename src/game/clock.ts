// ---- the day ------------------------------------------------------------
// A residential tower that lives through a whole day in four minutes, again
// and again (the clock starts at 5:00). People leave for work between 6 and 9 and come home between 15 and 18.
// A module of its own, so that the plan of the run (runplan.ts) can read the clock without importing the rules of the game.
export const DAY_START_H = 4;
export const ENDLESS_S_PER_H = 10;
export const MORNING_RUSH: [number, number] = [6, 9];
export const EVENING_RUSH: [number, number] = [15, 18];
/** the hour of the day (0..24) this many seconds into the game */
export const hourAt = (timeS: number): number => (DAY_START_H + 1 + timeS / ENDLESS_S_PER_H) % 24;

/** the day of the run (0 = the first, which is a Monday): thirty minutes are seven and a half days, a whole week */
export const dayAt = (timeS: number): number => Math.floor((DAY_START_H + 1 + timeS / ENDLESS_S_PER_H) / 24);
/** 0 = Monday ... 4 = Friday, 5 = Saturday, 6 = Sunday */
export const weekdayAt = (timeS: number): number => dayAt(timeS) % 7;
export const isWeekend = (timeS: number): boolean => weekdayAt(timeS) >= 5;

export const rushAt = (hour: number): "morning" | "evening" | null =>
    hour >= MORNING_RUSH[0] && hour < MORNING_RUSH[1]
        ? "morning"
        : hour >= EVENING_RUSH[0] && hour < EVENING_RUSH[1]
        ? "evening"
        : null;

/** the sun is down: the hall lamps are on and the windows are gray (the same hours as the sky of the building, BuildingSky.tsx) */
export const isDark = (hour: number): boolean => hour < 6.3 || hour >= 17.7;

/** the dead of the night: from 1:00 to 5:00 hardly anybody uses the elevator */
export const isNight = (hour: number): boolean => hour >= 1 && hour < 5;

/** a building in a big city: after the evening the traffic thins out but does not stop; people come home from a party or a late shift until about 2:00 */
export const isLateNight = (hour: number): boolean => hour >= 22 || hour < HUSH_FROM_H;
/** THE EMPTY NIGHT: from 2:00 to 4:30 (25 s) nobody new comes in (no arrivals, no guests, no events with people), so that every night the building empties out
 *  completely, for a moment at least (that is when the group control sends the cars home): a rule of the game on every difficulty.
 *  The user: "the building empties too early, the player is bored": it was 23:54-4:12 (and the drain emptied it hours before that). */
export const HUSH_FROM_H = 2;
export const HUSH_TO_H = 4.5;
export const isHushed = (hour: number): boolean => hour >= HUSH_FROM_H && hour < HUSH_TO_H;
/** the seconds of the clock left before the hush starts (0 while it is on) */
export const secondsToHush = (timeS: number): number => {
    const hour = hourAt(timeS);
    if (isHushed(hour)) {
        return 0;
    }
    return ((HUSH_FROM_H - hour + 24) % 24) * ENDLESS_S_PER_H;
};

/** morning: everybody leaves for work, evening: everybody comes home */
export const flowAt = (timeS: number): "morning" | "day" | "evening" => rushAt(hourAt(timeS)) || "day";
