import { ENDLESS_S_PER_H, DAY_START_H } from "./clock";
import { DAY_S, WEEK_DAYS, nightAt } from "./week";
import { Passenger, Sim, YAWNABLE, moodOf } from "../simulation/engine";
import { pickYawn, yawnParts } from "./sound";

// BEDTIME: the mode to fall asleep to. It is Easy with a few things switched off (nothing can be lost, no fire alarm and no power cut, no cards to answer) and a few sleepy
// ones added (yawns, a sleepwalker every night, the gardener every day, a long northern night, slow rain and snow). Everything the mode knows is here and in
// bedtimeSky.ts; the rest of the game only asks isBedtime(). Easy, Normal and Hard never enter any of these branches.
//
// The idea: the brain is kept lightly busy and is told again and again that the thing is closed. A rush comes and is carried away, the night empties the
// building, the cars park; then once more, a little darker every day; and at the end the tower itself goes to sleep.

let on = false;
export const isBedtime = (): boolean => on;
export const setBedtime = (v: boolean) => {
    on = v;
};

export const BEDTIME_NAME = "Bedtime mode";

// ---- the timetable ------------------------------------------------------------------------------------------------------------

/** the tower lives through the seven days of an ordinary game (about 28 minutes); then it stands still for one more day (4 minutes), and in the night of
 *  that day, when the building is empty, it goes to sleep */
export const BED_LAST_DAY = WEEK_DAYS;
export const BED_END_S = nightAt(BED_LAST_DAY);
/** the whole tower fades out (the sounds and the light) in this many seconds before the last screen comes */
export const BED_FADE_S = 12;
/** the nights the tower has lived through by this second of the run */
export const nightsOf = (timeS: number): number => Math.max(0, Math.floor((timeS + DAY_S - nightAt(0)) / DAY_S));

// ---- the presents: the elevator music ---------------------------------------------------------------------------------------------

/** the second, calmer level of the elevator music comes by itself at this second of the run */
export const MUSIC_2_S = 14 * 60;
export const giftMusic = (timeS: number): number => (timeS >= MUSIC_2_S ? 2 : 1);
/** this item of the shop is a present in this mode: it cannot be bought, it comes by itself */
export const isGift = (upgradeId: string): boolean => on && upgradeId === "music";

/** the hum of the rain, the wind and the snow is a little lower in this mode (sound.ts, setWeatherTone); still above what a phone speaker cannot play */
export const BED_WEATHER_TONE = 0.85;

// ---- what does not happen -----------------------------------------------------------------------------------------------------------

/** no power cut (and no fire alarm: `gentle` in director.ts); the cars do break down, as always. These events are taken out of the plan of the run */
export const BED_NO_EVENTS = ["power"];
/** loud or cross surprises are out; the sleepwalker and the gardener are not drawn, they have a timetable of their own here (stepBedtime) */
const NOT_DRAWN = ["quarrel", "drill", "railing", "sleeper", "plant"];
export const bedtimeDraws = (id: string): boolean => !on || !NOT_DRAWN.includes(id);

// ---- the yawns -----------------------------------------------------------------------------------------------------------------------

/** a yawn lasts as long as its recording: the head grows with the breath in and shrinks with the breath out (StickMan.tsx); a moment more, so that it is not cut */
const startYawn = (p: Passenger) => {
    p.yawnNo = pickYawn();
    const { a, b } = yawnParts(p.yawnNo);
    p.yawnMs = (a + b) * 1000 + 300;
};
/** somebody yawns this often (seconds, drawn anew every time) */
export const YAWN_GAP_S: [number, number] = [8, 12];
/** a yawn is catching: each of the (at most two) people next to him yawns too with this chance, a moment later. They do not pass it on */
export const YAWN_CATCH = 0.5;
export const YAWN_CATCH_MS: [number, number] = [1200, 3200];
/** nobody yawns again before this */
const YAWN_REST_MS = 25000;

const mayYawn = (sim: Sim, p: Passenger): boolean =>
    (p.state === "riding" || (p.state === "waiting" && p.arriveMs <= 0)) &&
    (p.kind === "person" || p.kind === "elder" || p.kind === "kid") &&
    !p.sleeping &&
    !p.held &&
    (p.yawnMs === undefined || p.yawnMs <= -YAWN_REST_MS) &&
    p.yawnInMs === undefined &&
    YAWNABLE.includes(moodOf(sim, p));

const nextTo = (a: Passenger, b: Passenger): boolean =>
    a.id !== b.id && a.state === b.state && (a.state === "riding" ? a.carId === b.carId : a.from === b.from && a.side === b.side);

const between = ([from, to]: [number, number], rnd: () => number): number => from + (to - from) * rnd();

let heard = 0;
/** is this yawn heard? In this mode people yawn all the time, and only about every third yawn has a sound (in the other modes every one, as always) */
export const yawnHeard = (): boolean => !on || heard++ % 3 === 0;

// ---- the timetable of the sleepy ones ------------------------------------------------------------------------------------------------

export interface BedtimeState {
    yawnAt: number;
    day: number; // the day the errands below are drawn for
    sleepers: number[]; // the seconds of the run when a sleepwalker comes out of his flat
    plantAt: number; // the second when the gardener is due (Infinity: he has been)
}
export const newBedtime = (): BedtimeState => ({ yawnAt: 6, day: -1, sleepers: [], plantAt: Infinity });

/** the second of the run of this hour of this day (the hours after midnight go on past 24) */
export const secondOf = (day: number, hour: number): number => day * DAY_S + (hour - DAY_START_H - 1) * ENDLESS_S_PER_H;

/** the hours of the errands: they are all done before the building empties for the night */
export const SLEEPER_HOURS: [number, number] = [22, 24.5];
export const SLEEPER_EVENING: [number, number] = [19.5, 21];
export const PLANT_HOURS: [number, number] = [10.5, 12];
const PLANT_LAST_HOUR = 13.5;
const SLEEPER_LAST_HOUR = 25; // later than one in the night he would not be home before the building empties

/**
 * One beat of the mode. It makes people yawn (and passes the yawn on), and says which sleepy one is due now: "sleeper" (every night, on every other day two of
 * them) or "plant" (every day). The caller starts it and calls `done`; what cannot start now is asked for again on the next beat.
 */
export const stepBedtime = (st: BedtimeState, sim: Sim, t: number, dtMs: number, rnd: () => number): { due: "sleeper" | "plant" | null; done: () => void } => {
    sim.passengers.forEach(p => {
        p.hopper = false; // nobody jumps over the railing: the fed-up ones take the stairs like everybody else
        if (p.yawnMs !== undefined) {
            p.yawnMs -= dtMs;
        }
        if (p.yawnInMs !== undefined) {
            p.yawnInMs -= dtMs;
            if (p.yawnInMs <= 0) {
                p.yawnInMs = undefined;
                startYawn(p);
            }
        }
    });
    if (t >= st.yawnAt) {
        const list = sim.passengers.filter(p => mayYawn(sim, p));
        if (list.length) {
            const first = list[Math.floor(rnd() * list.length)];
            startYawn(first);
            list.filter(p => nextTo(first, p))
                .slice(0, 2)
                .forEach(p => {
                    if (rnd() < YAWN_CATCH) {
                        p.yawnInMs = between(YAWN_CATCH_MS, rnd);
                    }
                });
            st.yawnAt = t + between(YAWN_GAP_S, rnd);
        }
    }
    const day = Math.max(0, Math.floor(t / DAY_S));
    if (day !== st.day) {
        st.day = day;
        st.sleepers = [secondOf(day, between(SLEEPER_HOURS, rnd))];
        if (day % 2 === 1) {
            st.sleepers.unshift(secondOf(day, between(SLEEPER_EVENING, rnd)));
        }
        st.plantAt = secondOf(day, between(PLANT_HOURS, rnd));
    }
    if (t > secondOf(day, SLEEPER_LAST_HOUR)) {
        st.sleepers = [];
    }
    if (st.sleepers.length && t >= st.sleepers[0]) {
        return { due: "sleeper", done: () => st.sleepers.shift() };
    }
    if (t >= st.plantAt) {
        if (t > secondOf(day, PLANT_LAST_HOUR)) {
            st.plantAt = Infinity; // no quiet lobby today: he comes tomorrow
        } else {
            return { due: "plant", done: () => (st.plantAt = Infinity) };
        }
    }
    return { due: null, done: () => undefined };
};

/** the last night has come: nobody new comes in any more */
export const lastNight = (t: number): boolean => t >= BED_END_S;
/** the tower goes to sleep: it is the last night, and the building is empty */
export const fallsAsleep = (sim: Sim, t: number): boolean => lastNight(t) && sim.passengers.length === 0;
