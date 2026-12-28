import { useEffect, useMemo, useState } from "react";
import { Conditions, DEFAULT_SETTINGS, Lab, Resolved, SEASON_BY_ID, Settings, WEATHER_BY_ID, resolveWeather } from "./weather";
import { isBedtime } from "./bedtime";
import { resolveBedtime } from "./bedtimeSky";
import { browserLanguages, countryOfLanguage } from "./countries";

// What the player set for the weather (kept in the browser), what the test lab forces, and the dice of the run.

const KEY = "lift-weather";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());

const load = (): Settings => {
    try {
        const raw = JSON.parse(window.localStorage.getItem(KEY) || "{}");
        const s: Settings = { ...DEFAULT_SETTINGS, country: countryOfLanguage(browserLanguages()), ...raw, mix: { ...(raw && raw.mix) } };
        // the date of the device is no longer a source: a save that had it gets the country of the browser
        if (raw && raw.source === "real") {
            s.source = "country";
            s.country = countryOfLanguage(browserLanguages());
        }
        // an old or broken save: back to the defaults rather than a sky nobody can name
        if (!["country", "game", "fixed"].includes(s.source) || !SEASON_BY_ID[s.fixed]) {
            return { ...DEFAULT_SETTINGS, country: countryOfLanguage(browserLanguages()) };
        }
        return s;
    } catch (e) {
        return DEFAULT_SETTINGS;
    }
};

let settings: Settings = load();
export const getWeatherSettings = (): Settings => settings;
export const setWeatherSettings = (patch: Partial<Settings>) => {
    settings = { ...settings, ...patch };
    try {
        window.localStorage.setItem(KEY, JSON.stringify(settings));
    } catch (e) {
        // private mode: the choice is not kept
    }
    emit();
};

// the test lab (and ?skyweather=rain&skyseason=winter in the address) forces a season and/or a weather; null = the plan decides
let lab: Lab = (() => {
    try {
        const q = new URLSearchParams(window.location.search);
        const w = q.get("skyweather");
        const s = q.get("skyseason");
        return { weather: w && WEATHER_BY_ID[w] ? (w as Lab["weather"]) : null, season: s && SEASON_BY_ID[s] ? (s as Lab["season"]) : null };
    } catch (e) {
        return {};
    }
})();
export const getWeatherLab = (): Lab => lab;
export const setWeatherLab = (patch: Lab) => {
    lab = { ...lab, ...patch };
    emit();
};

// the dice of the run: a new run has a new sky. It is rolled when the game goes back to the menu (no clock), so that the menu already shows the sky
// the run starts with
let seed = Math.floor(Math.random() * 2147483647);
export const getWeatherSeed = (): number => seed;
export const rollWeatherSeed = () => {
    seed = Math.floor(Math.random() * 2147483647);
    emit();
};

/** the mode has changed (Bedtime has a sky of its own): draw the sky again */
export const refreshWeather = () => emit();

/** the sky as the game sees it now: set by the landscape every time it is drawn, read by whatever has to know (what flies, the windows of the tower) */
let current: Resolved | null = null;
export const currentWeather = (): Resolved | null => current;
/** the temperature of the sky now, in degrees Celsius (null before the first draw, and in the little scenes of the catalog: no weather there). For code outside React */
export const currentTempC = (): number | null => (current ? current.tempC : null);
/** all the other data of the weather now (precipitation, wind in km/h, clouds, visibility, humidity, feels-like, UV, wet or slippery ground): null when there is no weather */
export const currentConditions = (): Conditions | null => (current ? current.cond : null);
/** is it cold enough now for hats and scarves? (false when there is no weather) */
export const currentlyCold = (): boolean => !!current && current.cold;
export const publishWeather = (r: Resolved) => {
    current = r;
};

/** a stroke of lightning: where in the sky (% of the width), whether a fork of it is seen (else the whole sky only lights up), how far (km: the thunder comes 3 seconds a kilometer later) */
export interface Strike {
    n: number;
    x: number;
    fork: boolean;
    km: number;
}
let strike: Strike | null = null;
let strikeN = 0;
const strikeListeners = new Set<(s: Strike) => void>();
export const nextStrike = (): Strike => ({ n: ++strikeN, x: 12 + Math.random() * 76, fork: Math.random() < 0.6, km: 0.4 + Math.pow(Math.random(), 1.6) * 5.6 });
/** the game's own sky strikes: the tower lights up with it */
export const emitStrike = (s: Strike) => {
    strike = s;
    strikeListeners.forEach(f => f(s));
};
export const lastStrike = (): Strike | null => strike;
export const onStrike = (f: (s: Strike) => void): (() => void) => {
    strikeListeners.add(f);
    return () => {
        strikeListeners.delete(f);
    };
};

const useSubscribed = () => {
    const [, setN] = useState(0);
    useEffect(() => {
        const f = () => setN(n => n + 1);
        listeners.add(f);
        return () => {
            listeners.delete(f);
        };
    }, []);
};

/** the season and the weather at this second of the run (-1: the menu, which shows the beginning of the run). Rerenders when the player changes anything */
export const useWeather = (timeS: number): Resolved => {
    useSubscribed();
    const t = Math.max(0, Math.round(timeS * 2) / 2);
    const bed = isBedtime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const r = useMemo(() => (bed ? resolveBedtime(settings, t, seed, new Date(), lab) : resolveWeather(settings, t, seed, new Date(), lab)), [t, settings, lab, seed, bed]);
    return r;
};

/** the same for a part of the page that is not the landscape but needs only the season (the catalog) */
export const useWeatherSettings = (): Settings => {
    useSubscribed();
    return settings;
};
export const useWeatherLab = (): Lab => {
    useSubscribed();
    return lab;
};
