import React, { useState } from "react";
import { CATALOG, CATEGORIES, CatId } from "../../game/catalog";
import { DEMOS } from "../../game/demos";
import { FACE_HINTS } from "../../game/faces";
import { Progress } from "../../game/storage";
import { UPGRADES } from "../../game/game";
import { ALL_MOODS } from "../../simulation/engine";
import { FACES } from "../stickman/StickMan";
import { forTouch } from "../../screen";
import DemoStage from "./DemoStage";
import { Btn, Card, FaceCard, Faces, Overlay, Row, Small } from "./GameStyled";
import { IS_DEV } from "./shared";
import { T } from "./theme";

const allFaces = ALL_MOODS.filter(m => FACE_HINTS[m]);

/** "12/80": what the player has found out so far (faces and catalog entries) */
export const catalogLabel = (progress: Progress): string => {
    const seenFaces = allFaces.filter(m => progress.faces[m]).length;
    const entriesSeen = CATALOG.filter(e => e.cat !== "faces" && (IS_DEV || e.always || (progress.seen || {})[e.id])).length;
    return `${seenFaces + entriesSeen}/${allFaces.length + CATALOG.length}`;
};

export const CatalogOverlay: React.FC<{ progress: Progress; onClose: () => void }> = ({ progress, onClose }) => {
    const [catTab, setCatTab] = useState<CatId>("people");
    const [demoId, setDemoId] = useState<string | null>(null);
    const seen = ALL_MOODS.filter(m => progress.faces[m] && FACE_HINTS[m]);
    return (
        <Overlay onClick={() => onClose()}>
            <Card onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
                <h2>Catalog</h2>
                <Row style={{ flexWrap: "wrap", gap: 6, justifyContent: "flex-start" }}>
                    {CATEGORIES.map(c => (
                        <Btn
                            key={c.id}
                            small
                            primary={catTab === c.id}
                            onClick={() => setCatTab(c.id)}
                        >
                            {c.name}
                        </Btn>
                    ))}
                </Row>
                {catTab === "faces" ? (
                    <>
                        <Small style={{ marginTop: 8 }}>
                            Faces you have seen: {seen.length}/{allFaces.length}. Every new
                            face gives you 5 coins. Grey ones show how to find them.
                        </Small>
                        <Faces>
                            {allFaces.map(m => {
                                const known = !!progress.faces[m];
                                return (
                                    <FaceCard key={m} seen={known}>
                                        <div className="face">{known ? FACES[m] : "?"}</div>
                                        <b>{known ? FACE_HINTS[m].name : "???"}</b>
                                        <div>{FACE_HINTS[m].hint}</div>
                                    </FaceCard>
                                );
                            })}
                        </Faces>
                    </>
                ) : (
                    <>
                        <Small style={{ marginTop: 8 }}>
                            {catTab === "people" || catTab === "events"
                                ? "These are written down when you meet them. Grey ones show where to find them."
                                : catTab === "upgrades"
                                ? "Everything you can buy, and what it changes in the building."
                                : "Everything you can do with your hands."}
                        </Small>
                        {(() => {
                            const inTab = CATALOG.filter(e => e.cat === catTab);
                            const isKnown = (e: { id: string; always?: boolean }) =>
                                IS_DEV || e.always || !!(progress.seen || {})[e.id];
                            const chosen =
                                inTab.find(e => e.id === demoId && isKnown(e)) ||
                                inTab.find(isKnown);
                            return chosen ? (
                                // sticky: the scene stays in view while the list scrolls
                                <div
                                    style={{
                                        position: "sticky",
                                        top: -20,
                                        zIndex: 5,
                                        padding: "10px 0 4px",
                                        margin: "0 -4px",
                                        background: "rgb(23, 26, 31)",
                                        borderBottom: `1px solid ${T.line}`
                                    }}
                                >
                                    <b style={{ display: "block", marginBottom: 4 }}>{chosen.name}</b>
                                    <DemoStage key={chosen.id} demo={DEMOS[chosen.id]} />
                                </div>
                            ) : null;
                        })()}
                        <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
                            {CATALOG.filter(e => e.cat === catTab).map(e => {
                                const known = IS_DEV || e.always || !!(progress.seen || {})[e.id];
                                const picked = known && demoId === e.id;
                                return (
                                    <FaceCard
                                        key={e.id}
                                        seen={known}
                                        onClick={known ? () => setDemoId(e.id) : undefined}
                                        style={{
                                            textAlign: "left",
                                            cursor: known ? "pointer" : undefined,
                                            outline: picked ? `2px solid ${T.lamp}` : undefined
                                        }}
                                    >
                                        <b>{known ? e.name : "???"}</b>
                                        <div style={{ margin: "3px 0" }}>
                                            {known ? forTouch(e.text) : "Not met yet."}
                                        </div>
                                        <div style={{ color: T.lamp }}>
                                            {e.cat === "upgrades"
                                                ? `Price: ${(UPGRADES.find(u => u.id === e.id || (e.id === "vipkey" && u.id === "vipkey")) || { prices: [] }).prices.join(" / ")} coins`
                                                : forTouch(e.where)}
                                        </div>
                                        {e.chance ? (
                                            <div style={{ color: T.info, marginTop: 3 }}>
                                                Chance: {forTouch(e.chance)}
                                            </div>
                                        ) : null}
                                        {known && DEMOS[e.id] ? (
                                            <div style={{ color: T.info, marginTop: 3 }}>
                                                {picked ? "Playing above" : "Watch"}
                                            </div>
                                        ) : null}
                                    </FaceCard>
                                );
                            })}
                        </Faces>
                    </>
                )}
                <Row style={{ justifyContent: "center", marginTop: 12 }}>
                    <Btn onClick={() => onClose()}>Close</Btn>
                </Row>
            </Card>
        </Overlay>

    );
};
