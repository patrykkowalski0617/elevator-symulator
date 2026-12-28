// ---- the seasons and the weather of the sky behind the tower ------------------------------------------------------------
// Purely a matter of the sky (the landscape, the windows of the tower, what flies): it never changes how the tower works.
// How the real thing works, and what the game copies of it:
//  - the season is a matter of the date and of the hemisphere: the north has winter in December, the south has summer then. Meteorological seasons
//    (whole months: spring March-May, summer June-August, autumn September-November, winter December-February) are used, like the weather services do.
//  - near the equator there is no such thing: the year is a wet and a dry season (the monsoon), and deserts are dry all the year.
//  - what falls from the sky depends on the season: snow only in winter, thunderstorms mostly in the warm half of the year, fog in spring and autumn.
//  - the weather is not drawn anew every minute: a front stays for hours and then goes over into the next one. Here: a weather lasts a few hours of
//    the clock on the wall (one slot is 6 hours; it stays for the next slot with a 45% chance) and the sky changes slowly from one to the next.
import { DAY_START_H, ENDLESS_S_PER_H, isDark } from "./clock";
import { Country, findCountry } from "./countries";

export type SeasonId = "spring" | "summer" | "autumn" | "winter" | "wet" | "dry";
export type WeatherId = "sunny" | "heat" | "frost" | "dust" | "overcast" | "fog" | "showers" | "rain" | "monsoon" | "storm" | "wind" | "snow" | "blizzard";
/** what the player blends: a share of every family of weather */
export type FamilyId = "clear" | "cloudy" | "rainy" | "stormy" | "windy" | "foggy" | "snowy";
export type Mix = { [family in FamilyId]?: number };

/** how the sky looks, all in 0..1 (the landscape draws it, and two of them can be mixed: the sky changes slowly from one weather to the next) */
export interface Fx {
    deck: number; // the overcast: a gray lid of clouds, hiding the sun
    dark: number; // how dark the clouds are
    gray: number; // the colors of the sky go gray
    rain: number;
    snow: number;
    fog: number;
    wind: number; // gusts, clouds running, leaves and petals in the air
    bolt: number; // lightning
    haze: number; // heat: a pale, warm, glaring sky and a big sun
    cold: number; // frost: a pale blue cold light, sparkles
    dust: number; // sand in the air: an ochre sky
}
export const FX_KEYS: Array<keyof Fx> = ["deck", "dark", "gray", "rain", "snow", "fog", "wind", "bolt", "haze", "cold", "dust"];
const NONE: Fx = { deck: 0, dark: 0, gray: 0, rain: 0, snow: 0, fog: 0, wind: 0, bolt: 0, haze: 0, cold: 0, dust: 0 };
const fx = (o: Partial<Fx>): Fx => ({ ...NONE, ...o });

export interface WeatherDef {
    id: WeatherId;
    name: string;
    icon: string;
    family: FamilyId;
    fx: Fx;
    /** what it is and what is seen of it in the sky (the catalog) */
    text: string;
}

export const FAMILIES: { id: FamilyId; name: string; icon: string }[] = [
    { id: "clear", name: "Clear sky", icon: "☀️" },
    { id: "cloudy", name: "Cloudy", icon: "☁️" },
    { id: "rainy", name: "Rainy", icon: "🌧" },
    { id: "stormy", name: "Stormy", icon: "⛈" },
    { id: "windy", name: "Windy", icon: "💨" },
    { id: "foggy", name: "Foggy", icon: "🌫" },
    { id: "snowy", name: "Snowy", icon: "🌨" }
];

export const WEATHERS: WeatherDef[] = [
    {
        id: "sunny",
        name: "Sunny",
        icon: "☀️",
        family: "clear",
        fx: fx({}),
        text: "A blue sky, a bright sun by day, a few white clouds drifting by. Perfect weather for riding elevators."
    },
    {
        id: "heat",
        name: "Heat wave",
        icon: "🔥",
        family: "clear",
        fx: fx({ haze: 1 }),
        text: "A pale, glaring sky with a big white sun and a warm haze over the hills, which tremble a little in the hot air."
    },
    {
        id: "frost",
        name: "Frosty and clear",
        icon: "🥶",
        family: "clear",
        fx: fx({ cold: 1 }),
        text: "A cold, pale blue sky without a cloud to spare, and sparkles of ice on the hills."
    },
    {
        id: "dust",
        name: "Dust haze",
        icon: "🏜",
        family: "clear",
        fx: fx({ dust: 1, wind: 0.35 }),
        text: "Sand carried by the dry wind: the sky turns ochre, the sun is a dim disc, grains blow across the hills."
    },
    {
        id: "overcast",
        name: "Overcast",
        icon: "☁️",
        family: "cloudy",
        fx: fx({ deck: 0.8, dark: 0.1, gray: 0.5 }),
        text: "A soft, pearly lid of cloud: the sun glows through it, the light is mild and the colors stay fresh. No rain."
    },
    {
        id: "fog",
        name: "Fog",
        icon: "🌫",
        family: "foggy",
        fx: fx({ fog: 0.9, deck: 0.25, gray: 0.3 }),
        text: "A milky, golden-white veil that melts the far hills first and the near ones last. The sun is a soft glow."
    },
    {
        id: "showers",
        name: "Showers",
        icon: "🌦",
        family: "rainy",
        fx: fx({ deck: 0.5, dark: 0.08, gray: 0.3, rain: 0.4 }),
        text: "Light, thin rain from broken clouds, the sun still shining through, and sometimes a rainbow."
    },
    {
        id: "rain",
        name: "Rain",
        icon: "🌧",
        family: "rainy",
        fx: fx({ deck: 0.8, dark: 0.22, gray: 0.45, rain: 0.75 }),
        text: "A steady, fresh rain from a warm blue sky, with a glow of honey low over the hills: bright streaks slanting across the whole view."
    },
    {
        id: "monsoon",
        name: "Monsoon downpour",
        icon: "🌊",
        family: "rainy",
        fx: fx({ deck: 0.9, dark: 0.3, gray: 0.45, rain: 1, wind: 0.4 }),
        text: "Warm rain by the bucket: thick, fast streaks, a deep teal sky, a gust now and then."
    },
    {
        id: "storm",
        name: "Thunderstorm",
        icon: "⛈",
        family: "stormy",
        fx: fx({ deck: 0.95, dark: 0.55, gray: 0.5, rain: 1, wind: 0.6, bolt: 1 }),
        text: "Deep indigo clouds, hard rain, wind, and now and then a flash of lightning (soft flashes, never faster than one every few seconds)."
    },
    {
        id: "wind",
        name: "Windy",
        icon: "💨",
        family: "windy",
        fx: fx({ deck: 0.2, wind: 1 }),
        text: "A clear, restless sky: wisps of cloud run across it, and the wind carries what the season has to offer (petals in spring, leaves in autumn, seeds in summer, flurries in winter)."
    },
    {
        id: "snow",
        name: "Snowfall",
        icon: "🌨",
        family: "snowy",
        fx: fx({ deck: 0.4, dark: 0, gray: 0.2, snow: 0.7, cold: 0.5 }),
        text: "Big soft flakes falling slowly through a bright, pearly-white sky, sparkling and swaying as they go."
    },
    {
        id: "blizzard",
        name: "Blizzard",
        icon: "❄️",
        family: "snowy",
        fx: fx({ deck: 0.6, dark: 0.05, gray: 0.25, snow: 1, wind: 1, fog: 0.25, cold: 0.55 }),
        text: "Snow driven sideways by a hard wind through a glowing white sky, so thick that the hills are only guessed at."
    }
];
export const WEATHER_BY_ID = WEATHERS.reduce((m, w) => ({ ...m, [w.id]: w }), {} as { [id: string]: WeatherDef });

export interface SeasonDef {
    id: SeasonId;
    name: string;
    icon: string;
    text: string;
    /** the weathers of the season, with their weights (the natural chances, before the player blends them) */
    weather: Array<[WeatherId, number]>;
}

export const SEASONS: SeasonDef[] = [
    {
        id: "spring",
        name: "Spring",
        icon: "🌸",
        text: "Fresh green hills, blossom in the air. Changeable: sun, showers, gusts and morning fog.",
        weather: [["sunny", 35], ["showers", 30], ["wind", 20], ["fog", 15]]
    },
    {
        id: "summer",
        name: "Summer",
        icon: "☀️",
        text: "Deep green, long bright days. Mostly sun, with hot spells and the summer storms that break them.",
        weather: [["sunny", 40], ["heat", 20], ["rain", 20], ["storm", 20]]
    },
    {
        id: "autumn",
        name: "Autumn",
        icon: "🍂",
        text: "Red and golden hills, soft low skies. Rain, fog and wind, with a bright day now and then.",
        weather: [["overcast", 28], ["rain", 25], ["wind", 18], ["fog", 17], ["sunny", 12]]
    },
    {
        id: "winter",
        name: "Winter",
        icon: "❄️",
        text: "White hills under a bright, pale sky: snow, a pearly lid of cloud, sparkling frost, and now and then a blizzard.",
        weather: [["snow", 32], ["overcast", 26], ["frost", 28], ["blizzard", 14]]
    },
    {
        id: "wet",
        name: "Wet season",
        icon: "🌴",
        text: "The tropics in the rains (the monsoon): lush hills, warm downpours, thunderstorms, and steamy sun between them.",
        weather: [["monsoon", 30], ["storm", 25], ["overcast", 20], ["sunny", 25]]
    },
    {
        id: "dry",
        name: "Dry season",
        icon: "🏜",
        text: "The tropics, or the desert, without rain: dry golden hills, bright sun, heat and dust in the wind.",
        weather: [["sunny", 45], ["heat", 25], ["dust", 15], ["wind", 15]]
    }
];
export const SEASON_BY_ID = SEASONS.reduce((m, s) => ({ ...m, [s.id]: s }), {} as { [id: string]: SeasonDef });
/** the four of a year in a temperate country, in the order they come */
export const YEAR: SeasonId[] = ["spring", "summer", "autumn", "winter"];

// ---- the season of a date ---------------------------------------------------------------------------------------------------

const inWindow = (month: number, [from, to]: [number, number]): boolean => (from <= to ? month >= from && month <= to : month >= from || month <= to);

/** the four seasons by whole months (0 = January), in the north: winter is December, January, February */
const temperateMonth = (month: number): SeasonId => (month === 11 || month <= 1 ? "winter" : month <= 4 ? "spring" : month <= 7 ? "summer" : "autumn");

/** the season in a country in a month (0 = January) */
export const seasonInCountry = (c: Country, month: number): SeasonId => {
    switch (c.kind) {
        case "arid":
            return "dry";
        case "tropical":
            return inWindow(month, c.wet || [5, 8]) ? "wet" : "dry";
        case "cold":
            // a long winter, a short summer
            return month >= 10 || month <= 2 ? "winter" : month <= 4 ? "spring" : month <= 7 ? "summer" : "autumn";
        default:
            return temperateMonth(c.hemi === "S" ? (month + 6) % 12 : month);
    }
};

/** the seasons of the northern hemisphere by the date of the player's device (the start of the game's own seasons) */
export const seasonOfDate = (d: Date): SeasonId => temperateMonth(d.getMonth());

// ---- what the player sets ---------------------------------------------------------------------------------------------------

export type Source = "country" | "game" | "fixed";
export interface Settings {
    /** country: the seasons of a country (the one of the player's browser at first). game: the seasons of the game (they follow each other during the run). fixed: always one */
    source: Source;
    country: string;
    fixed: SeasonId;
    /** the share of every family of weather: 1 = as nature has it, 0 = never, 2 = twice as often (only what the season has can be blended) */
    mix: Mix;
    /** how much is drawn: auto = light on a phone or a weak machine, full everywhere else */
    quality: "auto" | "full" | "light";
}
export const DEFAULT_SETTINGS: Settings = { source: "country", country: "Poland", fixed: "summer", mix: {}, quality: "auto" };

/** how thick the snow lies on the roof (0..1): a winter has some always, and what is falling adds to it */
export const snowCover = (season: SeasonId, f: Fx): number => Math.round(Math.min(1, Math.max(season === "winter" ? 0.55 : 0, f.snow * 1.4)) * 10) / 10;

/** a season of the game lasts this many seconds of play: the four of them are 30 minutes, the length of a whole run */
export const GAME_SEASON_S = 450;

export interface Lab {
    season?: SeasonId | null;
    weather?: WeatherId | null;
    /** the direction the wind blows (1: to the right, -1: to the left); null: the plan of the run */
    windDir?: 1 | -1 | null;
}

/** the wind of a run has a prevailing direction (like the real one): it is the same for the whole run, so that nothing in the sky ever turns round in the middle of it */
export const windDirection = (seed: number): 1 | -1 => (roll(seed, 0, 77) < 0.5 ? -1 : 1);

/** the season at this moment of the run */
export const seasonAt = (s: Settings, timeS: number, now: Date): SeasonId => {
    switch (s.source) {
        case "fixed":
            return s.fixed;
        case "country": {
            const c = findCountry(s.country);
            return c ? seasonInCountry(c, now.getMonth()) : seasonOfDate(now);
        }
        case "game": {
            // the game starts in the season it is in the real world (the northern one), and goes on from there
            const start = YEAR.indexOf(seasonOfDate(now));
            return YEAR[(start + Math.floor(Math.max(0, timeS) / GAME_SEASON_S)) % 4];
        }
        default:
            return seasonOfDate(now);
    }
};

// ---- the odds ---------------------------------------------------------------------------------------------------------------

/** the odds of every weather of a season (they add up to 1); `mix` is the share the player gave to the families. Nothing the season does not have can be added */
export const chances = (season: SeasonId, mix: Mix = {}): Array<[WeatherId, number]> => {
    const base = SEASON_BY_ID[season].weather;
    let list = base.map(([id, w]) => [id, w * Math.max(0, mix[WEATHER_BY_ID[id].family] === undefined ? 1 : (mix[WEATHER_BY_ID[id].family] as number))] as [WeatherId, number]);
    let sum = list.reduce((a, [, w]) => a + w, 0);
    if (sum <= 0) {
        // everything the season has was blended away: nature decides
        list = base.map(([id, w]) => [id, w] as [WeatherId, number]);
        sum = list.reduce((a, [, w]) => a + w, 0);
    }
    return list.map(([id, w]) => [id, w / sum] as [WeatherId, number]);
};

// ---- the weather in time ----------------------------------------------------------------------------------------------------

/** the weather is decided for a slot of this many hours of the clock; it stays for the next one with this chance (a front takes a day or so) */
export const SLOT_H = 6;
export const STAY = 0.45;
/** the sky changes from one weather to the next in this many hours of the clock (15 seconds) */
export const CHANGE_H = 1.5;

/** a stable dice: the same seed, slot and number give the same roll in 0..1 */
export const roll = (seed: number, a: number, b: number): number => {
    let h = (seed ^ Math.imul((a + 0x9e3779b9) | 0, 0x85ebca6b) ^ Math.imul((b + 0x7f4a7c15) | 0, 0xc2b2ae35)) | 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
};

/** the hour of the run since the clock started counting (it does not wrap at midnight) */
const absHour = (timeS: number): number => DAY_START_H + 1 + Math.max(0, timeS) / ENDLESS_S_PER_H;

export const weatherInSlot = (seed: number, slot: number, seasonOf: (slot: number) => SeasonId, mix: Mix, depth = 0): WeatherId => {
    const list = chances(seasonOf(slot), mix);
    if (slot > 0 && depth < 12 && roll(seed, slot, 1) < STAY) {
        const prev = weatherInSlot(seed, slot - 1, seasonOf, mix, depth + 1);
        // the front stays if the season still has it
        if (list.some(([id]) => id === prev)) {
            return prev;
        }
    }
    const r = roll(seed, slot, 2);
    let acc = 0;
    for (const [id, p] of list) {
        acc += p;
        if (r < acc) {
            return id;
        }
    }
    return list[list.length - 1][0];
};

const smooth = (t: number): number => t * t * (3 - 2 * t);
export const mixFx = (a: Fx, b: Fx, t: number): Fx => {
    const out = { ...NONE };
    FX_KEYS.forEach(k => {
        out[k] = a[k] + (b[k] - a[k]) * t;
    });
    return out;
};

// ---- the length of the day (only of the sky and the lamps: the clock and the rush hours of the game keep their own hours) ----------------------------

/** the hours of daylight of a season: long in the summer, short in the winter, even near the equator. Far in the north (the "cold" countries) it is more extreme */
export const dayLength = (season: SeasonId, cold = false): number => {
    switch (season) {
        case "summer":
            return cold ? 18.5 : 15.5;
        case "winter":
            return cold ? 5.5 : 8.5;
        case "wet":
        case "dry":
            return 12.2;
        default:
            return cold ? 13.5 : 12;
    }
};

/**
 * The hour of the sky for an hour of the clock: the sun rises and sets by the length of the day, symmetrical round noon (a 16-hour day: up at 4, down at 20).
 * The landscape is drawn for a day of 12 hours (up at 6, down at 18); this stretches the daytime and the night to fit it. The clock itself is not touched.
 * A day shorter than TWILIGHT_BELOW hours is a day of the far north (only Bedtime has it, bedtimeSky.ts): the dusk and the dawn last for hours.
 */
export const TWILIGHT_BELOW = 5;
const DUSK_H = 5; // from the sunset to the full night
const DAWN_H = 4; // from the first light to the sunrise
const DEEP = 2.5; // the hours of the landscape the dusk (and the dawn) takes
export const skyHour = (hour: number, dayH: number): number => {
    const h = ((hour % 24) + 24) % 24;
    const rise = 12 - dayH / 2;
    const set = 12 + dayH / 2;
    if (h >= rise && h < set) {
        return 6 + ((h - rise) / dayH) * 12;
    }
    const n = h >= set ? h - set : h + 24 - set;
    if (dayH < TWILIGHT_BELOW) {
        const night = 24 - dayH;
        if (n < DUSK_H) {
            return 18 + (n / DUSK_H) * DEEP;
        }
        if (n > night - DAWN_H) {
            return 6 - ((night - n) / DAWN_H) * DEEP;
        }
        return (18 + DEEP + ((n - DUSK_H) / (night - DUSK_H - DAWN_H)) * (12 - 2 * DEEP)) % 24;
    }
    return (18 + (n / (24 - dayH)) * 12) % 24;
};

/**
 * THE LAMPS ARE ON: when it is dark outside, in the sky the player sees, not at an hour of the clock (in the winter from about 16:00, in the summer from
 * about 19:30). The one rule for the lamps of the tower, its windows, the moon next to the clock and the lamp that burns out. Without a day length (the
 * little buildings of the catalog, which have no weather) the day is 12 hours.
 */
export const lampsOn = (hour: number, dayH = 12): boolean => isDark(skyHour(hour, dayH));
/** may this scene play under this sky? A lamp burns out only while the lamps are on */
export const sceneLit = (id: string, hour: number, dayH?: number): boolean => id !== "bulb" || lampsOn(hour, dayH);

// ---- the temperature (for whatever has to dress for the weather: hats, scarves) ---------------------------------------------------------------

/** the mean temperature of a season by day, in degrees Celsius (a country of the far north has a colder winter and a cooler summer) */
const SEASON_C: { [s in SeasonId]: [number, number] } = {
    // [temperate, cold country]
    spring: [11, 3],
    summer: [23, 17],
    autumn: [10, 4],
    winter: [-1, -12],
    wet: [28, 28],
    dry: [32, 32]
};
/** what the weather adds to the season (a frost is cold, a heat wave is hot, rain and wind cool things down) */
const WEATHER_DC: { [w in WeatherId]: number } = {
    sunny: 2, heat: 9, frost: -8, dust: 4, overcast: -2, fog: -1, showers: -2, rain: -3, monsoon: -2, storm: -4, wind: -3, snow: -5, blizzard: -10
};
/** at or below this the game's people feel cold: the other part of the game dresses them in hats and scarves (see isCold) */
export const COLD_C = 8;
/** below this it is freezing */
export const FREEZING_C = 0;
/** the temperature is low enough for hats and scarves */
export const isCold = (tempC: number): boolean => tempC <= COLD_C;
/** the temperature of the sky: the season, the weather (it changes with the sky from one weather to the next) and the hour of the day (coldest at dawn, warmest at 14:00) */
export const temperatureC = (season: SeasonId, dc: number, hour: number, cold = false): number => {
    const swing = season === "dry" ? 8 : season === "wet" ? 3 : season === "winter" ? 3 : 4.5;
    const h = ((hour % 24) + 24) % 24;
    const t = SEASON_C[season][cold ? 1 : 0] + dc + swing * Math.cos(((h - 14) / 24) * 2 * Math.PI);
    return Math.round(t * 2) / 2;
};

/** the temperature of a weather in a season at an hour of the clock (for the catalog) */
export const weatherTempC = (season: SeasonId, w: WeatherId, hour: number, cold = false): number => temperatureC(season, WEATHER_DC[w], hour, cold);

// ---- the rest of the data of the weather (for whatever reacts to it: clothes, umbrellas, slippery floors, glare) ------------------------------------------

export type PrecipKind = "none" | "rain" | "snow";
export type PrecipLevel = "none" | "drizzle" | "light" | "moderate" | "heavy" | "torrential";

export interface Conditions {
    /** what falls: nothing, rain or snow; how hard (a word), and how much (mm of water an hour; snow counted as its melted water) */
    precip: PrecipKind;
    precipLevel: PrecipLevel;
    precipMmH: number;
    /** thunder and lightning */
    thunder: boolean;
    /** the wind: the speed in km/h (a breeze is 20, a gale 60), the strongest gusts, and the direction (1: to the right, -1: to the left, as on the screen) */
    windKmh: number;
    gustKmh: number;
    windDir: 1 | -1;
    /** how much of the sky is covered (%), how far one can see (meters), the humidity of the air (%) */
    cloudPct: number;
    visibilityM: number;
    humidityPct: number;
    /** the temperature as the body feels it: colder in a wind, hotter in a humid heat */
    feelsC: number;
    /** the sun: is it day, the UV index (0 at night, about 10 on a clear summer noon; a hat and sunglasses from 6), and a plain "the sun shines" */
    isDay: boolean;
    uvIndex: number;
    sunny: boolean;
    /** the ground: wet (rain on it), slippery (ice, or wet snow: frost with something falling or fog), and how much snow lies (0..1, the same as on the roof) */
    wetGround: boolean;
    slippery: boolean;
    snowCover: number;
}

const UV_NOON: { [s in SeasonId]: number } = { spring: 5.5, summer: 9, autumn: 3, winter: 1.5, wet: 10, dry: 11 };

/** all of it computed from the sky (the effects of the weather in 0..1, the temperature, the hour), so that it always agrees with what is seen */
export const conditionsFor = (season: SeasonId, f: Fx, tempC: number, hour: number, dayH: number, windDir: 1 | -1): Conditions => {
    const rain = f.rain;
    const snow = f.snow;
    const precip: PrecipKind = snow >= rain && snow > 0.02 ? "snow" : rain > 0.02 ? "rain" : "none";
    const level = Math.max(rain, snow);
    const precipMmH = Math.round((precip === "rain" ? 14 * rain * rain + 7 * f.bolt : precip === "snow" ? 2.5 * snow * snow : 0) * 10) / 10;
    const precipLevel: PrecipLevel =
        precip === "none" ? "none" : level < 0.3 ? "drizzle" : level < 0.5 ? "light" : level < 0.8 ? "moderate" : precipMmH > 12 ? "torrential" : "heavy";
    const windKmh = Math.round(4 + f.wind * 52 + f.bolt * 8);
    const gustKmh = Math.round(windKmh * (1.25 + 0.5 * f.wind));
    const cloudPct = Math.round(Math.min(100, 18 + f.deck * 75 + f.fog * 20 + level * 10));
    const visibilityM = Math.max(50, Math.round((20000 * Math.exp(-4.5 * f.fog) * (1 - 0.55 * rain) * (1 - 0.8 * snow) * (1 - 0.75 * f.dust) * (1 - 0.1 * f.haze)) / 50) * 50);
    const humidityPct = Math.round(Math.min(100, Math.max(10, 48 + rain * 35 + f.fog * 45 + snow * 20 + f.deck * 10 - f.haze * 12 - f.dust * 28 + (season === "wet" ? 14 : 0) - (season === "dry" ? 12 : 0))));
    // a wind cools (below 10 degrees), a humid heat is heavier (from 27 degrees)
    const feelsC = Math.round((tempC <= 10 ? tempC - (windKmh / 10) * 1.3 : tempC >= 27 ? tempC + Math.max(0, humidityPct - 40) * 0.07 : tempC) * 2) / 2;
    // the sun is where skyHour puts it: up from sunrise to sunset
    const sh = skyHour(hour, dayH);
    const alt = sh >= 6 && sh < 18 ? Math.sin((Math.PI * (sh - 6)) / 12) : 0;
    const isDay = alt > 0.02;
    const uvIndex = Math.round(UV_NOON[season] * alt * Math.max(0, 1 - 0.8 * f.deck - 0.5 * f.fog - 0.3 * f.dust) * 10) / 10;
    const snowOn = snowCover(season, f);
    return {
        precip,
        precipLevel,
        precipMmH,
        thunder: f.bolt > 0.5,
        windKmh,
        gustKmh,
        windDir,
        cloudPct,
        visibilityM,
        humidityPct,
        feelsC,
        isDay,
        uvIndex,
        sunny: isDay && cloudPct < 45 && precip === "none" && f.fog < 0.3,
        wetGround: rain > 0.1 && tempC > 0,
        slippery: tempC <= 0.5 && (rain > 0.1 || snow > 0.1 || f.fog > 0.5 || snowOn > 0.5),
        snowCover: snowOn
    };
};

export interface Resolved {
    season: SeasonId;
    /** everything else about the weather: the rain and snow (how hard), the wind in km/h, the clouds, the visibility, the humidity, the sun, the ground */
    cond: Conditions;
    /** which way the wind blows: the rain and the snow slant that way, the clouds, the leaves and the whirlwinds go that way, and the balloons drift that way */
    windDir: 1 | -1;
    /** the temperature in degrees Celsius now, and whether it is cold enough for hats and scarves (isCold): for whatever is dressed by the weather */
    tempC: number;
    cold: boolean;
    /** the hours of daylight now (the game's own seasons change them smoothly), and in the game's seasons: the next season and how far the sky has gone over to it */
    dayH: number;
    next: SeasonId;
    sblend: number;
    weather: WeatherId;
    /** the weather before it, and how far the sky has gone over from it to this one (0..1) */
    prev: WeatherId;
    blend: number;
    fx: Fx;
}

/** the season and the weather at this moment of the run */
export const resolveWeather = (s: Settings, timeS: number, seed: number, now: Date, lab: Lab = {}): Resolved => {
    const seasonAtT = (t: number): SeasonId => seasonAt(s, t, now);
    const season = lab.season || seasonAtT(timeS);
    const country = s.source === "country" && !lab.season ? findCountry(s.country) : undefined;
    let dayH = dayLength(season, !!country && country.kind === "cold");
    let next = season;
    let sblend = 0;
    if (s.source === "game" && !lab.season) {
        // the seasons of the game melt into each other over the last fifth of a season: the day lengthens or shortens, the hills change color slowly
        const f = YEAR.indexOf(seasonOfDate(now)) + Math.max(0, timeS) / GAME_SEASON_S;
        const i = Math.floor(f);
        next = YEAR[(i + 1) % 4];
        sblend = smooth(Math.min(1, Math.max(0, (f - i - 0.8) / 0.2)));
        dayH = dayLength(season) + (dayLength(next) - dayLength(season)) * sblend;
    }
    const hour = absHour(timeS) % 24;
    const dcOf = (id: WeatherId) => WEATHER_DC[id];
    const tempOf = (dc: number): number => temperatureC(season, dc, hour, !!country && country.kind === "cold");
    if (lab.weather) {
        const tempC = tempOf(dcOf(lab.weather));
        const fxL = WEATHER_BY_ID[lab.weather].fx;
        return { season, cond: conditionsFor(season, fxL, tempC, hour, dayH, lab.windDir || windDirection(seed)), windDir: lab.windDir || windDirection(seed), tempC, cold: isCold(tempC), dayH, next, sblend, weather: lab.weather, prev: lab.weather, blend: 1, fx: WEATHER_BY_ID[lab.weather].fx };
    }
    const gh = absHour(timeS);
    const slot = Math.floor(gh / SLOT_H);
    // the season of a slot is the season at its start (the lab's season holds for all of them)
    const seasonOf = (n: number): SeasonId => lab.season || seasonAtT(Math.max(0, (n * SLOT_H - DAY_START_H - 1) * ENDLESS_S_PER_H));
    const weather = weatherInSlot(seed, slot, seasonOf, s.mix);
    const prev = slot > 0 ? weatherInSlot(seed, slot - 1, seasonOf, s.mix) : weather;
    const blend = prev === weather ? 1 : smooth(Math.min(1, (gh - slot * SLOT_H) / CHANGE_H));
    const tempC = tempOf(dcOf(prev) + (dcOf(weather) - dcOf(prev)) * blend);
    const fxNow = blend >= 1 ? WEATHER_BY_ID[weather].fx : mixFx(WEATHER_BY_ID[prev].fx, WEATHER_BY_ID[weather].fx, blend);
    return { season, cond: conditionsFor(season, fxNow, tempC, hour, dayH, lab.windDir || windDirection(seed)), windDir: lab.windDir || windDirection(seed), tempC, cold: isCold(tempC), dayH, next, sblend, weather, prev, blend, fx: fxNow };
};

// ---- what flies -------------------------------------------------------------------------------------------------------------

/** can this thing be in the sky in this weather? (the saucer comes whatever the weather: it is not from here) */
export const flies = (kind: string, w: WeatherId): boolean => {
    if (kind === "ufo") {
        return true;
    }
    switch (w) {
        case "storm":
        case "blizzard":
        case "monsoon":
            return false;
        case "rain":
        case "showers":
        case "snow":
            return kind === "plane";
        case "wind":
            return kind === "plane" || kind === "flock";
        case "fog":
            return kind === "balloon" || kind === "bat";
        default:
            return true;
    }
};
