import React, { useMemo, useState } from "react";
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
import { Btn, FaceCard, Faces, Small } from "./GameStyled";
import { SP, T } from "./theme";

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
const select: React.CSSProperties = { background: "rgb(30, 34, 41)", color: "inherit", border: `1px solid ${T.line}`, borderRadius: 8, padding: "6px 8px", font: "inherit", maxWidth: "100%" };
const box: React.CSSProperties = { border: `1px solid ${T.line}`, borderRadius: 10, padding: SP[3], marginTop: SP[3] };

const SOURCES: Array<[Source, string, string]> = [
    ["real", "The date", "The seasons of the northern hemisphere by the date of your device: the classic spring, summer, autumn and winter. The default."],
    ["country", "A country", "The seasons the country really has: the south has winter in July, and near the equator there are no four seasons, only a wet and a dry one."],
    ["game", "The game's seasons", `The four seasons follow each other during a run, one every ${GAME_SEASON_S / 60} minutes of play, starting with the season of today.`],
    ["fixed", "Always one", "The same season all the time."]
];

export const WeatherPanel: React.FC<{ stickTop: number }> = ({ stickTop }) => {
    const settings = useWeatherSettings();
    const now = useMemo(() => new Date(), []);
    const [pvWeather, setPvWeather] = useState<WeatherId>("sunny");
    const [pvSeason, setPvSeason] = useState<SeasonId>(() => seasonAt(settings, 0, now));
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
            <Small style={{ marginTop: SP[2] }}>
                The sky behind the tower has seasons and weather. It colors the hills, the light in the windows, the roof and the foot of the house, and it decides what
                flies by. A weather lasts a few hours of the clock on the wall and then changes slowly into the next one. It never changes how the tower works.
            </Small>

            {/* the small sky: it is the sky of the game, drawn by the same code */}
            <div style={{ position: "sticky", top: stickTop, zIndex: 4, background: "rgb(23, 26, 31)", padding: `${SP[2]}px 0`, marginTop: SP[2] }}>
                <div style={{ maxWidth: 440 }}>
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
                            <select
                                aria-label="Continent"
                                style={select}
                                value={continent}
                                onChange={e => {
                                    setContinent(e.target.value);
                                    const first = CONTINENTS.find(c => c.name === e.target.value)!.countries[0];
                                    set({ country: first.name });
                                }}
                            >
                                {CONTINENTS.map(c => (
                                    <option key={c.name} value={c.name}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <select aria-label="Country" style={select} value={settings.country} onChange={e => set({ country: e.target.value })}>
                                {CONTINENTS.find(c => c.name === continent)!.countries.map(c => (
                                    <option key={c.name} value={c.name}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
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
                            <Btn key={s.id} small primary={settings.fixed === s.id} onClick={() => set({ fixed: s.id })}>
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
                <b>The blend</b>
                <Small style={{ marginTop: SP[1] }}>
                    How much of each kind of weather you want, compared with nature (100%). A season can only give what it has: no snow in the summer, however high you turn it. Right now ({SEASON_BY_ID[todaySeason].name.toLowerCase()}) you get:{" "}
                    {chances(todaySeason, settings.mix)
                        .map(([id, p]) => `${WEATHER_BY_ID[id].name} ${pct(p)}`)
                        .join(", ")}
                    .
                </Small>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: `${SP[1]}px ${SP[4]}px`, marginTop: SP[2] }}>
                    {FAMILIES.map(f => {
                        const v = settings.mix[f.id] === undefined ? 1 : (settings.mix[f.id] as number);
                        return (
                            <label key={f.id} style={{ display: "flex", alignItems: "center", gap: SP[2] }}>
                                <span style={{ width: 108 }}>
                                    {f.icon} {f.name}
                                </span>
                                <input
                                    type="range"
                                    min={0}
                                    max={3}
                                    step={0.25}
                                    value={v}
                                    aria-label={f.name + " weather"}
                                    onChange={e => set({ mix: { ...settings.mix, [f.id as FamilyId]: parseFloat(e.target.value) } })}
                                    style={{ flex: 1, minWidth: 0 }}
                                />
                                <span style={{ width: 44, textAlign: "right" }}>{Math.round(v * 100)}%</span>
                            </label>
                        );
                    })}
                </div>
                {mixed ? (
                    <div style={{ marginTop: SP[2] }}>
                        <Btn small onClick={() => set({ mix: {} })}>
                            Back to nature
                        </Btn>
                    </div>
                ) : null}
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
                            const picked = pvWeather === id && pvSeason === s.id;
                            return (
                                <FaceCard
                                    key={id}
                                    seen
                                    onClick={() => {
                                        setPvWeather(id);
                                        setPvSeason(s.id);
                                    }}
                                    style={{ textAlign: "left", cursor: "pointer", outline: picked ? `2px solid ${T.lamp}` : undefined }}
                                >
                                    <b>
                                        {w.icon} {w.name}
                                    </b>
                                    <div style={{ margin: `${SP[1]}px 0` }}>{w.text}</div>
                                    <div style={{ color: T.lamp }}>
                                        Chance in {s.name.toLowerCase()}: {pct(natural)}. About {weatherTempC(s.id, id, 14)}°C by day
                                        {mixed && Math.round(mine * 100) !== Math.round(natural * 100) ? ` (with your blend ${pct(mine)})` : ""}
                                    </div>
                                    <div style={{ color: T.info, marginTop: SP[1] }}>{picked ? "Playing above" : "Watch"}</div>
                                </FaceCard>
                            );
                        })}
                    </Faces>
                </div>
            ))}
        </>
    );
};
