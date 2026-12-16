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
import { CATALOG } from "../../game/catalog";
import { CatalogOverlay } from "./CatalogOverlay";
import { BriefingScreen, MenuScreen, PausedScreen, PickScreen, ResultScreen } from "./Screens";
import { Chips, ShopPanel, TestLab } from "./Panels";
import { IS_DEV, carLimit, fmt } from "./shared";
import { RunRef, useHeartbeat } from "./useHeartbeat";
import { isUnlocked, makeRunPlan, newSeed, parseSeed } from "../../game/runplan";
import { newAutoMemory } from "../../game/runevents";
import { rec, startRun, endRun, abandonRun, setClock } from "../../game/telemetry";
import { patienceLeft, ALL_MOODS } from "../../simulation/engine";
import { LEVELS, Level } from "../../game/levels";
import { RUN_S, levelAt, setLongRules } from "../../game/director";
import {
    GameState,
    newGame,
    DIFFICULTIES,
    Difficulty,
    perksFor,
    priceOf,
    UPGRADES,
    netPerSecond
} from "../../game/game";
import { FACE_HINTS } from "../../game/faces";
import { loadProgress, saveProgress, Progress } from "../../game/storage";
import { usePhone, forTouch } from "../../screen";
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
    Toasts,
    Toast,
    AlarmBanner,
    PowerDim
} from "./GameStyled";

type Screen = "off" | "menu" | "briefing" | "playing" | "paused" | "pick" | "result";
type ToastItem = { id: number; text: string; tone: string };

const Game: React.FC = () => {
    const {
        setPaused,
        setNumberOfFloors,
        setNnmberOfCars,
        setBought
    } = useContext(BuildingContext);
    const api = useContext(GameApiContext);
    const { spawnPassengers } = useContext(ShaftActionsContext);

    const [screen, setScreen] = useState<Screen>("off");
    // the era of the day we are in (the building grows at the start of each)
    const eraRef = useRef(0);
    const [showFaces, setShowFaces] = useState(false);
    const [showLab, setShowLab] = useState(false);
    // opening the catalog stops the game; closing it goes on where it was
    const resumeAfterCatalog = useRef(false);
    const openCatalog = () => {
        rec("catalog", "open");
        resumeAfterCatalog.current = screen === "playing";
        if (screen === "playing") {
            setScreen("paused");
        }
        setShowFaces(true);
    };
    const closeCatalog = () => {
        rec("catalog", "close");
        setShowFaces(false);
        if (resumeAfterCatalog.current) {
            resumeAfterCatalog.current = false;
            setScreen("playing");
        }
    };
    const [shopOpen, setShopOpen] = useState(false);
    const [difficulty, setDifficultyState] = useState<Difficulty>(() => {
        const d = loadProgress().difficulty;
        return d === "easy" || d === "hard" ? d : "normal";
    });
    const phone = usePhone();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const [, redraw] = useReducer((n: number) => n + 1, 0);

    const game = useRef<GameState>(newGame(LEVELS[0]));
    const progress = useRef<Progress>(loadProgress());
    const toastId = useRef(0);
    const couldBuy = useRef(false);
    // the events of a day
    const prevPhase = useRef<string[]>([]);
    const shown = useRef<{ [k: string]: boolean }>({});
    const lastAlarmAt = useRef(-9999);
    // the plan of this run: decided by the seed
    const run = useRef<RunRef>({ plan: makeRunPlan(1), eventIdx: 0, mem: newAutoMemory(), lastT: 0, done: false });
    const [seedText, setSeedText] = useState("");
    const [pickOffer, setPickOffer] = useState<string[]>([]);
    const wasAlarm = useRef(false);
    const level: Level = levelAt(api.getSim().time / 1000);
    const durS = RUN_S;

    const toast = useCallback((text: string, tone: string) => {
        const id = ++toastId.current;
        setToasts(list => [...list.slice(-3), { id, text, tone }]);
        window.setTimeout(
            () => setToasts(list => list.filter(t => t.id !== id)),
            4000
        );
    }, []);

    // the game starts at the menu
    useEffect(() => {
        setScreen("menu");
    }, []);

    // everything except playing freezes the building
    useEffect(() => {
        setPaused(screen !== "playing" && screen !== "off");
    }, [screen, setPaused]);

    const openBriefing = () => {
        setLongRules(true);
        eraRef.current = 0;
        const seed = parseSeed(seedText) || newSeed();
        run.current = { plan: makeRunPlan(seed), eventIdx: 0, mem: newAutoMemory(), lastT: 0, done: false };
        const lv = levelAt(0);
        game.current = newGame(LEVELS[0], difficulty);
        setBought({});
        couldBuy.current = false;
        prevPhase.current = [];
        shown.current = {};
        lastAlarmAt.current = -9999;
        wasAlarm.current = false;
        setToasts([]);
        setNumberOfFloors(lv.floors);
        setNnmberOfCars(lv.cars);
        api.resetSim({
            floors: lv.floors,
            cars: lv.cars,
            patienceScale: LEVELS[0].patienceScale * DIFFICULTIES[difficulty].patience,
            perks: perksFor({}),
            collect: true
        });
        setClock(() => api.getSim().time);
        startRun({
            level: "long",
            diff: difficulty,
            floors: lv.floors,
            cars: lv.cars,
            patienceScale: lv.patienceScale
        });
        rec("seed", seed);
        setScreen("briefing");
    };

    const finish = () => {
        const gg = game.current;
        endRun({
            status: gg.status,
            why: gg.why,
            stars: gg.stars,
            sat: Math.round(gg.satisfaction * 10) / 10,
            delivered: gg.delivered,
            gaveUp: gg.gaveUp,
            score: gg.score,
            coins: Math.round(gg.coins),
            bought: gg.bought,
            vipDelivered: gg.vipDelivered,
            vipLost: gg.vipLost,
            avgWaitS: gg.delivered ? Math.round(gg.waitTotalMs / gg.delivered / 100) / 10 : 0
        });
        const g = game.current;
        const p = progress.current;
        if (g.score > (p.best.long || 0)) {
            p.best.long = g.score;
        }
        if (g.stars > 0) {
            p.stars.long = Math.max(p.stars.long || 0, g.stars);
        }
        saveProgress(p);
        setScreen("result");
    };

    // play log: where the player pauses, and when the tab is closed mid-level
    useEffect(() => {
        rec("screen", screen);
    }, [screen]);
    useEffect(() => {
        window.addEventListener("pagehide", abandonRun);
        return () => window.removeEventListener("pagehide", abandonRun);
    }, []);

    // people and events are written into the catalog when you meet them
    const markSeen = useCallback((id: string) => {
        const p = progress.current;
        p.seen = p.seen || {};
        if (!p.seen[id]) {
            p.seen[id] = true;
            saveProgress(p);
        }
    }, []);

    // the heartbeat of the game: score, arrivals, faces, the end
    useHeartbeat({
        active: screen === "playing",
        api,
        spawnPassengers,
        refs: { game, progress, couldBuy, prevPhase, lastAlarmAt, wasAlarm, era: eraRef, run },
        onPick: offer => {
            setPickOffer(offer);
            setScreen("pick");
        },
        setNumberOfFloors,
        toast,
        markSeen,
        finish,
        redraw
    });

    // development: how the game feels right now, written into the play log together with
    // a few numbers about the building, so that it can be compared with the bots
    const feel = (kind: "boring" | "toomuch" | "fun") => {
        const sim = api.getSim();
        const gg = game.current;
        rec("feel", {
            k: kind,
            sat: Math.round(gg.satisfaction),
            coins: Math.round(gg.coins),
            wait: sim.passengers.filter(p => p.state === "waiting" && p.arriveMs <= 0).length,
            low: sim.passengers.filter(p => p.state === "waiting" && patienceLeft(p, sim) < 0.3).length,
            broken: sim.cars.filter(c => c.oos).length,
            cars: sim.cars.length,
            floors: sim.floors,
            t: Math.round(sim.time / 1000),
            hour: Math.round(sim.clockH * 10) / 10
        });
        toast(kind === "boring" ? "Noted: boring" : kind === "toomuch" ? "Noted: too much" : "Noted: fun", "good");
    };

    // keys: Esc pauses (in development also: B boring, T too much, F fun)
    useEffect(() => {
        if (screen !== "playing" && screen !== "paused") {
            return;
        }
        const onKey = (e: KeyboardEvent) => {
            if (showFaces) {
                if (e.key === "Escape") {
                    closeCatalog();
                }
            } else if (e.key === "Escape" || e.key === "p") {
                setScreen(s => (s === "playing" ? "paused" : "playing"));
            } else if (IS_DEV && screen === "playing" && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if (e.key === "b") {
                    feel("boring");
                } else if (e.key === "t") {
                    feel("toomuch");
                } else if (e.key === "f") {
                    feel("fun");
                }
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
        if (price === null || g.coins < price || !isUnlocked(run.current.plan, up.id, sim.time / 1000)) {
            return;
        }
        g.coins -= price;
        g.bought[up.id] = (g.bought[up.id] || 0) + 1;
        setBought({ ...g.bought });
        if (up.id === "car") {
            setNnmberOfCars(sim.cars.length + 1);
        } else {
            api.setPerks(perksFor(g.bought, g.picks));
        }
        rec("buy", { id: up.id, lvl: g.bought[up.id], coins: Math.round(g.coins) });
        toast(`Bought: ${up.name}`, "good");
        redraw();
    };

    // the test lab: set any upgrade to any level, for free
    const labLevel = (upId: string, delta: number) => {
        const g = game.current;
        const up = UPGRADES.find(u => u.id === upId)!;
        const sim = api.getSim();
        const have = g.bought[up.id] || 0;
        const next = Math.max(0, Math.min(up.prices.length, have + delta));
        if (next === have) {
            return;
        }
        if (up.id === "car") {
            const cars = sim.cars.length + delta;
            if (cars < 1 || cars > carLimit()) {
                return;
            }
            setNnmberOfCars(cars);
        } else if (up.id === "express2" && delta > 0 && sim.cars.length < 3) {
            toast("The second express car needs 3 or more cars.", "surge");
            return;
        } else if (up.id === "express" && delta > 0 && sim.cars.length < 2) {
            toast("The express car needs 2 or more cars.", "surge");
            return;
        }
        g.bought[up.id] = next;
        setBought({ ...g.bought });
        if (up.id !== "car") {
            api.setPerks(perksFor(g.bought, g.picks));
        }
        rec("lab", "set " + up.id + " " + next);
        redraw();
    };

    if (screen === "off") {
        return null;
    }

    const g = game.current;
    const sim = api.getSim();
    const t = sim.time / 1000;
    const entriesSeen = CATALOG.filter(
        e => e.cat !== "faces" && (IS_DEV || e.always || (progress.current.seen || {})[e.id])
    ).length;
    const entriesAll = CATALOG.length;
    const seen = ALL_MOODS.filter(m => progress.current.faces[m] && FACE_HINTS[m]);
    const allFaces = ALL_MOODS.filter(m => FACE_HINTS[m]);
    const satColor =
        g.satisfaction > 60 ? "#5cc47a" : g.satisfaction > 30 ? "#e6b035" : "#d9534f";
    const avgWait = g.delivered ? g.waitTotalMs / g.delivered / 1000 : 0;

    // the running income (rent minus the electricity of the cars), per minute
    const rentTag = (gg: typeof g, cars: number) => {
        const perMin = Math.round(netPerSecond(gg, cars) * 60);
        return (
            <small
                title="Rent from happy tenants minus the electricity of the cars (4 coins a minute per car), per minute. Deliveries come on top."
                style={{ marginLeft: 5, opacity: 0.85, color: perMin < 0 ? "#ff8a80" : "#9ad8a6" }}
            >
                {perMin >= 0 ? "+" : ""}
                {perMin}/min
            </small>
        );
    };
    const miniBar = (
            <MiniBar>
                <MiniRow>
                    <b>{level.name}</b>
                    <span>{t < durS ? fmt(durS - t) : `☀ ${fmt(t)}`}</span>
                    <span>{g.delivered} delivered</span>
                    <span>💰 {Math.floor(g.coins)}{rentTag(g, sim.cars.length)}</span>
                    <Btn small onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}>
                        {screen === "paused" ? "▶" : "❚❚"}
                    </Btn>
                </MiniRow>
                <Meter style={{ margin: "5px 0 0" }}>
                    <MeterFill pct={g.satisfaction} color={satColor} />
                </Meter>
            </MiniBar>
    );
    const chips = <Chips sim={sim} phone={phone} toast={toast} />;
    const shopList = <ShopPanel g={g} cars={sim.cars.length} plan={run.current.plan} t={t} onBuy={buy} />;
    const affordableCount = UPGRADES.filter(up => {
        if (!isUnlocked(run.current.plan, up.id, t)) {
            return false;
        }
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
                <Btn small onClick={() => openCatalog()}>
                    📖 {seen.length + entriesSeen}/{allFaces.length + entriesAll}
                </Btn>
            </Bar>
            {shopOpen ? (
                <Sheet>
                    <Row>
                        <b>💰 {Math.floor(g.coins)}</b>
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
                    <Small>{t < durS ? `${fmt(durS - t)} left` : `☀ day done · ${fmt(t)}`}</Small>
                </Title>
                <Small>Satisfaction</Small>
                <Meter>
                    <MeterFill pct={g.satisfaction} color={satColor} />
                </Meter>
                <Small>Delivered {g.delivered}</Small>
                <Row>
                    <span>💰 {Math.floor(g.coins)}{rentTag(g, sim.cars.length)}</span>
                    <span>Score {g.score}</span>
                </Row>
                <Small>
                    Stairs taken: {g.gaveUp}
                    {g.delivered ? ` · avg wait ${avgWait.toFixed(0)} s` : ""}
                </Small>
                <Row>
                    <Btn small onClick={() => openCatalog()}>
                        📖 Catalog {seen.length + entriesSeen}/{allFaces.length + entriesAll}
                    </Btn>
                    {IS_DEV ? (
                        <Btn small onClick={() => setShowLab(v => !v)}>
                            🧪 Lab
                        </Btn>
                    ) : null}
                    <Btn small onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}>
                        {screen === "paused" ? "Resume" : "Pause"}
                    </Btn>
                </Row>
                {IS_DEV ? (
                    <Row>
                        <Btn small title="Dev: nothing to do right now (key B)" onClick={() => feel("boring")}>
                            😴 Boring
                        </Btn>
                        <Btn small title="Dev: too many things at once (key T)" onClick={() => feel("toomuch")}>
                            🤯 Too much
                        </Btn>
                        <Btn small title="Dev: this is fun (key F)" onClick={() => feel("fun")}>
                            👍 Fun
                        </Btn>
                    </Row>
                ) : null}
                {IS_DEV && showLab ? <TestLab api={api} toast={toast} bought={g.bought} onLevel={labLevel} /> : null}
                {t < 14 ? <Small style={{ marginTop: 6 }}>💡 {forTouch(level.tip)}</Small> : null}
            </Hud>
            <SidePanel>
                <Title>Controls</Title>
                <Small style={{ marginBottom: 6 }}>
                    Click a broken car to call the engineer.
                    Right-click a floor to send a car there as soon as possible.
                </Small>
                {chips}                {shopList}            </SidePanel>
        </>
    );

    return (
        <>
            {screen === "playing" || screen === "paused" || (screen === "result" && !phone) ? hud : null}
            {screen === "playing" && api.getSim().alarmMs > 0 ? (
                <AlarmBanner>
                    🔥 FIRE ALARM: the cars are returning to the ground floor. Everybody out by the stairs!
                </AlarmBanner>
            ) : null}
            {screen === "playing" && api.getSim().powerMs > 0 ? (
                <PowerDim>
                    <div>⚡ POWER CUT: the cars stand still. Hold on!</div>
                </PowerDim>
            ) : null}
            <Toasts>
                {toasts.map(x => (
                    <Toast key={x.id} tone={x.tone}>
                        {x.text}
                    </Toast>
                ))}
            </Toasts>

            {screen === "menu" ? (
                <MenuScreen
                    difficulty={difficulty}
                    progress={progress.current}
                    onDifficulty={d => {
                        setDifficultyState(d);
                        progress.current.difficulty = d;
                        saveProgress(progress.current);
                    }}
                    seedText={seedText}
                    onSeed={setSeedText}
                    onStart={() => openBriefing()}
                    onCatalog={openCatalog}
                />
            ) : null}

            {screen === "briefing" ? (
                <BriefingScreen level={level} difficulty={difficulty} seed={run.current.plan.seed} onBack={() => setScreen("menu")} onStart={() => setScreen("playing")} />
            ) : null}

            {screen === "paused" && !showFaces ? (
                <PausedScreen onResume={() => setScreen("playing")} onRestart={() => openBriefing()} onMenu={() => setScreen("menu")} />
            ) : null}

            {screen === "result" ? (
                <ResultScreen g={g} progress={progress.current} t={t} seed={run.current.plan.seed} onAgain={() => openBriefing()} onMenu={() => setScreen("menu")} />
            ) : null}

            {screen === "pick" ? (
                <PickScreen
                    offer={pickOffer}
                    floors={level.floors}
                    onPick={id => {
                        game.current.picks.push(id);
                        api.setPerks(perksFor(game.current.bought, game.current.picks));
                        rec("pick", id);
                        setScreen("playing");
                    }}
                />
            ) : null}

            {showFaces ? <CatalogOverlay progress={progress.current} onClose={closeCatalog} /> : null}
        </>
    );
};

export default Game;
