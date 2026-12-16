import React from "react";
import { DIFFICULTIES, Difficulty, GameState } from "../../game/game";
import { Level } from "../../game/levels";
import { Progress } from "../../game/storage";
import { forTouch } from "../../screen";
import { PICKS } from "../../game/runplan";
import { Btn, Card, LevelCard, Overlay, Row, Small, Stars } from "./GameStyled";
import { catalogLabel } from "./CatalogOverlay";
import { fmt, starText } from "./shared";

export const MenuScreen: React.FC<{
    difficulty: Difficulty;
    progress: Progress;
    onDifficulty: (d: Difficulty) => void;
    seedText: string;
    onSeed: (text: string) => void;
    onStart: () => void;
    onCatalog: () => void;
}> = ({ difficulty, progress, onDifficulty, seedText, onSeed, onStart, onCatalog }) => (
        <Overlay>
            <Card>
                <h1>🏢 Lift Manager</h1>
                <Small>
                    Keep the guests happy. Cheer people up, buy upgrades
                    and watch their faces: there is a lot to discover.
                </Small>
                <Row style={{ margin: "10px 0 4px" }}>
                    {(Object.keys(DIFFICULTIES) as Difficulty[]).map(d => (
                        <Btn
                            key={d}
                            small
                            primary={difficulty === d}
                            onClick={() => onDifficulty(d)}
                        >
                            {DIFFICULTIES[d].name}
                        </Btn>
                    ))}
                </Row>
                <Small style={{ marginBottom: 8 }}>{DIFFICULTIES[difficulty].blurb}</Small>
                <Row style={{ justifyContent: "center", margin: "10px 0 2px" }}>
                    <Btn primary onClick={() => onStart()}>
                        Start
                    </Btn>
                </Row>
                <Small style={{ textAlign: "center", marginBottom: 10 }}>
                    Best: {progress.best.long || 0} · {starText(progress.stars.long || 0)}
                </Small>
                <Row style={{ margin: "0 0 8px", alignItems: "center" }}>
                    <Small>Seed of the run (optional):</Small>
                    <input
                        value={seedText}
                        placeholder="random"
                        maxLength={9}
                        inputMode="numeric"
                        onChange={e => onSeed(e.target.value.replace(/[^0-9]/g, ""))}
                        style={{ width: 90, padding: "3px 6px", borderRadius: 6, border: "1px solid #666", background: "#1c1f26", color: "#fff" }}
                    />
                </Row>
                <Row>
                    <Btn small onClick={() => onCatalog()}>
                        📖 Catalog {catalogLabel(progress)}
                    </Btn>
                </Row>
            </Card>
        </Overlay>

);

export const BriefingScreen: React.FC<{
    level: Level;
    difficulty: Difficulty;
    seed: number;
    onBack: () => void;
    onStart: () => void;
}> = ({ level, difficulty, seed, onBack, onStart }) => (
        <Overlay>
            <Card>
                <h2>{level.name}</h2>
                <p>{level.blurb}</p>
                <Small>Difficulty: {DIFFICULTIES[difficulty].name} · seed {seed}</Small>
                <Small>
                    Keep the tower running. Every six minutes the building grows by two floors, up to thirteen; after the first thirty minutes
                    you have seen it all, but the game goes on. If satisfaction hits zero, it is game over.
                </Small>
                <Small style={{ margin: "8px 0" }}>💡 {forTouch(level.tip)}</Small>
                <Small>
                    Click a waiting person: a kind word makes them wait longer, but do not
                    overdo it. Press and drag to lift them. Click a broken car to call the engineer.
                    Crowned guests are VIPs.
                </Small>
                <Row style={{ marginTop: 14 }}>
                    <Btn onClick={() => onBack()}>Back</Btn>
                    <Btn primary onClick={() => onStart()}>
                        Start
                    </Btn>
                </Row>
            </Card>
        </Overlay>

);

export const PausedScreen: React.FC<{ onResume: () => void; onRestart: () => void; onMenu: () => void }> = ({ onResume, onRestart, onMenu }) => (
        <Overlay style={{ background: "rgba(10,10,14,0.45)" }}>
            <Card>
                <h2>Paused</h2>
                <Row>
                    <Btn primary onClick={() => onResume()}>
                        Resume
                    </Btn>
                    <Btn onClick={() => onRestart()}>Restart</Btn>
                    <Btn onClick={() => onMenu()}>Menu</Btn>
                </Row>
            </Card>
        </Overlay>

);

export const ResultScreen: React.FC<{
    g: GameState;
    progress: Progress;
    t: number;
    seed: number;
    onAgain: () => void;
    onMenu: () => void;
}> = ({ g, progress, t, seed, onAgain, onMenu }) => (
        <Overlay style={{ background: "rgba(10,10,14,0.55)" }}>
            <Card style={{ textAlign: "center" }}>
                <h1>Game over</h1>
                <Small>{g.why}</Small>
                {g.stars > 0 ? <Stars>{starText(g.stars)}</Stars> : null}
                {g.stars > 0 ? <Small>You got past 30 minutes with everything built, and kept going.</Small> : null}
                <p>
                    Score <b>{g.score}</b> · delivered {g.delivered} · stairs taken {g.gaveUp}
                    <br />
                    VIPs delivered {g.vipDelivered}, lost {g.vipLost}
                    {` · best ${progress.best.long || 0} · lasted ${fmt(t)}`}
                </p>
                <Small style={{ margin: "6px 0 10px" }}>
                    Seed of this run: <b>{seed}</b> (type it in the menu to play the same run again)
                </Small>
                <Row style={{ justifyContent: "center" }}>
                    <Btn onClick={() => onAgain()}>Try again</Btn>
                    <Btn onClick={() => onMenu()}>Menu</Btn>
                </Row>
            </Card>
        </Overlay>

);

/** a new floor: one of three perks, for the rest of the run */
export const PickScreen: React.FC<{ offer: string[]; floors: number; onPick: (id: string) => void }> = ({ offer, floors, onPick }) => (
    <Overlay style={{ background: "rgba(10,10,14,0.5)" }}>
        <Card>
            <h2>🏗 {floors} floors!</h2>
            <Small style={{ marginBottom: 10 }}>The building grew. Choose one perk for the rest of the run:</Small>
            {offer.map(id => {
                const p = PICKS.find(x => x.id === id)!;
                return (
                    <LevelCard key={id} locked={false} onClick={() => onPick(id)} style={{ margin: "6px 0", width: "100%" }}>
                        <b>
                            {p.icon} {p.name}
                        </b>
                        <Small>{p.desc}</Small>
                    </LevelCard>
                );
            })}
        </Card>
    </Overlay>
);
