import React, { useEffect, useMemo, useState } from "react";
import { CONTINENTS, browserLanguages, continentOf, countryOfLanguage, findCountry, nearestCountry } from "../../game/countries";
import {
    FAMILIES,
    FamilyId,
    GAME_SEASON_S,
    Resolved,
    SEASONS,
    SEASON_BY_ID,
    SeasonId,
    Settings,
    Source,
    WEATHER_BY_ID,
    WeatherId,
    weatherTempC,
    chances,
    conditionsFor,
    dayLength,
    seasonAt
} from "../../game/weather";
import { setWeatherSettings, useWeatherSettings } from "../../game/weatherStore";
import { LandscapePreview } from "../landscape/Landscape";
import { FaceCard, Faces, Small } from "./GameStyled";
import { Btn, Select, SliderField } from "../ui";
import { SP, T } from "./theme";
import { PANEL } from "../../layers";
import { t, tn } from "../../i18n";

/**
 * The weather tab of the catalog: where the seasons of the sky come from (a country, the game, one season), how often each kind of weather comes
 * (the blend), and every weather of every season with a small copy of the very sky of the game (the same landscape, not a picture of it).
 */

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** the hours of the clock to look at: just after the sun is up, noon, just before it goes down, midnight (they follow the length of the day of the season) */
export const HOURS: Array<[string, (dayH: number) => number]> = [
    ["Morning", d => 12 - d / 2 + 1.4],
    ["Noon", () => 12.5],
    ["Dusk", d => 12 + d / 2 - 0.35],
    ["Night", () => 0]
];
const hm = (h: number): string => t("{0} h {1} min", Math.floor(h), Math.round((h % 1) * 60));
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** the odds of a whole family of weather in a season */
const familyChance = (season: SeasonId, mix: Settings["mix"], family: FamilyId): number =>
    chances(season, mix).reduce((a, [id, p]) => (WEATHER_BY_ID[id].family === family ? a + p : a), 0);
/**
 * The player sets the odds of one family in the season shown (0..1); the others give way and keep their proportions (if they were all at 0,
 * they share what is left the way nature shares it). What is stored is still the multiplier of nature's odds, so the rest of the game does not change.
 */
const moveShare = (season: SeasonId, mix: Settings["mix"], family: FamilyId, p: number): Settings["mix"] => {
    const ids = FAMILIES.map(f => f.id).filter(id => familyChance(season, {}, id) > 0);
    if (!ids.includes(family) || ids.length < 2) {
        return mix;
    }
    const nat = (id: FamilyId) => familyChance(season, {}, id);
    const cur = (id: FamilyId) => familyChance(season, mix, id);
    const others = ids.filter(id => id !== family);
    const curRest = others.reduce((a, id) => a + cur(id), 0);
    const natRest = others.reduce((a, id) => a + nat(id), 0);
    const target: { [id: string]: number } = { [family]: p };
    others.forEach(id => {
        target[id] = (1 - p) * (curRest > 0.0001 ? cur(id) / curRest : nat(id) / natRest);
    });
    const next: Settings["mix"] = { ...mix };
    ids.forEach(id => {
        const m = Math.round((target[id] / nat(id)) * 1000) / 1000;
        next[id] = Math.abs(m - 1) < 0.005 ? 1 : m;
    });
    return next;
};
const box: React.CSSProperties = { border: `1px solid ${T.line}`, borderRadius: 10, padding: SP[3], marginTop: SP[3] };

export const SOURCES: Array<[Source, string, string]> = [
    ["country", "A country", "Travel without packing! The seasons of the country you pick."],
    ["game", "The game's seasons", ""],
    ["fixed", "Always one", "Endless summer? Go on, then!"]
];

export const WeatherPanel: React.FC<{ stickTop: number; wide?: boolean }> = ({ stickTop, wide }) => {
    const settings = useWeatherSettings();
    const now = useMemo(() => new Date(), []);
    // what the player clicked on a card (a season and a weather); every change of the settings above (the source of the seasons, the country, the season, the blend)
    // takes it back, and the sky follows the settings again: the first weather of the blend, in the season the settings give
    const [picked, setPicked] = useState<{ season: SeasonId; weather: WeatherId } | null>(null);
    const mixKey = JSON.stringify(settings.mix);
    useEffect(() => {
        setPicked(null);
    }, [settings.source, settings.country, settings.fixed, mixKey]);
    const settingsSeason = seasonAt(settings, 0, now);
    const pvSeason: SeasonId = picked ? picked.season : settingsSeason;
    const pvWeather: WeatherId = useMemo(() => {
        if (picked) {
            return picked.weather;
        }
        const list = chances(settingsSeason, settings.mix);
        const sunny = list.find(c => c[0] === "sunny");
        return sunny && Object.keys(settings.mix).length === 0 ? "sunny" : list.reduce((a, c) => (c[1] > a[1] ? c : a), list[0])[0];
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [picked, settingsSeason, mixKey]);
    const [pvHour, setPvHour] = useState(1);
    const [pvDir, setPvDir] = useState<1 | -1>(1);
    const preview: Resolved = useMemo(
        () => ({ season: pvSeason, cond: conditionsFor(pvSeason, WEATHER_BY_ID[pvWeather].fx, weatherTempC(pvSeason, pvWeather, 14), 12.5, dayLength(pvSeason), pvDir), windDir: pvDir, tempC: weatherTempC(pvSeason, pvWeather, 14), cold: false, dayH: dayLength(pvSeason), next: pvSeason, sblend: 0, weather: pvWeather, prev: pvWeather, blend: 1, fx: WEATHER_BY_ID[pvWeather].fx }),
        [pvSeason, pvWeather, pvDir]
    );
    const clockAt = HOURS[pvHour][1](preview.dayH);

    const country = findCountry(settings.country);
    // "Find my country": the place of the device (the browser asks for permission), else the language of the browser
    const [locating, setLocating] = useState(false);
    const [found, setFound] = useState<{ name: string; how: "place" | "language" } | null>(null);
    const pickCountry = (name: string, how: "place" | "language") => {
        setContinent(continentOf(name));
        set({ country: name });
        setFound({ name, how });
        setLocating(false);
    };
    const findMine = () => {
        const byLanguage = () => pickCountry(countryOfLanguage(browserLanguages()), "language");
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            byLanguage();
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            pos => pickCountry(nearestCountry(pos.coords.latitude, pos.coords.longitude), "place"),
            byLanguage,
            { timeout: 10000, maximumAge: 600000 }
        );
    };
    const [continent, setContinent] = useState(() => continentOf(settings.country));
    const todaySeason = seasonAt({ ...settings, source: settings.source === "game" ? "country" : settings.source }, 0, now);
    const set = (patch: Partial<Settings>) => setWeatherSettings(patch);
    const mixed = FAMILIES.some(f => settings.mix[f.id] !== undefined && settings.mix[f.id] !== 1);

    return (
        <>
            <div style={wide ? { display: "flex", gap: SP[4], alignItems: "flex-start" } : undefined}>
            {/* the small sky: it is the sky of the game, drawn by the same code (on a wide screen on the left, as the scenes of the other tabs; else above the text) */}
            <div
                style={
                    wide
                        ? { position: "sticky", top: stickTop + SP[2], zIndex: PANEL.stickyWeather, flex: "0 0 44%", minWidth: 0, marginTop: SP[2] }
                        : { position: "sticky", top: stickTop, zIndex: PANEL.stickyWeather, background: "rgb(23, 26, 31)", padding: `${SP[2]}px 0`, marginTop: SP[2], order: 0 }
                }
            >
                <div style={wide ? undefined : { maxWidth: 440 }}>
                    <LandscapePreview hour={clockAt} wx={preview} />
                </div>
                <div style={{ display: "flex", gap: SP[1], flexWrap: "wrap", alignItems: "center", marginTop: SP[1] }}>
                    <b>
                        {WEATHER_BY_ID[pvWeather].icon} {t(WEATHER_BY_ID[pvWeather].name)}
                    </b>
                    <span style={{ opacity: 0.75 }}>{t("{0}, about {1}°C", t(SEASON_BY_ID[pvSeason].name).toLowerCase(), weatherTempC(pvSeason, pvWeather, clockAt))}</span>
                </div>
                <div style={{ display: "flex", gap: SP[1], flexWrap: "wrap", alignItems: "center", marginTop: SP[1] }}>
                    <Btn small title={t("Which way the wind blows: the rain and the snow slant that way, the clouds, leaves and balloons go that way")} onClick={() => setPvDir(d => (d === 1 ? -1 : 1))}>
                        {t("Wind")} {pvDir === 1 ? "→" : "←"}
                    </Btn>
                    {HOURS.map(([name], i) => (
                        <Btn key={name} small primary={pvHour === i} onClick={() => setPvHour(i)}>
                            {t(name)}
                        </Btn>
                    ))}
                </div>
                <Small style={{ marginTop: SP[1] }}>
                    {(c => [
                        c.precip === "none" ? t("no precipitation") : `${t(c.precipLevel + " " + c.precip)}, ${c.precipMmH} mm/h`,
                        t("wind {0} km/h (gusts {1})", c.windKmh, c.gustKmh),
                        t("clouds {0}%", c.cloudPct),
                        t("visibility {0}", c.visibilityM >= 1000 ? Math.round(c.visibilityM / 100) / 10 + " km" : c.visibilityM + " m"),
                        t("humidity {0}%", c.humidityPct),
                        t("feels like {0}°C", c.feelsC),
                        `UV ${c.uvIndex}`,
                        c.thunder ? t("thunder") : "",
                        c.slippery ? t("slippery ground") : c.wetGround ? t("wet ground") : ""
                    ].filter(Boolean).join(" · "))(preview.cond)}
                </Small>
            </div>

            <div style={wide ? { flex: 1, minWidth: 0 } : undefined}>
            <Small style={{ marginTop: SP[2] }}>
                {t("You are the boss of the sky, too! The weather changes every few hours of the clock. The elevators do not mind: they work the same in any weather.")}
            </Small>

            <div style={box}>
                <b>{t("Seasons")}</b>
                <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], margin: `${SP[2]}px 0` }}>
                    {SOURCES.map(([id, name]) => (
                        <Btn key={id} small primary={settings.source === id} onClick={() => set({ source: id })}>
                            {t(name)}
                        </Btn>
                    ))}
                </div>
                <Small>
                    {settings.source === "game"
                        ? tn(GAME_SEASON_S / 60, "A new season every {0} minute of play.", "A new season every {0} minutes of play.", GAME_SEASON_S / 60)
                        : t(SOURCES.find(s => s[0] === settings.source)![2])}
                </Small>
                {settings.source === "country" ? (
                    <div style={{ marginTop: SP[2] }}>
                        <div style={{ display: "flex", gap: SP[2], flexWrap: "wrap", alignItems: "flex-end" }}>
                            <Select
                                label={t("Continent")}
                                value={continent}
                                options={CONTINENTS.map(c => [c.name, t(c.name)])}
                                onChange={name => {
                                    setContinent(name);
                                    set({ country: CONTINENTS.find(c => c.name === name)!.countries[0].name });
                                }}
                            />
                            <Select
                                label={t("Country")}
                                value={settings.country}
                                options={CONTINENTS.find(c => c.name === continent)!.countries.map(c => [c.name, t(c.name)])}
                                onChange={name => set({ country: name })}
                            />
                            <Btn small disabled={locating} onClick={findMine}>
                                {t(locating ? "Looking for your country..." : "Find my country")}
                            </Btn>
                        </div>
                        {found && found.name === settings.country ? (
                            <Small style={{ marginTop: SP[1] }}>
                                {found.how === "place"
                                    ? t("Your place says: {0}.", t(found.name))
                                    : t("No place: the language of the browser says {0} (the biggest country of that language).", t(found.name))}
                            </Small>
                        ) : null}
                        {country ? (
                            <Small style={{ marginTop: SP[1] }}>
                                {t(country.name)}: {t(country.kind === "tropical" ? "a wet and a dry season" : country.kind === "arid" ? "dry all the year" : "four seasons")}
                                {country.kind === "temperate" || country.kind === "cold" ? ", " + t(country.hemi === "S" ? "the southern hemisphere (the seasons the other way round)" : "the northern hemisphere") : ""}.{" "}
                                {country.note ? t(country.note) + ". " : ""}
                                {t("It is {0}: {1} there.", t(MONTHS[now.getMonth()]), t(SEASON_BY_ID[todaySeason].name).toLowerCase())}
                            </Small>
                        ) : null}
                    </div>
                ) : null}
                {settings.source === "fixed" ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], marginTop: SP[2] }}>
                        {SEASONS.map(s => (
                            <Btn key={s.id} small primary={settings.fixed === s.id} onClick={() => set({ fixed: s.id, mix: {} })}>
                                {s.icon} {t(s.name)}
                            </Btn>
                        ))}
                    </div>
                ) : null}
            </div>

            <div style={box}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: SP[2], flexWrap: "wrap" }}>
                    <b>{t("The blend")}</b>
                    <Btn small disabled={!mixed} onClick={() => set({ mix: {} })}>
                        {t("Reset all to nature")}
                    </Btn>
                </div>
                <Small style={{ marginTop: SP[1] }}>
                    {t("The sliders show the odds of each kind of weather ({0}). Pull one up and the others move over. No snow in the summer, sorry.", t(SEASON_BY_ID[todaySeason].name).toLowerCase())}
                </Small>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: `${SP[2]}px ${SP[4]}px`, marginTop: SP[2] }}>
                    {FAMILIES.map(f => {
                        const nature = familyChance(todaySeason, {}, f.id);
                        const mine = familyChance(todaySeason, settings.mix, f.id);
                        const has = nature > 0;
                        return (
                            <div key={f.id}>
                                <SliderField
                                    caption={`${f.icon} ${t(f.name)}`}
                                    captionWidth={108}
                                    ariaLabel={t("{0} weather, the odds in percent", t(f.name))}
                                    value={Math.round(mine * 100)}
                                    min={0}
                                    max={100}
                                    step={1}
                                    disabled={!has}
                                    readout={pct(mine)}
                                    onChange={n => set({ mix: moveShare(todaySeason, settings.mix, f.id, n / 100) })}
                                    style={{ fontSize: "inherit", color: "inherit" }}
                                />
                                <Small style={{ marginLeft: 108 + SP[2] }}>{has ? t("nature {0}", pct(nature)) : t("none in the {0}", t(SEASON_BY_ID[todaySeason].name).toLowerCase())}</Small>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div style={box}>
                <b>{t("Drawing")}</b>
                <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], margin: `${SP[2]}px 0` }}>
                    {(["auto", "full", "light"] as const).map(q => (
                        <Btn key={q} small primary={settings.quality === q} onClick={() => set({ quality: q })}>
                            {t(q === "auto" ? "Automatic" : q === "full" ? "Full" : "Light")}
                        </Btn>
                    ))}
                </div>
                <Small>{t("Does the game stutter? Pick Light.")}</Small>
            </div>

            {SEASONS.map(s => (
                <div key={s.id} style={{ marginTop: SP[4] }}>
                    <b style={{ fontSize: 16 }}>
                        {s.icon} {t(s.name)}
                    </b>
                    <Small>
                        {t(s.text)} {t("Daylight: about {0} (the clock of the tower keeps its own hours).", hm(dayLength(s.id)))}
                    </Small>
                    <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
                        {chances(s.id).map(([id, natural]) => {
                            const w = WEATHER_BY_ID[id];
                            const mine = chances(s.id, settings.mix).find(c => c[0] === id)![1];
                            const isPicked = pvWeather === id && pvSeason === s.id;
                            return (
                                <FaceCard
                                    key={id}
                                    seen
                                    onClick={() => {
                                        setPicked({ season: s.id, weather: id });
                                    }}
                                    style={{ textAlign: "left", cursor: "pointer", outline: isPicked ? `2px solid ${T.lamp}` : undefined }}
                                >
                                    <b>
                                        {w.icon} {t(w.name)}
                                    </b>
                                    <div style={{ margin: `${SP[1]}px 0` }}>{t(w.text)}</div>
                                    <div style={{ color: T.lamp }}>
                                        {t("Chance in {0}: {1}. About {2}°C by day", t(s.name).toLowerCase(), pct(natural), weatherTempC(s.id, id, 14))}
                                        {mixed && Math.round(mine * 100) !== Math.round(natural * 100) ? " " + t("(with your blend {0})", pct(mine)) : ""}
                                    </div>
                                    <div style={{ color: T.info, marginTop: SP[1] }}>{t(isPicked ? (wide ? "Playing on the left" : "Playing above") : "Watch")}</div>
                                </FaceCard>
                            );
                        })}
                    </Faces>
                </div>
            ))}
            </div>
            </div>
        </>
    );
};
