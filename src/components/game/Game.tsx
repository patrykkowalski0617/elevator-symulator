import React, {
    useCallback,
    useContext,
    useEffect,
    useReducer,
    useRef,
    useState
} from "react";
import {
    BuildingContext,
    GameApiContext,
    ShaftActionsContext
} from "../../context";
import { moodOf, ALL_MOODS, DEFAULT_PERKS } from "../../simulation/engine";
import { LEVELS, Level } from "../../game/levels";
import {
    GameState,
    newGame,
    applyEvent,
    checkEnd,
    perksFor,
    priceOf,
    UPGRADES,
    crowdAt,
    surgeAt,
    newArrival
} from "../../game/game";
import { FACE_HINTS } from "../../game/faces";
import { loadProgress, saveProgress, Progress } from "../../game/storage";
import { FACES } from "../stickman/StickMan";
import { maxCarsForScreen, usePhone } from "../../screen";
import {
    Hud,
    MiniBar,
    Bar,
    Sheet,
    ShopBtn,
    MiniRow,
    SidePanel,
    Title,
    Small,
    Row,
    Meter,
    MeterFill,
    Btn,
    Shop,
    ShopItem,
    CarChip,
    Overlay,
    Card,
    LevelGrid,
    LevelCard,
    Faces,
    FaceCard,
    Toasts,
    Toast,
    Banner,
    Stars
} from "./GameStyled";

const TICK_MS = 250;
const MAX_CARS = 6;
const carLimit = () => Math.min(MAX_CARS, maxCarsForScreen());

type Screen = "off" | "menu" | "briefing" | "playing" | "paused" | "result";
type ToastItem = { id: number; text: string; tone: string };

const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

const Game: React.FC = () => {
    const {
        gameIsOn,
        setGameIsOn,
        setPaused,
        setNumberOfFloors,
        setNnmberOfCars,
        setAutomationIsOn
    } = useContext(BuildingContext);
    const api = useContext(GameApiContext);
    const { spawnPassengers } = useContext(ShaftActionsContext);

    const [screen, setScreen] = useState<Screen>("off");
    const [levelIndex, setLevelIndex] = useState(0);
    const [showFaces, setShowFaces] = useState(false);
    const [shopOpen, setShopOpen] = useState(false);
    const phone = usePhone();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const [, redraw] = useReducer((n: number) => n + 1, 0);

    const game = useRef<GameState>(newGame(LEVELS[0]));
    const progress = useRef<Progress>(loadProgress());
    const toastId = useRef(0);
    const lastSurge = useRef<string | null>(null);
    const couldBuy = useRef(false);
    const level: Level = LEVELS[levelIndex];

    const toast = useCallback((text: string, tone: string) => {
        const id = ++toastId.current;
        setToasts(list => [...list.slice(-3), { id, text, tone }]);
        window.setTimeout(
            () => setToasts(list => list.filter(t => t.id !== id)),
            4000
        );
    }, []);

    // entering / leaving the game mode
    useEffect(() => {
        if (gameIsOn) {
            setAutomationIsOn(false);
            setScreen("menu");
        } else {
            setScreen("off");
        }
    }, [gameIsOn, setAutomationIsOn]);

    // everything except playing freezes the building
    useEffect(() => {
        setPaused(screen !== "playing" && screen !== "off");
    }, [screen, setPaused]);

    // leaving the game: a clean sandbox building
    const wasOn = useRef(false);
    useEffect(() => {
        if (gameIsOn) {
            wasOn.current = true;
        } else if (wasOn.current) {
            wasOn.current = false;
            setNumberOfFloors(11);
            setNnmberOfCars(2);
            api.resetSim({
                floors: 11,
                cars: 2,
                patienceScale: 1,
                perks: DEFAULT_PERKS,
                collect: false
            });
        }
    }, [gameIsOn, api, setNumberOfFloors, setNnmberOfCars]);

    const openBriefing = (index: number) => {
        const lv = LEVELS[index];
        setLevelIndex(index);
        game.current = newGame(lv);
        lastSurge.current = null;
        couldBuy.current = false;
        setToasts([]);
        setNumberOfFloors(lv.floors);
        setNnmberOfCars(lv.cars);
        api.resetSim({
            floors: lv.floors,
            cars: lv.cars,
            patienceScale: lv.patienceScale,
            perks: perksFor({}),
            collect: true
        });
        setScreen("briefing");
    };

    const finish = () => {
        const g = game.current;
        const p = progress.current;
        const score = g.score;
        if (score > (p.best[level.id] || 0)) {
            p.best[level.id] = score;
        }
        if (g.status === "won") {
            p.stars[level.id] = Math.max(p.stars[level.id] || 0, g.stars);
            p.unlocked = Math.max(p.unlocked, levelIndex + 1);
        }
        saveProgress(p);
        setScreen("result");
    };

    // the heartbeat of the game: score, arrivals, faces, the end
    useEffect(() => {
        if (screen !== "playing") {
            return;
        }
        const id = window.setInterval(() => {
            const g = game.current;
            const sim = api.getSim();
            const t = sim.time / 1000;

            api.drainEvents().forEach(e => {
                const fb = applyEvent(g, e);
                if (fb) {
                    toast(fb.text, fb.tone);
                }
            });

            // tell the player when something becomes affordable
            const canBuy = UPGRADES.filter(up => {
                const price = priceOf(g, up, sim.cars.length, carLimit());
                return price !== null && g.coins >= price;
            }).length;
            if (canBuy > 0 && !couldBuy.current) {
                toast("You can afford an upgrade! Open the Shop.", "surge");
            }
            couldBuy.current = canBuy > 0;

            // new faces in the collection
            sim.passengers.forEach(p => {
                const m = moodOf(sim, p);
                if (FACE_HINTS[m] && !progress.current.faces[m]) {
                    progress.current.faces[m] = true;
                    g.coins += 5;
                    saveProgress(progress.current);
                    toast(`New face: ${FACES[m] || ""} ${FACE_HINTS[m].name}  +5 coins`, "face");
                }
            });

            // people arriving: the same random rhythm as in automation
            const perTick = (crowdAt(level, t) / 60000) * TICK_MS;
            if (t < 0.6 || Math.random() < perTick) {
                const a = newArrival(level, Math.random);
                spawnPassengers({
                    floorNumber: a.from,
                    destination: a.to,
                    howMany: a.count
                });
            }
            if (
                level.vipEveryS &&
                t > 12 &&
                Math.random() < TICK_MS / (level.vipEveryS * 1000)
            ) {
                const a = newArrival(level, Math.random);
                if (api.spawnVip(a.from, a.to)) {
                    toast("A VIP has arrived! Look for the crown.", "vip");
                }
            }

            const surge = surgeAt(level, t);
            if (surge && lastSurge.current !== surge.label) {
                lastSurge.current = surge.label;
                toast(surge.label, "surge");
            }

            checkEnd(g, level, t);
            if (g.status !== "playing") {
                finish();
            }
            redraw();
        }, TICK_MS);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screen, levelIndex]);

    // keys: 1-6 hold the doors of that car, Esc pauses
    useEffect(() => {
        if (screen !== "playing" && screen !== "paused") {
            return;
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" || e.key === "p") {
                setScreen(s => (s === "playing" ? "paused" : "playing"));
            } else if (screen === "playing" && /^[1-6]$/.test(e.key)) {
                api.hold(Number(e.key) - 1);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [screen, api]);

    const buy = (upId: string) => {
        const g = game.current;
        const up = UPGRADES.find(u => u.id === upId)!;
        const sim = api.getSim();
        const price = priceOf(g, up, sim.cars.length, carLimit());
        if (price === null || g.coins < price) {
            return;
        }
        g.coins -= price;
        g.bought[up.id] = (g.bought[up.id] || 0) + 1;
        if (up.id === "car") {
            setNnmberOfCars(sim.cars.length + 1);
        } else {
            api.setPerks(perksFor(g.bought));
        }
        toast(`Bought: ${up.name}`, "good");
        redraw();
    };

    if (screen === "off") {
        return null;
    }

    const g = game.current;
    const sim = api.getSim();
    const t = sim.time / 1000;
    const surge = surgeAt(level, t);
    const seen = ALL_MOODS.filter(m => progress.current.faces[m] && FACE_HINTS[m]);
    const allFaces = ALL_MOODS.filter(m => FACE_HINTS[m]);
    const satColor =
        g.satisfaction > 60 ? "#5cc47a" : g.satisfaction > 30 ? "#e6b035" : "#d9534f";
    const avgWait = g.delivered ? g.waitTotalMs / g.delivered / 1000 : 0;

    const miniBar = (
            <MiniBar>
                <MiniRow>
                    <b>{level.name}</b>
                    <span>
                        {level.durationS
                            ? `${fmt(Math.max(0, level.durationS - t))}`
                            : fmt(t)}
                    </span>
                    <span>
                        {g.delivered}
                        {level.goal ? `/${level.goal}` : ""} delivered
                    </span>
                    <span>💰 {g.coins}</span>
                    <Btn small onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}>
                        {screen === "paused" ? "▶" : "❚❚"}
                    </Btn>
                </MiniRow>
                <Meter style={{ margin: "5px 0 0" }}>
                    <MeterFill pct={g.satisfaction} color={satColor} />
                </Meter>
                {level.goal ? (
                    <Meter style={{ margin: "3px 0 0", height: 5 }}>
                        <MeterFill pct={(g.delivered / level.goal) * 100} color="#6aa7ff" />
                    </Meter>
                ) : null}
            </MiniBar>
    );
    const chips = (
                <div>
                    {sim.cars.map((c, i) => (
                        <CarChip
                            key={i}
                            holding={c.hold > 0}
                            fill={
                                c.hold > 0
                                    ? c.hold / sim.perks.holdMs
                                    : 1 - c.holdCd / sim.perks.holdCooldownMs
                            }
                            onClick={() => api.hold(i)}
                        >
                            <span>
                                {i + 1} {c.hold > 0 ? "holding" : c.holdCd > 0 ? "wait…" : "hold"}
                            </span>
                        </CarChip>
                    ))}
                </div>
    );
    const shopList = (
                <Shop>
                    <Title>Shop</Title>
                    {UPGRADES.map(up => {
                        const price = priceOf(g, up, sim.cars.length, carLimit());
                        const have = g.bought[up.id] || 0;
                        return (
                            <ShopItem
                                key={up.id}
                                affordable={price !== null && g.coins >= price}
                                onClick={() => buy(up.id)}
                            >
                                <Row style={{ margin: 0 }}>
                                    <b>{up.name}</b>
                                    <span>{price === null ? "MAX" : `💰 ${price}`}</span>
                                </Row>
                                <Small>
                                    {up.desc}
                                    {have ? ` (you have level ${have})` : ""}
                                </Small>
                            </ShopItem>
                        );
                    })}
                </Shop>
    );
    const affordableCount = UPGRADES.filter(up => {
        const price = priceOf(g, up, sim.cars.length, carLimit());
        return price !== null && g.coins >= price;
    }).length;

    const hud = phone ? (
        <>
            {miniBar}
            <Bar>
                {chips}
                <span style={{ flex: 1 }} />
                <ShopBtn small ready={affordableCount > 0} onClick={() => setShopOpen(true)}>
                    🛒 Shop{affordableCount ? ` (${affordableCount})` : ""}
                </ShopBtn>
                <Btn small onClick={() => setShowFaces(true)}>
                    😀 {seen.length}/{allFaces.length}
                </Btn>
            </Bar>
            {shopOpen ? (
                <Sheet>
                    <Row>
                        <b>💰 {g.coins}</b>
                        <Btn small onClick={() => setShopOpen(false)}>
                            Close
                        </Btn>
                    </Row>
                    {shopList}
                </Sheet>
            ) : null}
        </>
    ) : (
        <>
            <Hud>
                <Title>
                    <span>{level.name}</span>
                    <Small>
                        {level.durationS
                            ? `${fmt(Math.max(0, level.durationS - t))} left`
                            : `${fmt(t)} survived`}
                    </Small>
                </Title>
                <Small>Satisfaction</Small>
                <Meter>
                    <MeterFill pct={g.satisfaction} color={satColor} />
                </Meter>
                {level.goal ? (
                    <>
                        <Small>
                            Delivered {g.delivered} / {level.goal}
                        </Small>
                        <Meter>
                            <MeterFill
                                pct={(g.delivered / level.goal) * 100}
                                color="#6aa7ff"
                            />
                        </Meter>
                    </>
                ) : (
                    <Small>Delivered {g.delivered}</Small>
                )}
                <Row>
                    <span>💰 {g.coins}</span>
                    <span>Score {g.score}</span>
                </Row>
                <Small>
                    Stairs taken: {g.gaveUp}
                    {g.delivered ? ` · avg wait ${avgWait.toFixed(0)} s` : ""}
                </Small>
                <Row>
                    <Btn small onClick={() => setShowFaces(true)}>
                        😀 Faces {seen.length}/{allFaces.length}
                    </Btn>
                    <Btn small onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}>
                        {screen === "paused" ? "Resume" : "Pause"}
                    </Btn>
                </Row>
                {t < 14 ? <Small style={{ marginTop: 6 }}>💡 {level.tip}</Small> : null}
            </Hud>
            <SidePanel>
                <Title>Doors</Title>
                <Small style={{ marginBottom: 6 }}>
                    Click a shaft (or press 1–{Math.min(6, sim.cars.length)}) to hold the doors open.
                </Small>
                {chips}                {shopList}            </SidePanel>
        </>
    );

    return (
        <>
            {screen === "playing" || screen === "paused" || (screen === "result" && !phone) ? hud : null}
            <Toasts>
                {surge && screen === "playing" ? <Banner>{surge.label.toUpperCase()}</Banner> : null}
                {toasts.map(x => (
                    <Toast key={x.id} tone={x.tone}>
                        {x.text}
                    </Toast>
                ))}
            </Toasts>

            {screen === "menu" ? (
                <Overlay>
                    <Card>
                        <h1>🏢 Lift Manager</h1>
                        <Small>
                            Keep the guests happy. Hold the doors, cheer people up, buy upgrades
                            and watch their faces: there is a lot to discover.
                        </Small>
                        <LevelGrid>
                            {LEVELS.map((lv, i) => {
                                const locked = i > progress.current.unlocked;
                                const stars = progress.current.stars[lv.id] || 0;
                                return (
                                    <LevelCard
                                        key={lv.id}
                                        locked={locked}
                                        onClick={() => (locked ? undefined : openBriefing(i))}
                                    >
                                        <b>
                                            {i + 1}. {lv.name}
                                        </b>
                                        <Small>
                                            {locked
                                                ? "🔒 Finish the previous level"
                                                : `${lv.floors} floors · ${lv.durationS ? `${lv.durationS} s` : "endless"}`}
                                        </Small>
                                        <Small>
                                            {lv.durationS
                                                ? starText(stars)
                                                : `Best: ${progress.current.best[lv.id] || 0}`}
                                        </Small>
                                    </LevelCard>
                                );
                            })}
                        </LevelGrid>
                        <Row>
                            <Btn small onClick={() => setShowFaces(true)}>
                                😀 Faces {seen.length}/{allFaces.length}
                            </Btn>
                            <Btn onClick={() => setGameIsOn(false)}>Back to the sandbox</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {screen === "briefing" ? (
                <Overlay>
                    <Card>
                        <h2>
                            Level {levelIndex + 1}: {level.name}
                        </h2>
                        <p>{level.blurb}</p>
                        <Small>
                            {level.durationS
                                ? `Deliver ${level.goal} people in ${level.durationS} seconds.`
                                : "Survive as long as you can."}{" "}
                            If satisfaction hits zero, it is game over.
                        </Small>
                        <Small style={{ margin: "8px 0" }}>💡 {level.tip}</Small>
                        <Small>
                            Click a waiting person: a kind word makes them wait longer, but do not
                            overdo it. Press and drag to lift them. Click a shaft to hold its doors.
                            Crowned guests are VIPs.
                        </Small>
                        <Row style={{ marginTop: 14 }}>
                            <Btn onClick={() => setScreen("menu")}>Back</Btn>
                            <Btn primary onClick={() => setScreen("playing")}>
                                Start
                            </Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {screen === "paused" ? (
                <Overlay style={{ background: "rgba(10,10,14,0.45)" }}>
                    <Card>
                        <h2>Paused</h2>
                        <Row>
                            <Btn primary onClick={() => setScreen("playing")}>
                                Resume
                            </Btn>
                            <Btn onClick={() => openBriefing(levelIndex)}>Restart</Btn>
                            <Btn onClick={() => setScreen("menu")}>Menu</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {screen === "result" ? (
                <Overlay style={{ background: "rgba(10,10,14,0.55)" }}>
                    <Card style={{ textAlign: "center" }}>
                        <h1>{g.status === "won" ? "Level complete!" : "Game over"}</h1>
                        <Small>{g.why}</Small>
                        {g.status === "won" ? <Stars>{starText(g.stars)}</Stars> : null}
                        <p>
                            Score <b>{g.score}</b> · delivered {g.delivered} · stairs taken {g.gaveUp}
                            <br />
                            VIPs delivered {g.vipDelivered}, lost {g.vipLost}
                            {level.durationS === 0
                                ? ` · best ${progress.current.best[level.id] || 0}`
                                : ""}
                        </p>
                        <Row style={{ justifyContent: "center" }}>
                            <Btn onClick={() => openBriefing(levelIndex)}>Try again</Btn>
                            {g.status === "won" && levelIndex + 1 < LEVELS.length ? (
                                <Btn primary onClick={() => openBriefing(levelIndex + 1)}>
                                    Next level
                                </Btn>
                            ) : null}
                            <Btn onClick={() => setScreen("menu")}>Menu</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {showFaces ? (
                <Overlay onClick={() => setShowFaces(false)}>
                    <Card onClick={e => e.stopPropagation()}>
                        <h2>
                            Faces you have seen: {seen.length}/{allFaces.length}
                        </h2>
                        <Small>
                            Every new face gives you 5 coins. Grey ones show how to find them.
                        </Small>
                        <Faces>
                            {allFaces.map(m => {
                                const known = !!progress.current.faces[m];
                                return (
                                    <FaceCard key={m} seen={known}>
                                        <div className="face">{known ? FACES[m] : "?"}</div>
                                        <b>{known ? FACE_HINTS[m].name : "???"}</b>
                                        <div>{FACE_HINTS[m].hint}</div>
                                    </FaceCard>
                                );
                            })}
                        </Faces>
                        <Row style={{ justifyContent: "center", marginTop: 12 }}>
                            <Btn onClick={() => setShowFaces(false)}>Close</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}
        </>
    );
};

export default Game;
