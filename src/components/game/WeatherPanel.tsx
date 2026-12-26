import React, { useEffect, useMemo, useState } from "react";
import { CONTINENTS, continentOf, findCountry } from "../../game/countries";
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

/**
 * The weather tab of the catalog: where the seasons of the sky come from (the date, a country, the game), how often each kind of weather comes
 * (the blend), and every weather of every season with a small copy of the very sky of the game (the same landscape, not a picture of it).
 */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** the hours of the clock to look at: just after the sun is up, noon, just before it goes down, midnight (they follow the length of the day of the season) */
const HOURS: Array<[string, (dayH: number) => number]> = [
    ["Morning", d => 12 - d / 2 + 1.4],
    ["Noon", () => 12.5],
    ["Dusk", d => 12 + d / 2 - 0.35],
    ["Night", () => 0]
];
const hm = (h: number): string => `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min`;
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

const SOURCES: Array<[Source, string, string]> = [
    ["real", "The date", "The seasons of the northern hemisphere by the date of your device: the classic spring, summer, autumn and winter. The default."],
    ["country", "A country", "The seasons the country really has: the south has winter in July, and near the equator there are no four seasons, only a wet and a dry one."],
    ["game", "The game's seasons", `The four seasons follow each other during a run, one every ${GAME_SEASON_S / 60} minutes of play, starting with the season of today.`],
    ["fixed", "Always one", "The same season all the time."]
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
    const [continent, setContinent] = useState(() => continentOf(settings.country));
    const todaySeason = seasonAt({ ...settings, source: settings.source === "game" ? "real" : settings.source }, 0, now);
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
                        {WEATHER_BY_ID[pvWeather].icon} {WEATHER_BY_ID[pvWeather].name}
                    </b>
                    <span style={{ opacity: 0.75 }}>in {SEASON_BY_ID[pvSeason].name.toLowerCase()}, about {weatherTempC(pvSeason, pvWeather, clockAt)}°C</span>
                    <span style={{ flex: 1 }} />
                    <Btn small title="Which way the wind blows: the rain and the snow slant that way, the clouds, leaves and balloons go that way" onClick={() => setPvDir(d => (d === 1 ? -1 : 1))}>
                        Wind {pvDir === 1 ? "→" : "←"}
                    </Btn>
                    {HOURS.map(([name], i) => (
                        <Btn key={name} small primary={pvHour === i} onClick={() => setPvHour(i)}>
                            {name}
                        </Btn>
                    ))}
                </div>
                <Small style={{ marginTop: SP[1] }}>
                    {(c => [
                        c.precip === "none" ? "no precipitation" : `${c.precipLevel} ${c.precip}, ${c.precipMmH} mm/h`,
                        `wind ${c.windKmh} km/h (gusts ${c.gustKmh})`,
                        `clouds ${c.cloudPct}%`,
                        `visibility ${c.visibilityM >= 1000 ? Math.round(c.visibilityM / 100) / 10 + " km" : c.visibilityM + " m"}`,
                        `humidity ${c.humidityPct}%`,
                        `feels like ${c.feelsC}°C`,
                        `UV ${c.uvIndex}`,
                        c.thunder ? "thunder" : "",
                        c.slippery ? "slippery ground" : c.wetGround ? "wet ground" : ""
                    ].filter(Boolean).join(" · "))(preview.cond)}
                </Small>
            </div>

            <div style={wide ? { flex: 1, minWidth: 0 } : undefined}>
            <Small style={{ marginTop: SP[2] }}>
                The sky behind the tower has seasons and weather. It colors the hills, the light in the windows, the roof and the foot of the house, and it decides what
                flies by. A weather lasts a few hours of the clock on the wall and then changes slowly into the next one. The lamps of the tower go on when it gets dark outside. It never changes how the tower works.
            </Small>

            <div style={box}>
                <b>Seasons</b>
                <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], margin: `${SP[2]}px 0` }}>
                    {SOURCES.map(([id, name]) => (
                        <Btn key={id} small primary={settings.source === id} onClick={() => set({ source: id })}>
                            {name}
                        </Btn>
                    ))}
                </div>
                <Small>{SOURCES.find(s => s[0] === settings.source)![2]}</Small>
                {settings.source === "country" ? (
                    <div style={{ marginTop: SP[2] }}>
                        <div style={{ display: "flex", gap: SP[2], flexWrap: "wrap" }}>
                            <Select
                                label="Continent"
                                value={continent}
                                options={CONTINENTS.map(c => [c.name, c.name])}
                                onChange={name => {
                                    setContinent(name);
                                    set({ country: CONTINENTS.find(c => c.name === name)!.countries[0].name });
                                }}
                            />
                            <Select
                                label="Country"
                                value={settings.country}
                                options={CONTINENTS.find(c => c.name === continent)!.countries.map(c => [c.name, c.name])}
                                onChange={name => set({ country: name })}
                            />
                        </div>
                        {country ? (
                            <Small style={{ marginTop: SP[1] }}>
                                {country.name}: {country.kind === "tropical" ? "a wet and a dry season" : country.kind === "arid" ? "dry all the year" : "four seasons"}
                                {country.kind === "temperate" || country.kind === "cold" ? (country.hemi === "S" ? ", the southern hemisphere (the seasons the other way round)" : ", the northern hemisphere") : ""}.{" "}
                                {country.note ? country.note + ". " : ""}
                                It is {MONTHS[now.getMonth()]}: {SEASON_BY_ID[todaySeason].name.toLowerCase()} there.
                            </Small>
                        ) : null}
                    </div>
                ) : null}
                {settings.source === "fixed" ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], marginTop: SP[2] }}>
                        {SEASONS.map(s => (
                            <Btn key={s.id} small primary={settings.fixed === s.id} onClick={() => set({ fixed: s.id, mix: {} })}>
                                {s.icon} {s.name}
                            </Btn>
                        ))}
                    </div>
                ) : null}
                {settings.source === "real" ? (
                    <Small style={{ marginTop: SP[1] }}>
                        It is {MONTHS[now.getMonth()]}: {SEASON_BY_ID[todaySeason].name.toLowerCase()}.
                    </Small>
                ) : null}
            </div>

            <div style={box}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: SP[2], flexWrap: "wrap" }}>
                    <b>The blend</b>
                    <Btn small disabled={!mixed} onClick={() => set({ mix: {} })}>
                        Reset all to nature
                    </Btn>
                </div>
                <Small style={{ marginTop: SP[1] }}>
                    The sliders show the odds of each kind of weather in the {SEASON_BY_ID[todaySeason].name.toLowerCase()}; together they always make 100%. Move one and the others give way, keeping their proportions. They sit where nature puts them until you touch them, and they go back there whenever you pick a season. A season can only give what it has: no snow in the summer.
                </Small>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: `${SP[2]}px ${SP[4]}px`, marginTop: SP[2] }}>
                    {FAMILIES.map(f => {
                        const nature = familyChance(todaySeason, {}, f.id);
                        const mine = familyChance(todaySeason, settings.mix, f.id);
                        const has = nature > 0;
                        return (
                            <div key={f.id}>
                                <SliderField
                                    caption={`${f.icon} ${f.name}`}
                                    captionWidth={108}
                                    ariaLabel={f.name + " weather, the odds in percent"}
                                    value={Math.round(mine * 100)}
                                    min={0}
                                    max={100}
                                    step={1}
                                    disabled={!has}
                                    readout={pct(mine)}
                                    onChange={n => set({ mix: moveShare(todaySeason, settings.mix, f.id, n / 100) })}
                                    style={{ fontSize: "inherit", color: "inherit" }}
                                />
                                <Small style={{ marginLeft: 108 + SP[2] }}>{has ? `nature ${pct(nature)}` : `none in the ${SEASON_BY_ID[todaySeason].name.toLowerCase()}`}</Small>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div style={box}>
                <b>Drawing</b>
                <div style={{ display: "flex", flexWrap: "wrap", gap: SP[1], margin: `${SP[2]}px 0` }}>
                    {(["auto", "full", "light"] as const).map(q => (
                        <Btn key={q} small primary={settings.quality === q} onClick={() => set({ quality: q })}>
                            {q === "auto" ? "Automatic" : q === "full" ? "Full" : "Light"}
                        </Btn>
                    ))}
                </div>
                <Small>Light draws fewer layers of rain, snow and wind (it is what a phone or a weak computer gets by itself). Everything moves only on the GPU and only while there is weather to show.</Small>
            </div>

            {SEASONS.map(s => (
                <div key={s.id} style={{ marginTop: SP[4] }}>
                    <b style={{ fontSize: 16 }}>
                        {s.icon} {s.name}
                    </b>
                    <Small>
                        {s.text} Daylight: about {hm(dayLength(s.id))} (the clock of the tower keeps its own hours).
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
                                        {w.icon} {w.name}
                                    </b>
                                    <div style={{ margin: `${SP[1]}px 0` }}>{w.text}</div>
                                    <div style={{ color: T.lamp }}>
                                        Chance in {s.name.toLowerCase()}: {pct(natural)}. About {weatherTempC(s.id, id, 14)}°C by day
                                        {mixed && Math.round(mine * 100) !== Math.round(natural * 100) ? ` (with your blend ${pct(mine)})` : ""}
                                    </div>
                                    <div style={{ color: T.info, marginTop: SP[1] }}>{isPicked ? (wide ? "Playing on the left" : "Playing above") : "Watch"}</div>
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
