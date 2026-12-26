import { DAY_START_H, ENDLESS_S_PER_H } from "./clock";
import { BED_END_S } from "./bedtime";
import { findCountry } from "./countries";
import { Fx, Lab, Resolved, SeasonId, Settings, WEATHER_BY_ID, WeatherId, chances, conditionsFor, isCold, mixFx, resolveWeather, roll, seasonAt, weatherTempC, windDirection } from "./weather";

// THE SKY OF BEDTIME. The season and the weather are the ones the player chose in the weather tab of the catalog (the date, a country, the game's seasons, always
// one; and the blend), only slightly changed for a mode to fall asleep to:
// - the weathers that hum (rain, wind, snow) come a little more often than the player's odds say (HUM_BONUS). What he set to never still never comes;
// - they are the calm ones of their kind: no lightning (a storm is a downpour), no blizzard (a snowfall), no hard wind, no rainbow;
// - everything changes slowly, and around noon the clouds open a little, so that the sun is seen for a short while;
// - it is night most of the time, as in a town of the far north, with a long evening and a long morning, and every next day is a little darker (weather.ts,
//   skyHour: a day shorter than TWILIGHT_BELOW has the long twilight). The clock of the game is not touched.

/** the hours of daylight on the first day and at the end of the run */
export const BED_DAY_H: [number, number] = [4.5, 2.5];
export const bedDayH = (timeS: number): number => BED_DAY_H[0] + (BED_DAY_H[1] - BED_DAY_H[0]) * Math.min(1, Math.max(0, timeS) / BED_END_S);

/** a weather lasts half a day of the clock (two minutes), and for half of that time the sky is on its way from the one before */
export const BED_SLOT_H = 12;
export const BED_CHANGE_H = 6;

/** a weather that hums is this many times as likely as the player's odds say (before they are made to add up to 1 again) */
export const HUM_BONUS = 1.5;
const HUMS: WeatherId[] = ["showers", "rain", "monsoon", "storm", "wind", "snow", "blizzard"];
/** the wild weathers have a calm one of the same kind in their place */
const CALM: { [id: string]: WeatherId } = { storm: "monsoon", blizzard: "snow" };

const MAX_WIND = 0.4;
const lookOf = (id: WeatherId): Fx => {
    const f = WEATHER_BY_ID[id].fx;
    // a downpour without the gusts of the monsoon; a steady rain a little softer than by day
    return { ...f, rain: id === "rain" ? 0.6 : f.rain, wind: id === "monsoon" ? 0 : Math.min(MAX_WIND, f.wind), bolt: 0 };
};
const falls = (f: Fx): boolean => f.rain > 0 || f.snow > 0;

const smooth = (x: number): number => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};
const absHour = (timeS: number): number => DAY_START_H + 1 + Math.max(0, timeS) / ENDLESS_S_PER_H;
const secondOfSlot = (slot: number): number => Math.max(0, (slot * BED_SLOT_H - DAY_START_H - 1) * ENDLESS_S_PER_H);

/** the odds of the weathers in this mode: the player's own, with the bonus for what hums (they add up to 1) */
export const bedChances = (season: SeasonId, mix: Settings["mix"]): Array<[WeatherId, number]> => {
    const list = chances(season, mix).map(([id, p]) => [id, p * (HUMS.includes(id) ? HUM_BONUS : 1)] as [WeatherId, number]);
    const sum = list.reduce((a, [, p]) => a + p, 0);
    return list.map(([id, p]) => [id, p / sum] as [WeatherId, number]);
};

/** the weather of a slot, in the season the slot begins in */
export const bedWeather = (s: Settings, seed: number, slot: number, now: Date, season?: SeasonId | null): WeatherId => {
    const list = bedChances(season || seasonAt(s, secondOfSlot(slot), now), s.mix).filter(([, p]) => p > 0);
    const r = roll(seed, slot, 5);
    let acc = 0;
    let got = list[list.length - 1][0];
    for (const [id, p] of list) {
        acc += p;
        if (r < acc) {
            got = id;
            break;
        }
    }
    return CALM[got] || got;
};

/** the clouds open round noon (from 10 to 14): 0..1 */
export const noonGap = (hour: number): number => smooth(1 - Math.abs(hour - 12) / 2);

export const resolveBedtime = (s: Settings, timeS: number, seed: number, now: Date, lab: Lab = {}): Resolved => {
    // the season, and how far it has gone over to the next one, are those of the ordinary game
    const { season, next, sblend } = resolveWeather(s, timeS, seed, now, lab);
    const gh = absHour(timeS);
    const hour = gh % 24;
    const slot = Math.floor(gh / BED_SLOT_H);
    const weather = lab.weather || bedWeather(s, seed, slot, now, lab.season);
    const prev = lab.weather || (slot > 0 ? bedWeather(s, seed, slot - 1, now, lab.season) : weather);
    const way = (gh - slot * BED_SLOT_H) / BED_CHANGE_H; // how far the change has got: 0..1 and on
    const blend = prev === weather ? 1 : smooth(way);
    const from = lookOf(prev);
    const to = lookOf(weather);
    const fx = mixFx(from, to, blend);
    // the clouds come before the rain and stay after it: what falls comes in the second half of the change and goes in the first, so that wet and dry last equally long
    if (falls(from) !== falls(to)) {
        const wet = falls(to) ? smooth(way * 2 - 1) : 1 - smooth(way * 2);
        const look = falls(to) ? to : from;
        fx.rain = look.rain * wet;
        fx.snow = look.snow * wet;
    }
    const gap = noonGap(hour);
    (["deck", "dark", "gray", "fog"] as Array<keyof Fx>).forEach(k => (fx[k] *= 1 - 0.65 * gap));
    (["rain", "snow"] as Array<keyof Fx>).forEach(k => (fx[k] *= 1 - 0.5 * gap));
    const dayH = bedDayH(timeS);
    const windDir = lab.windDir || windDirection(seed);
    const country = s.source === "country" && !lab.season ? findCountry(s.country) : undefined;
    const north = !!country && country.kind === "cold";
    const was = weatherTempC(season, prev, hour, north);
    const tempC = Math.round((was + (weatherTempC(season, weather, hour, north) - was) * blend) * 2) / 2;
    return { season, cond: conditionsFor(season, fx, tempC, hour, dayH, windDir), windDir, tempC, cold: isCold(tempC), dayH, next, sblend, weather, prev, blend, fx };
};
