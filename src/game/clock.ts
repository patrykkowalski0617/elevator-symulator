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

/** the dead of the night: from 1:00 to 5:00 hardly anybody uses the elevator */
export const isNight = (hour: number): boolean => hour >= 1 && hour < 5;

/** morning: everybody leaves for work, evening: everybody comes home */
export const flowAt = (timeS: number): "morning" | "day" | "evening" => rushAt(hourAt(timeS)) || "day";
