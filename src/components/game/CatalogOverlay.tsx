import React, { useEffect, useRef, useState } from "react";
import { effectText } from "../../game/tools";
import { CATALOG, CATEGORIES, CatId, isSeen, stageOf } from "../../game/catalog";
import { DEMOS } from "../../game/demos";
import { FACE_HINTS } from "../../game/faces";
import { Progress } from "../../game/storage";
import { FEE_WORD, perDay, UPGRADES } from "../../game/game";

import { ALL_MOODS } from "../../simulation/engine";
import { FACES } from "../stickman/StickMan";
import { forTouch, isWideCatalog } from "../../screen";
import DemoStage from "./DemoStage";
import { Portrait } from "./CatalogPortrait";
import { Card, FaceCard, Faces, Overlay, Row, Small, Veil } from "./GameStyled";
import { T, SP, FS } from "./theme";
import { Btn, Check, IconBtn } from "../ui";
import { IS_DEV } from "./shared";
import { GlossaryPanel } from "./GlossaryPanel";
import { WeatherPanel } from "./WeatherPanel";
import { HEARABLE, SoundsPanel } from "./SoundsPanel";
import { isHeard } from "../../game/sound";
import { isDecember, setXmasOff, xmasOff, XmasButton } from "../xmas/Xmas";
import { PANEL } from "../../layers";

/** ". Salary: 8 / 16 coins a day" for what is paid every day of the clock */
const feeText = (id: string): string => {
    const u = UPGRADES.find(x => x.id === id);
    return u && u.fee ? ". " + FEE_WORD[u.feeKind || "subscription"] + ": " + u.fee.map(perDay).join(" / ") + " coins a day" : "";
};

const REVEAL_KEY = "lift-catalog-reveal-all";

const HEAD_H = 52; // the title with the close button
const TABS_H = 44; // the height of the row of categories
const TOP_H = HEAD_H + TABS_H; // all of it sticks to the top; the scene sticks below it
// what an empty card says it is, by category
const UNSEEN: { [cat: string]: string } = { xmas: "A guest", people: "A person", behaviours: "A behaviour", events: "An event", upgrades: "An upgrade", actions: "An action" };
const allFaces = ALL_MOODS.filter(m => FACE_HINTS[m]);
/** the cards of this category play a scene of the building next to the list (the people do not: their portraits move on the cards) */
const hasScene = (cat: string): boolean => cat !== "people" && cat !== "behaviours" && cat !== "xmas"; // (Santa moves on his portrait, like the people)

/** "12/80": what the player has found out so far (faces and catalog entries) */
export const catalogLabel = (progress: Progress): string => {
    const seenFaces = allFaces.filter(m => progress.faces[m]).length;
    const entriesSeen = CATALOG.filter(e => e.cat !== "faces" && e.cat !== "xmas" && isSeen(e, progress.seen)).length;
    return `${seenFaces + entriesSeen + HEARABLE.filter(isHeard).length}/${allFaces.length + CATALOG.filter(e => e.cat !== "xmas").length + HEARABLE.length}`;
};

export const CatalogOverlay: React.FC<{ progress: Progress; onClose: () => void }> = ({ progress, onClose }) => {
    const [catTab, setCatTab] = useState<CatId | "sounds" | "glossary" | "weather">("people");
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
        <Overlay full onClick={() => onClose()}>
            <Card ref={cardRef} onClick={e => e.stopPropagation()} style={{ maxWidth: wide ? 1180 : 680, paddingTop: 0, height: "100vh" /* always as tall as the window allows (max-height of the card caps it): never changes with the category */ }}>
                {/* no padding above the card: the scene below sticks to its very top edge, so nothing can scroll by above it */}
                {/* the title with the close button and the categories (one row that scrolls sideways) stay at the top; the scene sticks right below */}
                <div style={{ position: "sticky", top: 0, zIndex: PANEL.stickyTop, background: "rgb(23, 26, 31)", margin: `0 -${SP[1]}px`, padding: `0 ${SP[1]}px` }}>
                <div style={{ height: HEAD_H, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <h2 style={{ margin: 0 }}>Catalog</h2>
                    {IS_DEV ? (
                        <Check checked={revealAll} onChange={setRevealAll} title="Development only" style={{ marginLeft: "auto", marginRight: SP[3], fontSize: FS.sm, color: T.muted }}>
                            Reveal all
                        </Check>
                    ) : null}
                    <IconBtn aria-label="Close the catalog" onClick={() => onClose()}>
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
                            {c.name}
                        </Btn>
                    ))}
                    <Btn small primary={catTab === "weather"} style={{ flex: "none" }} onClick={() => setCatTab("weather")}>
                        Weather
                    </Btn>
                    <Btn small primary={catTab === "glossary"} style={{ flex: "none" }} onClick={() => setCatTab("glossary")}>
                        Glossary
                    </Btn>
                    <Btn small primary={catTab === "sounds"} style={{ flex: "none" }} onClick={() => setCatTab("sounds")}>
                        Sounds
                    </Btn>
                </Row>
                </div>
                {catTab === "xmas" ? (
                    <Check
                        checked={off}
                        onChange={on => {
                            setXmasOff(on);
                            setOff(on);
                        }}
                        style={{ marginTop: SP[3] }}
                    >
                        Turn off the Christmas mode
                    </Check>
                ) : null}
                {catTab === "weather" ? (
                    <WeatherPanel stickTop={TOP_H} wide={wide} />
                ) : catTab === "glossary" ? (
                    <GlossaryPanel />
                ) : catTab === "sounds" ? (
                    <SoundsPanel revealAll={revealAll} />
                ) : catTab === "faces" ? (
                    <>
                        <Small style={{ marginTop: SP[2] }}>
                            Faces you have seen: {seen.length}/{allFaces.length}. Every new
                            face is written down here. Gray ones show how to find them.
                        </Small>
                        <Faces>
                            {allFaces.map(m => {
                                const known = revealAll || !!progress.faces[m];
                                return (
                                    <FaceCard key={m} seen={known}>
                                        <div className="face">{FACES[m]}</div>
                                        <b>{known ? FACE_HINTS[m].name : <Veil />}</b>
                                        <div>{forTouch(FACE_HINTS[m].hint)}</div>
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
                                                  background: "rgb(23, 26, 31)",
                                                  borderBottom: `1px solid ${T.line}`
                                              }
                                    }
                                >
                                    <b style={{ display: "block", marginBottom: SP[1] }}>{shown(chosen).name}</b>
                                    <DemoStage key={chosen.id} demo={DEMOS[chosen.id]} />
                                </div>
                            ) : null;
                        })()}
                        <div style={wide ? { flex: 1, minWidth: 0 } : undefined}>
                        <Small style={{ marginTop: SP[2] }}>
                            {(() => {
                                const inTab = CATALOG.filter(e => e.cat === catTab);
                                const word = ({ people: "People", behaviours: "Behaviours", events: "Events", upgrades: "Upgrades", actions: "Actions" } as { [cat: string]: string })[catTab] || "Entries";
                                return `${word} you have seen: ${inTab.filter(knownEntry).length}/${inTab.length}. `;
                            })()}
                            What you have met in a run is written down here the moment you meet it. The faded cards are things you have not seen yet: they stay empty until you do.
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
                                        <b>{known ? shown(e).name : <Veil />}</b>
                                        <div style={{ margin: `${SP[1]}px 0` }}>
                                            {known ? forTouch(shown(e).text) : e.hint ? <i>{forTouch(e.hint)}</i> : `${UNSEEN[e.cat] || "Something"} you have not seen yet.`}
                                        </div>
                                        {known ? (
                                        <div style={{ color: T.lamp }}>
                                            {e.cat === "upgrades" && UPGRADES.some(u => u.id === e.id)
                                                ? `Price: ${UPGRADES.find(u => u.id === e.id)!.prices.join(" / ")} coins` + feeText(e.id)
                                                : forTouch(e.where)}
                                        </div>
                                        ) : null}
                                        {e.chance && known ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>
                                                Chance: {forTouch(e.chance)}
                                            </div>
                                        ) : null}
                                        {known && effectText(e.id) ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>{effectText(e.id)}</div>
                                        ) : null}
                                        {known && DEMOS[e.id] ? (
                                            <div style={{ color: T.info, marginTop: SP[1] }}>
                                                {picked ? (wide ? "Playing on the left" : "Playing above") : "Watch"}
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
        </Overlay>

    );
};
