import { DAY_START_H, ENDLESS_S_PER_H } from "./clock";
import { BED_END_S } from "./bedtime";
import { Fx, Lab, Resolved, SeasonId, WEATHER_BY_ID, WeatherId, conditionsFor, isCold, mixFx, roll, weatherTempC, windDirection } from "./weather";

// THE SKY OF BEDTIME: a northern town late in the year. It is night most of the time, with a long evening and a long morning and a short day between them, and
// every next day is a little darker (weather.ts, skyHour: a day shorter than TWILIGHT_BELOW has the long twilight). The clock of the game is not touched.
// Half of the time something falls (soft rain, or rain by the bucket); the other half a soft wind blows, fog comes in or the sky is clear. From the middle of the run the autumn turns into winter and the rain into snow. No
// storm, no blizzard, no rainbow. Everything changes slowly, and around noon the clouds open a little, so that the sun is seen for a short while.

/** the hours of daylight on the first day and at the end of the run */
export const BED_DAY_H: [number, number] = [4.5, 2.5];
export const bedDayH = (timeS: number): number => BED_DAY_H[0] + (BED_DAY_H[1] - BED_DAY_H[0]) * Math.min(1, Math.max(0, timeS) / BED_END_S);

/** a weather lasts half a day of the clock (two minutes), and for half of that time the sky is on its way from the one before */
export const BED_SLOT_H = 12;
export const BED_CHANGE_H = 6;
/** the autumn turns into winter between these seconds of the run */
export const BED_WINTER_S: [number, number] = [720, 960];

const LOOKS: { [id: string]: Fx } = {
    rain: { ...WEATHER_BY_ID.rain.fx, rain: 0.6 },
    monsoon: { ...WEATHER_BY_ID.rain.fx, deck: 0.9, dark: 0.3, rain: 1 }, // a downpour, without the gusts of the monsoon
    wind: { ...WEATHER_BY_ID.wind.fx, deck: 0.3, wind: 0.4 },
    fog: WEATHER_BY_ID.fog.fx,
    snow: WEATHER_BY_ID.snow.fx
};
/** what falls (half of the slots) and what does not (the other half) */
const WET: WeatherId[] = ["rain", "rain", "monsoon"];
const WET_WINTER: WeatherId[] = ["snow"];
const DRY: WeatherId[] = ["wind", "fog", "sunny"];
const pickOf = (list: WeatherId[], r: number): WeatherId => list[Math.min(list.length - 1, Math.floor(r * list.length))];
const falls = (id: WeatherId): boolean => WET.includes(id) || WET_WINTER.includes(id);

const smooth = (x: number): number => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};
const absHour = (timeS: number): number => DAY_START_H + 1 + Math.max(0, timeS) / ENDLESS_S_PER_H;
const secondOfSlot = (slot: number): number => (slot * BED_SLOT_H - DAY_START_H - 1) * ENDLESS_S_PER_H;

/** the weather of a slot. Of the two halves of every day one is wet and one is dry (the dice say which), so half of the time something falls. The run begins in the rain, the sound people fall asleep to most easily */
export const bedWeather = (seed: number, slot: number): WeatherId => {
    if (slot <= 0) {
        return "rain";
    }
    const day = Math.floor(slot / 2);
    const wetFirst = day === 0 || roll(seed, day, 6) < 0.5;
    const wet = (slot % 2 === 0) === wetFirst;
    return pickOf(!wet ? DRY : secondOfSlot(slot) >= BED_WINTER_S[0] ? WET_WINTER : WET, roll(seed, slot, 5));
};

/** the clouds open round noon (from 10 to 14): 0..1 */
export const noonGap = (hour: number): number => smooth(1 - Math.abs(hour - 12) / 2);

export const resolveBedtime = (timeS: number, seed: number, lab: Lab = {}): Resolved => {
    const gh = absHour(timeS);
    const hour = gh % 24;
    const slot = Math.floor(gh / BED_SLOT_H);
    const weather = lab.weather || bedWeather(seed, slot);
    const prev = lab.weather || (slot > 0 ? bedWeather(seed, slot - 1) : weather);
    const way = (gh - slot * BED_SLOT_H) / BED_CHANGE_H; // how far the change has got: 0..1 and on
    const blend = prev === weather ? 1 : smooth(way);
    const winter = smooth((timeS - BED_WINTER_S[0]) / (BED_WINTER_S[1] - BED_WINTER_S[0]));
    const season: SeasonId = winter >= 1 ? "winter" : "autumn";
    const lookOf = (id: WeatherId): Fx => LOOKS[id] || WEATHER_BY_ID[id].fx;
    const fx = mixFx(lookOf(prev), lookOf(weather), blend);
    // the clouds come before the rain and stay after it: what falls comes in the second half of the change and goes in the first, so that wet and dry last equally long
    if (falls(prev) !== falls(weather)) {
        const wet = falls(weather) ? smooth(way * 2 - 1) : 1 - smooth(way * 2);
        const look = lookOf(falls(weather) ? weather : prev);
        fx.rain = look.rain * wet;
        fx.snow = look.snow * wet;
    }
    const gap = noonGap(hour);
    (["deck", "dark", "gray", "fog"] as Array<keyof Fx>).forEach(k => (fx[k] *= 1 - 0.65 * gap));
    (["rain", "snow"] as Array<keyof Fx>).forEach(k => (fx[k] *= 1 - 0.5 * gap));
    const dayH = bedDayH(timeS);
    const windDir = lab.windDir || windDirection(seed);
    const temp = (s: SeasonId): number => weatherTempC(s, prev, hour) + (weatherTempC(s, weather, hour) - weatherTempC(s, prev, hour)) * blend;
    const tempC = Math.round((temp("autumn") + (temp("winter") - temp("autumn")) * winter) * 2) / 2;
    return {
        season,
        cond: conditionsFor(season, fx, tempC, hour, dayH, windDir),
        windDir,
        tempC,
        cold: isCold(tempC),
        dayH,
        next: "winter",
        sblend: winter >= 1 ? 0 : winter,
        weather,
        prev,
        blend,
        fx
    };
};
