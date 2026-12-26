import { ALL_COUNTRIES, CONTINENTS, findCountry } from "./countries";
import {
    DEFAULT_SETTINGS,
    SEASONS,
    WEATHER_BY_ID,
    chances,
    dayLength,
    skyHour,
    windDirection,
    isCold,
    lampsOn,
    sceneLit,
    weatherTempC,
    flies,
    resolveWeather,
    seasonAt,
    seasonInCountry,
    seasonOfDate,
    snowCover
} from "./weather";

const day = (month: number) => new Date(2026, month, 15);

test("every season has at least 4 weathers, and a chance for each that adds up to 1", () => {
    SEASONS.forEach(s => {
        expect(s.weather.length).toBeGreaterThanOrEqual(4);
        s.weather.forEach(([id]) => expect(WEATHER_BY_ID[id]).toBeDefined());
        expect(chances(s.id).reduce((a, [, p]) => a + p, 0)).toBeCloseTo(1);
    });
});

test("the default is the northern hemisphere by the date: December is winter, July is summer", () => {
    expect(seasonOfDate(day(11))).toBe("winter");
    expect(seasonOfDate(day(0))).toBe("winter");
    expect(seasonOfDate(day(2))).toBe("spring");
    expect(seasonOfDate(day(6))).toBe("summer");
    expect(seasonOfDate(day(9))).toBe("autumn");
    expect(seasonAt(DEFAULT_SETTINGS, 0, day(11))).toBe("winter");
});

test("the seasons depend on the country, not on the continent: the south is the other way round, the tropics have a wet and a dry season", () => {
    expect(seasonInCountry(findCountry("Australia")!, 11)).toBe("summer");
    expect(seasonInCountry(findCountry("Poland")!, 11)).toBe("winter");
    expect(seasonInCountry(findCountry("India")!, 6)).toBe("wet");
    expect(seasonInCountry(findCountry("India")!, 1)).toBe("dry");
    expect(seasonInCountry(findCountry("Brazil")!, 0)).toBe("wet"); // a window that wraps round the new year
    expect(seasonInCountry(findCountry("Egypt")!, 6)).toBe("dry");
    expect(seasonInCountry(findCountry("Norway")!, 10)).toBe("winter"); // a long winter
    // Africa and Asia hold more than one kind of climate
    ["Africa", "Asia", "South America"].forEach(name => {
        const kinds = new Set(CONTINENTS.find(c => c.name === name)!.countries.map(c => c.kind));
        expect(kinds.size).toBeGreaterThan(1);
    });
    ALL_COUNTRIES.forEach(c => expect(["spring", "summer", "autumn", "winter", "wet", "dry"]).toContain(seasonInCountry(c, 3)));
});

test("the game's seasons follow each other during the run", () => {
    const s = { ...DEFAULT_SETTINGS, source: "game" as const };
    const first = seasonAt(s, 0, day(11));
    expect(first).toBe("winter");
    expect(seasonAt(s, 460, day(11))).toBe("spring");
    expect(seasonAt(s, 460 * 4, day(11))).toBe("winter");
});

test("the blend: more of a family, more of its weather; nothing the season does not have appears; all zero falls back to nature", () => {
    const natural = chances("summer");
    const stormy = chances("summer", { stormy: 3 });
    const p = (l: Array<[string, number]>, id: string) => l.find(x => x[0] === id)![1];
    expect(p(stormy, "storm")).toBeGreaterThan(p(natural, "storm"));
    expect(chances("summer", { snowy: 3 }).some(([id]) => id === "snow")).toBe(false);
    expect(p(chances("summer", { clear: 0 }), "sunny")).toBe(0);
    expect(chances("summer", { clear: 0, rainy: 0, stormy: 0 })).toEqual(natural);
});

test("the weather is a plan: the same seed gives the same sky, it stays for hours and changes slowly", () => {
    const s = DEFAULT_SETTINGS;
    const now = day(5);
    const a = resolveWeather(s, 123, 7, now);
    expect(resolveWeather(s, 123, 7, now)).toEqual(a);
    // over a long run: it does change, but it is not drawn anew every few seconds
    let changes = 0;
    let last = resolveWeather(s, 0, 7, now).weather;
    for (let t = 1; t <= 1800; t++) {
        const w = resolveWeather(s, t, 7, now).weather;
        if (w !== last) {
            changes++;
            last = w;
        }
    }
    expect(changes).toBeGreaterThan(3);
    expect(changes).toBeLessThan(30);
    // every weather it makes is one of the season's
    for (let t = 0; t < 1800; t += 17) {
        const r = resolveWeather(s, t, 99, now);
        expect(SEASONS.find(x => x.id === r.season)!.weather.map(x => x[0])).toContain(r.weather);
    }
});

test("the lab can force a weather and a season", () => {
    const r = resolveWeather(DEFAULT_SETTINGS, 50, 1, day(5), { weather: "blizzard", season: "summer" });
    expect(r.weather).toBe("blizzard");
    expect(r.season).toBe("summer");
    expect(r.fx.snow).toBe(1);
});

test("snow lies on the roof in winter, and more when it snows; never in the summer", () => {
    expect(snowCover("winter", WEATHER_BY_ID.sunny.fx)).toBeGreaterThan(0);
    expect(snowCover("winter", WEATHER_BY_ID.blizzard.fx)).toBe(1);
    expect(snowCover("summer", WEATHER_BY_ID.sunny.fx)).toBe(0);
});

test("nothing flies in a storm, and the saucer comes in any weather", () => {
    expect(flies("bird", "storm")).toBe(false);
    expect(flies("balloon", "rain")).toBe(false);
    expect(flies("plane", "rain")).toBe(true);
    expect(flies("ufo", "blizzard")).toBe(true);
    expect(flies("bird", "sunny")).toBe(true);
});

test("every weather is cheerful: no neutral gray sky is asked for (the gray of the sky is a pearly tint, and the dark is indigo)", () => {
    Object.values(WEATHER_BY_ID).forEach(w => {
        expect(w.fx.dark).toBeLessThanOrEqual(0.6);
        expect(w.text).not.toMatch(/gray|black/i);
    });
});

test("the wind has one direction for a whole run, the lab can set it, and a storm rains harder than a rain", () => {
    const a = resolveWeather(DEFAULT_SETTINGS, 10, 5, day(5));
    const b = resolveWeather(DEFAULT_SETTINGS, 1500, 5, day(5));
    expect(a.windDir).toBe(b.windDir);
    expect([-1, 1]).toContain(a.windDir);
    expect(resolveWeather(DEFAULT_SETTINGS, 10, 5, day(5), { windDir: -1 }).windDir).toBe(-1);
    expect(resolveWeather(DEFAULT_SETTINGS, 10, 5, day(5), { windDir: 1 }).windDir).toBe(1);
    const dirs = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(seed => windDirection(seed)));
    expect(dirs.size).toBe(2); // both ways happen
    expect(WEATHER_BY_ID.storm.fx.rain).toBeGreaterThanOrEqual(WEATHER_BY_ID.rain.fx.rain);
    expect(WEATHER_BY_ID.storm.fx.wind).toBeGreaterThan(WEATHER_BY_ID.rain.fx.wind);
});

test("the day is longer in the summer and shorter in the winter, only in the sky: the sun rises and sets by it, the clock is untouched", () => {
    expect(dayLength("summer")).toBeGreaterThan(dayLength("spring"));
    expect(dayLength("winter")).toBeLessThan(dayLength("spring"));
    expect(dayLength("summer", true)).toBeGreaterThan(dayLength("summer"));
    // the sky hour of the usual 12 hour day is the clock hour; a 16 hour day has the sun up at 4, and a short one has it up later
    expect(skyHour(9, 12)).toBeCloseTo(9);
    expect(skyHour(4, 16)).toBeCloseTo(6);
    expect(skyHour(20, 16)).toBeCloseTo(18);
    expect(skyHour(8, 8)).toBeCloseTo(6);
    expect(skyHour(16, 8)).toBeCloseTo(18);
    // continuous, and always a valid hour
    for (let h = 0; h < 24; h += 0.25) {
        const v = skyHour(h, 8.5);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(24);
        expect(Math.abs(skyHour(h + 0.01, 8.5) - v) % 24).toBeLessThan(0.1);
    }
    const r = resolveWeather({ ...DEFAULT_SETTINGS, source: "fixed", fixed: "winter" }, 0, 1, new Date(2026, 5, 1));
    expect(r.dayH).toBeCloseTo(dayLength("winter"));
});

test("the temperature: cold in a winter frost, hot in a summer heat wave, and the hats-and-scarves flag follows it", () => {
    expect(weatherTempC("winter", "frost", 14)).toBeLessThan(0);
    expect(isCold(weatherTempC("winter", "snow", 14))).toBe(true);
    expect(isCold(weatherTempC("summer", "heat", 14))).toBe(false);
    expect(weatherTempC("summer", "sunny", 14)).toBeGreaterThan(weatherTempC("summer", "sunny", 4));
    expect(weatherTempC("winter", "sunny", 14, true)).toBeLessThan(weatherTempC("winter", "sunny", 14));
    const r = resolveWeather({ ...DEFAULT_SETTINGS, source: "fixed", fixed: "winter" }, 0, 1, new Date(2026, 5, 1), { weather: "blizzard" });
    expect(r.cold).toBe(true);
    expect(r.tempC).toBeLessThan(0);
    expect(resolveWeather({ ...DEFAULT_SETTINGS, source: "fixed", fixed: "dry" }, 0, 1, new Date(2026, 5, 1)).cold).toBe(false);
});

test("the conditions agree with the sky: a storm is heavy rain with thunder and wind, a frost is slippery, fog is poor visibility, the night has no UV", () => {
    const at = (w: keyof typeof WEATHER_BY_ID, season: "summer" | "winter", hour = 12.5) =>
        resolveWeather({ ...DEFAULT_SETTINGS, source: "fixed", fixed: season }, (hour - 5) * 10, 3, new Date(2026, 5, 1), { weather: w as any }).cond;
    const storm = at("storm", "summer");
    expect(storm.precip).toBe("rain");
    expect(storm.thunder).toBe(true);
    expect(storm.precipLevel).toBe("torrential");
    expect(storm.windKmh).toBeGreaterThan(at("rain", "summer").windKmh);
    expect(storm.sunny).toBe(false);
    expect(at("sunny", "summer").sunny).toBe(true);
    expect(at("sunny", "summer").uvIndex).toBeGreaterThan(6);
    expect(at("sunny", "summer", 25).uvIndex).toBe(0);
    expect(at("sunny", "summer", 25).isDay).toBe(false);
    expect(at("fog", "summer").visibilityM).toBeLessThan(1000);
    expect(at("sunny", "summer").visibilityM).toBeGreaterThan(10000);
    expect(at("snow", "winter").precip).toBe("snow");
    expect(at("snow", "winter").slippery).toBe(true);
    expect(at("rain", "summer").wetGround).toBe(true);
    expect(at("sunny", "summer").precip).toBe("none");
    expect(at("blizzard", "winter").feelsC).toBeLessThan(resolveWeather({ ...DEFAULT_SETTINGS, source: "fixed", fixed: "winter" }, 75, 3, new Date(2026, 5, 1), { weather: "blizzard" }).tempC);
});

test("the lamps follow the sky of the season, and no lamp burns out by the daylight of the sky", () => {
    // the catalog (12 hours of day) keeps the hours it always had
    expect([6.2, 6.4, 12, 17.6, 17.8, 23].map(h => lampsOn(h))).toEqual([true, false, false, false, true, true]);
    expect(lampsOn(17, dayLength("winter"))).toBe(true);
    expect(lampsOn(18.5, dayLength("summer"))).toBe(false);
    SEASONS.forEach(s =>
        [false, true].forEach(cold => {
            const dayH = dayLength(s.id, cold);
            for (let h = 0; h < 24; h += 0.1) {
                const sh = skyHour(h, dayH);
                if (sh > 6.3 && sh < 17.7) {
                    expect(sceneLit("bulb", h, dayH)).toBe(false);
                    expect(sceneLit("window", h, dayH)).toBe(true);
                }
            }
            // and it can still happen in every season, in its own hours (21-24)
            expect(sceneLit("bulb", 23, dayH)).toBe(true);
        })
    );
});
