import React from "react";
import { DoorIcon } from "./DoorIcon";
import styled, { keyframes } from "styled-components";
import { DIFFICULTIES, Difficulty, GameState } from "../../game/game";
import { Progress } from "../../game/storage";
import { forTouch } from "../../screen";
import { PICKS } from "../../game/runplan";
import { Card, Display, LevelCard, Overlay, Pill, Row, Small, Stars } from "./GameStyled";
import { Btn, Disclosure, LanguageSwitch, NightBtn, Segmented } from "../ui";
import { catalogLabel } from "./CatalogOverlay";
import { BookIcon, PlayIcon, SnoozeIcon } from "./icons";
import { fmt, starText } from "./shared";
import { DayReport, STAR_BAR, WEEK_DAYS, stageName, stageTower, starLine, topFloorOf } from "../../game/week";
import { T, SP, FS, R } from "./theme";
import { GAME_NAME, VERSION } from "../../version";
import { BEDTIME_NAME, BED_FADE_S } from "../../game/bedtime";
import { PAGE } from "../../layers";
import { t } from "../../i18n";


const levelKeys = Object.keys(DIFFICULTIES) as Difficulty[];

// The lit button and the notch under it slide together: same geometry, same timing.
const SLIDE = "0.22s cubic-bezier(0.4, 0, 0.2, 1)";
const slotWidth = (n: number) => `((100% - 8px - ${(n - 1) * 4}px) / ${n})`;
const slotLeft = (pos: number, n: number) => `calc(4px + ${pos} * (${slotWidth(n)} + 4px))`;
const slotCentre = (pos: number, n: number) => `calc(4px + ${pos} * (${slotWidth(n)} + 4px) + ${slotWidth(n)} / 2)`;

const SlidingSegmented = styled(Segmented)<{ pos: number; count: number }>`
    position: relative;
    &::before {
        content: "";
        position: absolute;
        top: 4px;
        bottom: 4px;
        left: ${props => slotLeft(props.pos, props.count)};
        width: calc${props => slotWidth(props.count)};
        border-radius: ${R.sm}px;
        background: ${T.lamp};
        transition: left ${SLIDE};
    }
    && button {
        position: relative;
    }
    && button.on {
        background: transparent;
    }
`;

// All blurbs share one grid cell, so the panel is always as tall as the longest one at the
// current width (phone or desktop) and never jumps. The notch points at the selected button.
const DescPanel = styled.div<{ pos: number; count: number }>`
    position: relative;
    display: grid;
    margin: ${SP[2]}px 0 ${SP[4]}px;
    padding: ${SP[3]}px;
    background: #12141a;
    border: 1px solid ${T.lamp};
    border-radius: ${R.sm}px;
    > * {
        grid-area: 1 / 1;
        margin: 0;
        visibility: hidden;
    }
    > .on {
        visibility: visible;
    }
    &::before {
        content: "";
        position: absolute;
        top: -6px;
        left: ${props => slotCentre(props.pos, props.count)};
        width: 10px;
        height: 10px;
        margin-left: -5px;
        background: #12141a;
        border-top: 1px solid ${T.lamp};
        border-left: 1px solid ${T.lamp};
        transform: rotate(45deg);
        transition: left ${SLIDE};
    }
`;

// how to play, one action per line, said once (the catalog has the details)
export const HOW_TO = [
    "The cars drive themselves. You help the people who wait too long.",
    "Right-click a floor: the quickest car rushes there. Then it needs 12 seconds of rest.",
    "The bar over a head is patience. Click a waiting person to cheer them up. It works twice!",
    "Rides bring coins. Spend them in the shop.",
    "A yellow sign? The car is broken: click it to call the engineer.",
    "Lights out? Click the fuse box on the ground floor, by the stairs.",
    "Do not leave a lobby packed for too long, or the day is lost."
];
export const HOW_BEDTIME = [
    "Play as always, or just lie back and watch.",
    "You cannot lose, even with the satisfaction at zero.",
    "Shhh: no fire alarm, no power cut, no drill, no quarrels. New floors build themselves.",
    "The nights are long, the weather is gentle, and everybody yawns.",
    "The elevator music is free, and it slows down after 14 minutes.",
    "After about half an hour the tower falls asleep. Sweet dreams!"
];
const HowTo = styled.ul`
    margin: 0 0 ${SP[3]}px;
    padding-left: ${SP[4]}px;
    font-size: ${FS.sm}px;
    line-height: 1.45;
    li + li {
        margin-top: ${SP[1]}px;
    }
`;

const TitleRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${SP[3]}px;
    && h1 {
        margin: 0;
        min-width: 0;
        /* on a narrow phone the name gets smaller, so that the switch stays in its row */
        font-size: min(${FS.h1}px, 7.4vw);
    }
`;

export const MenuScreen: React.FC<{
    difficulty: Difficulty;
    progress: Progress;
    onDifficulty: (d: Difficulty) => void;
    onStart: () => void;
    onBedtime: () => void;
    onCatalog: () => void;
}> = ({ difficulty, progress, onDifficulty, onStart, onBedtime, onCatalog }) => {
    // the rules are open for a player who has never played, and one tap away for everybody else
    const [rules, setRules] = React.useState(!progress.coached);
    const [night, setNight] = React.useState(false);
    return (
    <Overlay bare>
        <Card>
            {/* the name of the game, and beside it the choice of the language */}
            <TitleRow>
                <h1>{GAME_NAME}</h1>
                <LanguageSwitch />
            </TitleRow>
            <Small title={t("The version of the game")} style={{ marginBottom: SP[3], color: T.dim }}>
                v{VERSION}
            </Small>
            <Small style={{ marginBottom: SP[4], fontSize: FS.md }}>
                {t("You are the boss of the elevators in a tower that keeps growing! Take everybody where they are going before their patience runs out.")}
            </Small>
            <SlidingSegmented role="radiogroup" aria-label={t("Difficulty")} pos={levelKeys.indexOf(difficulty)} count={levelKeys.length}>
                {(Object.keys(DIFFICULTIES) as Difficulty[]).map(d => (
                    <button key={d} role="radio" aria-checked={difficulty === d} className={difficulty === d ? "on" : ""} onClick={() => onDifficulty(d)}>
                        {t(DIFFICULTIES[d].name)}
                    </button>
                ))}
            </SlidingSegmented>
            <DescPanel pos={levelKeys.indexOf(difficulty)} count={levelKeys.length}>
                {levelKeys.map(d => (
                    <Small key={d} aria-hidden={d !== difficulty} className={d === difficulty ? "on" : ""}>
                        {t(DIFFICULTIES[d].blurb)}
                    </Small>
                ))}
            </DescPanel>
            <Btn primary style={{ width: "100%", fontSize: FS.lg, padding: `${SP[3]}px ${SP[4]}px` }} onClick={() => onStart()}>
                <PlayIcon size={15} /> {t("Start")}
            </Btn>
            <Disclosure id="rules-toggle" style={{ borderTop: 0 }} aria-expanded={rules} aria-controls="rules" onClick={() => setRules(r => !r)}>
                {t("How to play")} <span aria-hidden>▾</span>
            </Disclosure>
            {rules ? (
                <div id="rules" style={{ paddingBottom: SP[2] }}>
                    <HowTo>
                        {HOW_TO.map(line => (
                            <li key={line}>{forTouch(t(line))}</li>
                        ))}
                    </HowTo>
                    <Small>
                        {t("A game has seven stages: the tower goes from floor {0} up to floor {1}. A stage is one day, about four minutes. Make it to the night: ★. With {2}% satisfaction: ★★. With {3}%: ★★★. Then the tower grows and you choose a strategy. Satisfaction at zero? You play that day again.", topFloorOf(0), topFloorOf(WEEK_DAYS - 1), STAR_BAR[0], STAR_BAR[1])}
                    </Small>
                </div>
            ) : null}
            {/* the mode to fall asleep to: not a difficulty, so it has a button of its own */}
            <NightBtn style={{ marginTop: SP[3] }} onClick={() => onBedtime()}>
                <SnoozeIcon size={46} />
                <span>
                    <b>{t(BEDTIME_NAME)}</b>
                    <small>{t("Long nights, lots of yawns, nothing to lose. In half an hour the tower falls asleep.")}</small>
                </span>
            </NightBtn>
            <Disclosure style={{ borderTop: 0 }} aria-expanded={night} aria-controls="bedtime-rules" onClick={() => setNight(n => !n)}>
                {t("How {0} works", t(BEDTIME_NAME))} <span aria-hidden>▾</span>
            </Disclosure>
            {night ? (
                <HowTo id="bedtime-rules">
                    {HOW_BEDTIME.map(line => (
                        <li key={line}>{t(line)}</li>
                    ))}
                </HowTo>
            ) : null}
            <div style={{ height: SP[3] }} />
            <Btn small style={{ width: "100%" }} onClick={() => onCatalog()}>
                <BookIcon /> {t("Catalog")} {catalogLabel(progress)}
            </Btn>
            {/* the best of the player, at the very end of the menu, under the catalog */}
            <Small style={{ textAlign: "center", margin: `${SP[3]}px 0 0` }}>
                {t("Best tower ★ {0} of {1} · best score {2}", progress.stars.long || 0, WEEK_DAYS * 3, progress.best.long || 0)}
            </Small>
        </Card>
    </Overlay>
    );
};

export const PausedScreen: React.FC<{ onResume: () => void; onRestart: () => void; onMenu: () => void }> = ({ onResume, onRestart, onMenu }) => (
    <Overlay style={{ background: "rgba(8,9,12,0.5)" }}>
        <Card style={{ maxWidth: 340, textAlign: "center" }}>
            <h2>{t("Paused")}</h2>
            <Btn primary style={{ width: "100%", marginBottom: SP[2] }} onClick={() => onResume()}>
                <PlayIcon size={14} /> {t("Resume")}
            </Btn>
            <Row style={{ margin: 0 }}>
                <Btn style={{ flex: 1 }} onClick={() => onRestart()}>
                    {t("Restart")}
                </Btn>
                <Btn style={{ flex: 1 }} onClick={() => onMenu()}>
                    {t("Menu")}
                </Btn>
            </Row>
        </Card>
    </Overlay>
);

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div style={{ background: T.plate, border: `1px solid ${T.line}`, borderRadius: R.md, padding: `${SP[2]}px ${SP[2]}px`, textAlign: "left" }}>
        <div style={{ fontSize: FS.xs, color: T.muted }}>{label}</div>
        <div style={{ fontSize: FS.lg, fontWeight: 600 }}>{value}</div>
    </div>
);

export const ResultScreen: React.FC<{
    g: GameState;
    progress: Progress;
    t: number;
    day: number;
    onRetryDay: () => void;
    onAgain: () => void;
    onMenu: () => void;
}> = ({ g, progress, t: lasted, day, onRetryDay, onAgain, onMenu }) => (
    <Overlay style={{ background: "rgba(8,9,12,0.6)" }}>
        <Card style={{ textAlign: "center" }}>
            <h1>{t("{0} is lost", stageName(day))}</h1>
            <Small>{stageTower(day)}</Small>
            <Small style={{ marginBottom: SP[3] }}>{t(g.why)}</Small>
            <Stars>{starLine(g.stars, WEEK_DAYS * 3)}</Stars>
            <Small style={{ marginBottom: SP[2] }}>{t("The stars of the tower so far: {0} of {1}.", g.stars, WEEK_DAYS * 3)}</Small>
            <Btn primary style={{ width: "100%", margin: `${SP[2]}px 0 ${SP[3]}px` }} onClick={() => onRetryDay()}>
                <PlayIcon size={14} /> {t("Play {0} again", stageName(day).toLowerCase())}
            </Btn>
            <Display big>{g.score}</Display>
            <Small style={{ margin: `${SP[1]}px 0 ${SP[3]}px` }}>{t("Score · best {0}", progress.best.long || 0)}</Small>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP[2], marginBottom: SP[3] }}>
                <Stat label={t("Lasted")} value={fmt(lasted)} />
                <Stat label={t("Delivered")} value={g.delivered} />
                <Stat label={t("Stairs taken")} value={g.gaveUp} />
                <Stat label={t("VIPs delivered / lost")} value={`${g.vipDelivered} / ${g.vipLost}`} />
            </div>
            <div style={{ height: SP[2] }} />
            <Row>
                <Btn style={{ flex: 1 }} onClick={() => onMenu()}>
                    {t("Menu")}
                </Btn>
                <Btn style={{ flex: 1 }} onClick={() => onAgain()}>
                    {t("New tower")}
                </Btn>
            </Row>
        </Card>
    </Overlay>
);

/** a new floor: one of three perks, for the rest of the run */
// the choice pops up in the middle of play: a tap meant for a little person must not pick a perk, so for a moment it ignores clicks
// (it looks the same all the time: nothing is grayed out)
const PICK_ARM_MS = 900;
export const PickScreen: React.FC<{ offer: string[]; floors: number; onPick: (id: string) => void }> = ({ offer, floors, onPick }) => {
    const [armed, setArmed] = React.useState(false);
    React.useEffect(() => {
        const id = window.setTimeout(() => setArmed(true), PICK_ARM_MS);
        return () => window.clearTimeout(id);
    }, []);
    return (
    <Overlay style={{ background: "rgba(8,9,12,0.55)" }}>
        <Card>
            <h2>{t("Top floor: {0}", floors - 1)}</h2>
            <Small style={{ marginBottom: SP[3] }}>{t("The building grew. Choose one perk for the rest of the run.")}</Small>
            {offer.map(id => {
                const p = PICKS.find(x => x.id === id);
                if (!p) return null; // a pick taken out of the game (a saved offer may still name it)
                return (
                    <LevelCard key={id} locked={false} onClick={() => armed && onPick(id)} style={{ margin: `${SP[2]}px 0`, width: "100%", display: "flex", gap: SP[3], alignItems: "center" }}>
                        <span style={{ fontSize: FS.h2, width: 34, textAlign: "center" }}>{p.id === "doors" ? <DoorIcon size={30} trim={1} /> : p.icon}</span>
                        <span>
                            <b>{t(p.name)}</b>
                            <Small>{t(p.desc)}</Small>
                        </span>
                    </LevelCard>
                );
            })}
            <Small style={{ marginTop: SP[3], opacity: 0.8 }}>{t("A taller tower costs more to run: salaries and subscriptions rise 18% with every floor above floor 4, and so does the electricity of the cars.")}</Small>
        </Card>
    </Overlay>
    );
};

/** THE NIGHT CLOSES THE DAY (week.ts): what the day was like, its stars, the new floor and the choice of a strategy for tomorrow */
export const NightScreen: React.FC<{ report: DayReport; week: number[]; offer: string[] | null; onNext: (pick: string | null) => void }> = ({ report, week, offer, onNext }) => {
    const [pick, setPick] = React.useState<string | null>(null);
    const [armed, setArmed] = React.useState(false);
    React.useEffect(() => {
        const id = window.setTimeout(() => setArmed(true), PICK_ARM_MS);
        return () => window.clearTimeout(id);
    }, []);
    const next = Math.min(WEEK_DAYS - 1, report.day + 1);
    return (
        <Overlay style={{ background: "rgba(8,9,12,0.6)" }}>
            <Card style={{ textAlign: "center" }} role="dialog" aria-modal="true" aria-labelledby="night-title">
                <Small style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>{t("Night · stage {0} of {1}", report.day + 1, WEEK_DAYS)}</Small>
                <h2 id="night-title" style={{ margin: `${SP[1]}px 0` }}>{t("{0} is done", stageName(report.day))}</h2>
                <Small style={{ marginBottom: SP[1] }}>{stageTower(report.day)}</Small>
                <Stars>{starLine(report.stars)}</Stars>
                <Small style={{ marginBottom: SP[3] }}>
                    {t("Satisfaction at the end of the day:")} <b style={{ color: T.text }}>{report.sat}%</b>
                    {" · " + (report.stars < 3 ? t("{0}% would have been one more star", report.stars < 2 ? STAR_BAR[0] : STAR_BAR[1]) : t("a perfect day"))}
                </Small>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP[2], marginBottom: SP[3] }}>
                    <Stat label={t("Delivered")} value={report.delivered} />
                    <Stat label={t("Stairs taken")} value={report.gaveUp} />
                    <Stat label={t("Average wait")} value={`${report.avgWaitS} s`} />
                    <Stat label={t("VIPs delivered / lost")} value={`${report.vipOk} / ${report.vipLost}`} />
                </div>
                <Small style={{ marginBottom: SP[3] }}>
                    {t("The tower:")} {week.map((n, i) => <span key={i} title={stageTower(i)} style={{ marginRight: SP[2] }}>{t("floor {0}", topFloorOf(i))} {starLine(n)}</span>)}
                </Small>
                {offer ? (
                    <>
                        <h3 style={{ margin: `${SP[2]}px 0 0` }}>{report.newFloor ? t("A new floor was built tonight: floor {0}", report.floors - 1) : t("A strategy for the next stage")}</h3>
                        <Small style={{ marginBottom: SP[2] }}>{t("Choose one, for the rest of the game.")}</Small>
                        {offer.map(id => {
                            const p = PICKS.find(x => x.id === id);
                            if (!p) return null;
                            return (
                                <LevelCard
                                    key={id}
                                    locked={false}
                                    aria-pressed={pick === id}
                                    onClick={() => armed && setPick(id)}
                                    style={{ margin: `${SP[2]}px 0`, width: "100%", display: "flex", gap: SP[3], alignItems: "center", textAlign: "left", ...(pick === id ? { borderColor: T.lamp, boxShadow: `0 0 0 1px ${T.lamp}` } : {}) }}
                                >
                                    <span style={{ fontSize: FS.h2, width: 34, textAlign: "center" }}>{p.id === "doors" ? <DoorIcon size={30} trim={1} /> : p.icon}</span>
                                    <span>
                                        <b>{t(p.name)}</b>
                                        <Small>{t(p.desc)}</Small>
                                    </span>
                                </LevelCard>
                            );
                        })}
                    </>
                ) : null}
                <Btn primary disabled={!!offer && !pick} style={{ width: "100%", marginTop: SP[3] }} onClick={() => onNext(pick)}>
                    <PlayIcon size={14} /> {offer && !pick ? t("Choose a strategy first") : t("On to {0}: up to floor {1}", stageName(next).toLowerCase(), topFloorOf(next))}
                </Btn>
                <Small style={{ marginTop: SP[2], opacity: 0.8 }}>{t("Everybody is asleep until the morning: a good time for the shop.")}</Small>
            </Card>
        </Overlay>
    );
};

// ---- Bedtime: the tower goes to sleep (bedtime.ts) ----
const darken = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;
const goOut = keyframes`
    from { opacity: 1; }
    to { opacity: 0.35; }
`;
/** the dark that falls slowly over the whole page while the sounds fade */
export const Dusk = styled.div`
    position: fixed;
    inset: 0;
    z-index: ${PAGE.asleep};
    background: #000;
    pointer-events: none;
    animation: ${darken} ${BED_FADE_S}s ease-in both;
`;
// nearly black, so that it lights the room as little as it can; the words come slowly and after a while go dim (the phone switches the screen off by itself)
const Asleep = styled.div`
    position: fixed;
    inset: 0;
    z-index: ${PAGE.windowFull};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: ${SP[5]}px;
    background: #000;
    color: ${T.muted};
    text-align: center;
    > div {
        width: 100%;
        max-width: 320px;
        animation: ${darken} 4s ease-out both;
    }
    > div > div {
        animation: ${goOut} 20s ease-in 25s both;
    }
`;
export const AsleepScreen: React.FC<{ delivered: number; nights: number; onMenu: () => void }> = ({ delivered, nights, onMenu }) => (
    <Asleep role="dialog" aria-modal="true" aria-labelledby="asleep-title">
        <div>
            <div>
                <h2 id="asleep-title" style={{ margin: `0 0 ${SP[3]}px`, fontSize: FS.h2, fontWeight: 600 }}>{t("The tower is asleep")}</h2>
                <Small style={{ marginBottom: SP[1], fontSize: FS.md }}>{t("{0} people are home, after {1} quiet nights.", delivered, nights)}</Small>
                <Small style={{ marginBottom: SP[5], fontSize: FS.md }}>{t("Good night.")}</Small>
                <Btn small onClick={() => onMenu()}>
                    {t("Menu")}
                </Btn>
            </div>
        </div>
    </Asleep>
);

/** the night of the last stage: the tower is complete, the game is won */
export const WeekScreen: React.FC<{ g: GameState; progress: Progress; harder: string | null; onNextWeek: () => void; onMenu: () => void }> = ({ g, progress, harder, onNextWeek, onMenu }) => (
    <Overlay style={{ background: "rgba(8,9,12,0.6)" }}>
        <Card style={{ textAlign: "center" }} role="dialog" aria-modal="true" aria-labelledby="week-title">
            <h1 id="week-title">{t("The tower is complete")}</h1>
            <Small style={{ marginBottom: SP[3] }}>{t(g.why)}</Small>
            <Display big>
                ★ {g.stars} <span style={{ fontSize: FS.lg, color: T.muted }}>{t("of {0}", WEEK_DAYS * 3)}</span>
            </Display>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: SP[1], margin: `${SP[3]}px 0` }}>
                {(g.days || []).map((n, i) => (
                    <div key={i} style={{ background: T.plate, border: `1px solid ${T.line}`, borderRadius: R.md, padding: SP[1] }}>
                        <div style={{ fontSize: FS.xs, color: T.muted }} title={stageTower(i)}>{topFloorOf(i)}</div>
                        <div style={{ fontSize: FS.sm, color: T.lamp }}>{"★".repeat(n) || "–"}</div>
                    </div>
                ))}
            </div>
            {/* the whole week: the counts of GameState run from the first stage (week.ts takes each day's share by subtracting) */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP[2], marginBottom: SP[3] }}>
                <Stat label={t("Delivered")} value={g.delivered} />
                <Stat label={t("Stairs taken")} value={g.gaveUp} />
                <Stat label={t("VIPs delivered / lost")} value={`${g.vipDelivered} / ${g.vipLost}`} />
                <Stat label={t("Coins left")} value={Math.floor(g.coins)} />
            </div>
            <Small style={{ marginBottom: SP[3] }}>
                {t("Score {0} · best tower ★ {1}", g.score, progress.stars.long || 0)}
            </Small>
            <Row>
                <Btn style={{ flex: 1 }} onClick={() => onMenu()}>
                    {t("Menu")}
                </Btn>
                <Btn primary style={{ flex: 1 }} onClick={() => onNextWeek()}>
                    {harder ? t("A new tower: {0}", harder) : t("A new tower")}
                </Btn>
            </Row>
        </Card>
    </Overlay>
);
