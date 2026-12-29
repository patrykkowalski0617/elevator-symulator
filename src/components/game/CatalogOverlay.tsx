import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { effectText } from "../../game/tools";
import { CATALOG, CATEGORIES, CatId, EGG_ALL_ON, EGG_HINT, EGG_ON, EGG_SCENES, EGG_TAB, isSeen, stageOf } from "../../game/catalog";
import { DEMOS } from "../../game/demos";
import { FACE_HINTS } from "../../game/faces";
import { Progress } from "../../game/storage";
import { FEE_WORD, perDay, UPGRADES } from "../../game/game";
import { UpgradeIcon } from "./UpgradeIcon";

import { ALL_MOODS } from "../../simulation/engine";
import { FACES } from "../stickman/StickMan";
import { forTouch, isWideCatalog } from "../../screen";
import DemoStage from "./DemoStage";
import { Portrait } from "./CatalogPortrait";
import { Card, FaceCard, Faces, Row, Small, Veil } from "./GameStyled";
import { Popup } from "./Popup";
import { T, SP, FS } from "./theme";
import { Btn, Check, IconBtn } from "../ui";
import { IS_DEV } from "./shared";
import { GlossaryPanel } from "./GlossaryPanel";
import { WeatherPanel } from "./WeatherPanel";
import { HEARABLE, SoundsPanel } from "./SoundsPanel";
import { isHeard } from "../../game/sound";
import { isDecember, setXmasOff, xmasOff, XmasButton } from "../xmas/Xmas";
import { PANEL } from "../../layers";
import { getLang, t, tn } from "../../i18n";
import { eggOff, eggsAllOff, setEggOff, setEggsAllOff } from "../../game/easteregg";

/** the easter eggs of the player's language (none: there is no tab for them) */
const eggScenes = () => (getLang() === "pl" ? EGG_SCENES : []);
/** their people, each once (Adaś is in both) */
const eggCast = () => eggScenes().reduce((all: { id: string; cat: string; name: string }[], s) => all.concat(s.cast.filter(c => !all.some(a => a.id === c.id))), []);

/** ". Salary: 8 / 16 coins a day" for what is paid every day of the clock */
const feeText = (id: string): string => {
    const u = UPGRADES.find(x => x.id === id);
    if (!u || !u.fee) {
        return "";
    }
    const fees = u.fee.map(perDay);
    return ". " + tn(fees[fees.length - 1], "{0}: {1} coin a day", "{0}: {1} coins a day", t(FEE_WORD[u.feeKind || "subscription"]), fees.join(" / "));
};

const priceText = (id: string): string => {
    const prices = UPGRADES.find(u => u.id === id)!.prices;
    return tn(prices[prices.length - 1], "Price: {0} coin", "Price: {0} coins", prices.join(" / "));
};

const REVEAL_KEY = "lift-catalog-reveal-all";

/** the head of an upgrade card: the picture in its fixed slot at the left, the name after it; on a phone the picture has a row of its own */
const UpHead = styled.div`
    display: flex;
    align-items: center;
    justify-content: flex-start;
    /* on a phone the picture is centred on a row of its own, the name centred under it */
    @media (max-width: 820px) {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: ${SP[1]}px;
    }
`;

// one flat color for the whole window: the sticky title, categories and scene must not differ from the rest
const SHEET = "rgb(23, 26, 31)";
const HEAD_H = 52; // the title with the close button
const TABS_H = 44; // the height of the row of categories
const TOP_H = HEAD_H + TABS_H; // all of it sticks to the top; the scene sticks below it
// what an empty card says it is, by category
export const UNSEEN: { [cat: string]: string } = { xmas: "A guest", people: "A person", behaviours: "A behaviour", events: "An event", upgrades: "An upgrade", actions: "An action" };
const allFaces = ALL_MOODS.filter(m => FACE_HINTS[m]);
/** the cards of this category play a scene of the building next to the list (the people do not: their portraits move on the cards) */
const hasScene = (cat: string): boolean => cat !== "people" && cat !== "behaviours" && cat !== "xmas"; // (Santa moves on his portrait, like the people)

/** "12/80": what the player has found out so far (faces and catalog entries) */
export const catalogLabel = (progress: Progress): string => {
    const seenFaces = allFaces.filter(m => progress.faces[m]).length;
    const entriesSeen = CATALOG.filter(e => e.cat !== "faces" && e.cat !== "xmas" && isSeen(e, progress.seen)).length;
    const eggsSeen = eggCast().filter(e => isSeen(e, progress.seen)).length;
    return `${seenFaces + entriesSeen + eggsSeen + HEARABLE.filter(isHeard).length}/${allFaces.length + CATALOG.filter(e => e.cat !== "xmas").length + eggCast().length + HEARABLE.length}`;
};

export const CatalogOverlay: React.FC<{ progress: Progress; onClose: () => void }> = ({ progress, onClose }) => {
    const [catTab, setCatTab] = useState<CatId | "sounds" | "glossary" | "weather" | "eggs">("people");
    const [noEggs, setNoEggs] = useState(eggsAllOff);
    const [noEgg, setNoEgg] = useState(() => ({ winda: eggOff("winda"), wiertla: eggOff("wiertla") }));
    // development only: show every card as if it had been met (remembered between visits)
    const [revealAll, setRevealAllState] = useState<boolean>(() => IS_DEV && window.localStorage.getItem(REVEAL_KEY) === "1");
    const setRevealAll = (on: boolean) => {
        setRevealAllState(on);
        window.localStorage.setItem(REVEAL_KEY, on ? "1" : "0");
    };
    const [off, setOff] = useState(xmasOff);
    const [demoId, setDemoId] = useState<string | null>(null);
    // on a wide screen the scene stands on the left and the cards scroll on the right
    const [wide, setWide] = useState(isWideCatalog);
    useEffect(() => {
        const on = () => setWide(isWideCatalog());
        window.addEventListener("resize", on);
        return () => window.removeEventListener("resize", on);
    }, []);
    // the card that plays above: the one the player picked, or else the first one he knows (it must be marked too)
    const knownEntry = (e: { id: string; cat: string; needs?: string }) => revealAll || isSeen(e, progress.seen);
    // a card with stages tells more after every sighting (all of it in the dev reveal)
    const shown = (e: typeof CATALOG[number]) =>
        stageOf(e, revealAll && e.stages ? Object.assign({}, progress.seen, ...e.stages.map((_, i) => ({ [e.id + "#" + (i + 1)]: true }))) : progress.seen);
    const tabEntries = CATALOG.filter(e => e.cat === catTab);
    const playing = (tabEntries.find(e => e.id === demoId && knownEntry(e)) || tabEntries.find(knownEntry) || { id: "" }).id;
    const seen = ALL_MOODS.filter(m => progress.faces[m] && FACE_HINTS[m]);
    // switching the category scrolls the list to the card that plays above (the first known one), so the player lands on it
    const cardRef = useRef<HTMLDivElement>(null);
    const firstTab = useRef(true);
    useEffect(() => {
        if (firstTab.current) {
            firstTab.current = false;
            return;
        }
        const t = window.setTimeout(() => {
            const card = cardRef.current;
            if (!card) {
                return;
            }
            const el = card.querySelector("[data-playing=\"true\"]") as HTMLElement | null;
            const stage = card.querySelector("[data-stage]") as HTMLElement | null;
            const base = card.getBoundingClientRect().top;
            card.scrollTop = el ? Math.max(0, el.getBoundingClientRect().top - base + card.scrollTop - TOP_H - (stage && !isWideCatalog() ? stage.offsetHeight : 0) - SP[2]) : 0;
        }, 150);
        return () => window.clearTimeout(t);
    }, [catTab]);
    return (
        <Popup full openedBy="player" onClick={() => onClose()}>
            <Card ref={cardRef} onClick={e => e.stopPropagation()} style={{ maxWidth: wide ? 1180 : 680, paddingTop: 0, background: SHEET, height: "var(--app-h)" /* always as tall as the window allows (max-height of the card caps it): never changes with the category */ }}>
                {/* no padding above the card: the scene below sticks to its very top edge, so nothing can scroll by above it */}
                {/* the title with the close button and the categories (one row that scrolls sideways) stay at the top; the scene sticks right below */}
                <div style={{ position: "sticky", top: 0, zIndex: PANEL.stickyTop, background: SHEET, margin: `0 -${SP[1]}px`, padding: `0 ${SP[1]}px` }}>
                <div style={{ height: HEAD_H, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <h2 style={{ margin: 0 }}>{t("Catalog")}</h2>
                    {IS_DEV ? (
                        <Check checked={revealAll} onChange={setRevealAll} title={t("Development only")} style={{ marginLeft: "auto", marginRight: SP[3], fontSize: FS.sm, color: T.muted }}>
                            {t("Reveal all")}
                        </Check>
                    ) : null}
                    <IconBtn aria-label={t("Close the catalog")} onClick={() => onClose()}>
                        ✕
                    </IconBtn>
                </div>
                <Row
                    style={{
                        height: TABS_H,
                        alignItems: "center",
                        flexWrap: "nowrap",
                        overflowX: "auto",
                        gap: SP[1],
                        justifyContent: "flex-start",
                        margin: 0
                    }}
                >
                    {CATEGORIES.filter(c => c.id !== "xmas" || isDecember()).map(c => (
                        <Btn
                            key={c.id}
                            small
                            primary={catTab === c.id}
                            style={{ flex: "none", ...(c.id === "xmas" ? { position: "relative", overflow: "hidden" } : {}) }}
                            onClick={() => setCatTab(c.id)}
                        >
                            {c.id === "xmas" ? <XmasButton /> : null}
                            {t(c.name)}
                        </Btn>
                    ))}
                    {eggCast().length ? (
                        <Btn small primary={catTab === "eggs"} style={{ flex: "none" }} onClick={() => setCatTab("eggs")}>
                            {EGG_TAB}
                        </Btn>
                    ) : null}
                    <Btn small primary={catTab === "weather"} style={{ flex: "none" }} onClick={() => setCatTab("weather")}>
                        {t("Weather")}
                    </Btn>
                    <Btn small primary={catTab === "glossary"} style={{ flex: "none" }} onClick={() => setCatTab("glossary")}>
                        {t("Glossary")}
                    </Btn>
                    <Btn small primary={catTab === "sounds"} style={{ flex: "none" }} onClick={() => setCatTab("sounds")}>
                        {t("Sounds")}
                    </Btn>
                </Row>
                </div>
                {catTab === "xmas" ? (
                    <>
                        <Check
                            checked={!off}
                            onChange={on => {
                                setXmasOff(!on);
                                setOff(!on);
                            }}
                            style={{ marginTop: SP[3] }}
                        >
                            {t("Christmas mode on")}
                        </Check>
                        <Small style={{ marginTop: SP[1] }}>{t("Checked: the decorations are up in December. Unchecked: the building has none.")}</Small>
                    </>
                ) : null}
                {catTab === "eggs" ? (
                    // one switch for all of them, then one box to a scene: its people with their names, and its own switch
                    <>
                        <Check
                            checked={!noEggs}
                            onChange={on => {
                                setEggsAllOff(!on);
                                setNoEggs(!on);
                            }}
                            style={{ marginTop: SP[3] }}
                        >
                            {EGG_ALL_ON}
                        </Check>
                        <Small style={{ marginTop: SP[1] }}>{EGG_HINT}</Small>
                        <Small style={{ marginTop: SP[2] }}>{t("{0} you have seen: {1}/{2}.", t("People"), eggCast().filter(knownEntry).length, eggCast().length)}</Small>
                        <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))", marginTop: SP[3] }}>
                            {eggScenes().map(scene => (
                                <FaceCard key={scene.id} seen $off={!!(noEggs || noEgg[scene.id])}>
                                    <b>{scene.title}</b>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP[2], margin: `${SP[3]}px 0` }}>
                                        {scene.cast.map(e => (
                                            <div key={e.id}>
                                                <Portrait id={e.id} known={knownEntry(e)} />
                                                <b>{knownEntry(e) ? e.name : <Veil />}</b>
                                            </div>
                                        ))}
                                    </div>
                                    <Check
                                        checked={!(noEggs || noEgg[scene.id])}
                                        disabled={noEggs}
                                        onChange={on => {
                                            setEggOff(scene.id, !on);
                                            setNoEgg({ ...noEgg, [scene.id]: !on });
                                        }}
                                    >
                                        {EGG_ON}
                                    </Check>
                                </FaceCard>
                            ))}
                        </Faces>
                    </>
                ) : catTab === "weather" ? (
                    <WeatherPanel stickTop={TOP_H} wide={wide} />
                ) : catTab === "glossary" ? (
                    <GlossaryPanel />
                ) : catTab === "sounds" ? (
                    <SoundsPanel revealAll={revealAll} />
                ) : catTab === "faces" ? (
                    <>
                        <Small style={{ marginTop: SP[2] }}>
                            {t("Faces you have seen: {0}/{1}. Every new face lands here by itself. The gray ones are still hiding.", seen.length, allFaces.length)}
                        </Small>
                        <Faces>
                            {allFaces.map(m => {
                                const known = revealAll || !!progress.faces[m];
                                return (
                                    <FaceCard key={m} seen={known}>
                                        <div className="face">{FACES[m]}</div>
                                        <b>{known ? t(FACE_HINTS[m].name) : <Veil />}</b>
                                        <div>{forTouch(t(FACE_HINTS[m].hint))}</div>
                                    </FaceCard>
                                );
                            })}
                        </Faces>
                    </>
                ) : (
                    <div style={wide ? { display: "flex", gap: SP[4], alignItems: "flex-start" } : undefined}>
                        {(() => {
                            const inTab = CATALOG.filter(e => e.cat === catTab);
                            const isKnown = knownEntry;
                            // the people have no scene of the building: their portraits move on the cards (the lab plays any of them in the game)
                            const chosen = !hasScene(catTab)
                                ? undefined
                                : inTab.find(e => e.id === demoId && isKnown(e)) ||
                                inTab.find(isKnown);
                            return chosen ? (
                                // sticky: the scene stays in view while the list scrolls (above it, or on the left of it on a wide screen)
                                <div
                                    data-stage
                                    style={
                                        wide
                                            ? {
                                                  position: "sticky",
                                                  top: TOP_H + SP[2],
                                                  zIndex: PANEL.stickyStage,
                                                  flex: "0 0 44%",
                                                  minWidth: 0,
                                                  marginTop: SP[2]
                                              }
                                            : {
                                                  position: "sticky",
                                                  top: TOP_H,
                                                  zIndex: PANEL.stickyStage,
                                                  padding: `${SP[2]}px 0 ${SP[1]}px`,
                                                  margin: "0 -4px",
                                                  background: SHEET,
                                                  borderBottom: `1px solid ${T.line}`
                                              }
                                    }
                                >
                                    <b style={{ display: "block", marginBottom: SP[1] }}>{t(shown(chosen).name)}</b>
                                    <DemoStage key={chosen.id} demo={DEMOS[chosen.id]} />
                                </div>
                            ) : null;
                        })()}
                        <div style={wide ? { flex: 1, minWidth: 0 } : undefined}>
                        <Small style={{ marginTop: SP[2] }}>
                            {(() => {
                                const inTab = CATALOG.filter(e => e.cat === catTab);
                                const word = ({ people: "People", behaviours: "Behaviours", events: "Events", upgrades: "Upgrades", actions: "Actions" } as { [cat: string]: string })[catTab] || "Entries";
                                return t("{0} you have seen: {1}/{2}.", t(word), inTab.filter(knownEntry).length, inTab.length) + " ";
                            })()}
                            {t("Whatever you meet lands here by itself. The faded cards are still a secret!")}
                        </Small>
                        <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
                            {/* what the player has seen first; the rest are faded cards, nothing is told about them */}
                            {CATALOG.filter(e => e.cat === catTab)
                                .sort((a, b) => Number(knownEntry(b)) - Number(knownEntry(a)))
                                .map(e => {
                                const known = knownEntry(e);
                                const picked = known && hasScene(e.cat) && playing === e.id;
                                return (
                                    <FaceCard
                                        key={e.id}
                                        data-playing={picked}
                                        seen={known}
                                        onClick={known && hasScene(e.cat) ? () => setDemoId(e.id) : undefined}
                                        style={{
                                            textAlign: "left",
                                            cursor: known && hasScene(e.cat) ? "pointer" : undefined,
                                            outline: picked ? `2px solid ${T.lamp}` : undefined
                                        }}
                                    >
                                        {e.cat === "people" || e.cat === "behaviours" || e.cat === "xmas" ? <Portrait id={e.id} known={known} /> : null}
                                        {/* an upgrade of the shop: its picture is the one of the shop (UpgradeIcon.tsx), shown once it is known */}
                                        {known && e.cat === "upgrades" && UPGRADES.some(u => u.id === e.id) ? (
                                            <UpHead>
                                                <UpgradeIcon id={e.id} />
                                                <b>{t(shown(e).name)}</b>
                                            </UpHead>
                                        ) : (
                                            <b>{known ? t(shown(e).name) : <Veil />}</b>
                                        )}
                                        <div style={{ margin: `${SP[1]}px 0` }}>
                                            {known ? forTouch(t(shown(e).text)) : e.hint ? <i>{forTouch(t(e.hint))}</i> : t("{0} you have not seen yet.", t(UNSEEN[e.cat] || "Something"))}
                                        </div>
                                        {known ? (
                                        <div style={{ color: T.lamp }}>
                                            {e.cat === "upgrades" && UPGRADES.some(u => u.id === e.id)
                                                ? priceText(e.id) + feeText(e.id)
                                                : forTouch(t(e.where))}
                                        </div>
                                        ) : null}
                                        {e.chance && known ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>
                                                {t("Chance:")} {forTouch(t(e.chance))}
                                            </div>
                                        ) : null}
                                        {known && effectText(e.id) ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>{effectText(e.id)}</div>
                                        ) : null}
                                        {known && DEMOS[e.id] && picked ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>
                                                {t(wide ? "Playing on the left" : "Playing above")}
                                            </div>
                                        ) : null}
                                    </FaceCard>
                                );
                            })}
                        </Faces>
                        </div>
                    </div>
                )}
            </Card>
        </Popup>

    );
};
