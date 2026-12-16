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
import { CATALOG, CATEGORIES, CatId } from "../../game/catalog";
import DemoStage from "./DemoStage";
import { DEMOS } from "../../game/demos";
import { rec, sample, startRun, endRun, abandonRun, setClock } from "../../game/telemetry";
import { moodOf, patienceLeft, expressCarId, ALL_MOODS, DEFAULT_PERKS, Kind, PRIORITY_MS, PRIORITY_CD_MS } from "../../simulation/engine";
import { LEVELS, Level } from "../../game/levels";
import { OPENING_S, RUN_S, eraAt, eraIndexAt, levelAt, crowdLong, setLongRules } from "../../game/director";
import {
    GameState,
    newGame,
    DIFFICULTIES,
    Difficulty,
    applyEvent,
    checkEnd,
    perksFor,
    priceOf,
    UPGRADES,
    crowdAt,
    netPerSecond,
    hourAt,
    flowAt,
    rushAt,
    newArrival,
    minDelivered
} from "../../game/game";
import { FACE_HINTS } from "../../game/faces";
import { loadProgress, saveProgress, Progress } from "../../game/storage";
import { FACES } from "../stickman/StickMan";
import { maxCarsForScreen, usePhone, forTouch } from "../../screen";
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
    AlarmBanner,
    Stars
} from "./GameStyled";

const TICK_MS = 250;
// the test lab is a development tool: it does not exist in a production build
const IS_DEV = process.env.NODE_ENV === "development";
const SPECIAL_TOAST: { [k: string]: string } = {
    wheelchair: "A wheelchair user is waiting. No stairs for them, so be quick!",
    stroller: "A parent with a pram: it takes two places.",
    cart: "A courier with a trolley takes three places!"
};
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
        setAutomationIsOn,
        setBought
    } = useContext(BuildingContext);
    const api = useContext(GameApiContext);
    const { spawnPassengers } = useContext(ShaftActionsContext);

    const [screen, setScreen] = useState<Screen>("off");
    const [levelIndex, setLevelIndex] = useState(0);
    // the long game (one day, the building grows) or one of the old levels
    const [long, setLong] = useState(false);
    const longRef = useRef(false);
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
    const [catTab, setCatTab] = useState<CatId>("people");
    const [demoId, setDemoId] = useState<string | null>(null);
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
    const alarmDone = useRef(false);
    const lastAlarmAt = useRef(-9999);
    const wasAlarm = useRef(false);
    const level: Level = long ? levelAt(api.getSim().time / 1000) : LEVELS[levelIndex];
    const durS = long ? RUN_S : level.durationS;

    const toast = useCallback((text: string, tone: string) => {
        const id = ++toastId.current;
        setToasts(list => [...list.slice(-3), { id, text, tone }]);
        window.setTimeout(
            () => setToasts(list => list.filter(t => t.id !== id)),
            4000
        );
    }, []);

    // the game is the only mode: it is on from the start
    useEffect(() => {
        setGameIsOn(true);
    }, [setGameIsOn]);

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

    const openBriefing = (index: number, isLong = false) => {
        setLongRules(isLong);
        longRef.current = isLong;
        eraRef.current = 0;
        setLong(isLong);
        const lv = isLong ? levelAt(0) : LEVELS[index];
        setLevelIndex(index);
        game.current = newGame(isLong ? LEVELS[LEVELS.length - 1] : lv, difficulty);
        setBought({});
        couldBuy.current = false;
        prevPhase.current = [];
        shown.current = {};
        alarmDone.current = false;
        lastAlarmAt.current = -9999;
        wasAlarm.current = false;
        setToasts([]);
        setNumberOfFloors(lv.floors);
        setNnmberOfCars(isLong ? 1 : lv.cars);
        api.resetSim({
            floors: lv.floors,
            cars: isLong ? 1 : lv.cars,
            patienceScale: (isLong ? LEVELS[LEVELS.length - 1] : lv).patienceScale * DIFFICULTIES[difficulty].patience,
            perks: perksFor({}),
            collect: true
        });
        setClock(() => api.getSim().time);
        startRun({
            level: isLong ? "long" : lv.id,
            diff: difficulty,
            floors: lv.floors,
            cars: isLong ? 1 : lv.cars,
            goal: lv.goal,
            durationS: lv.durationS,
            patienceScale: lv.patienceScale
        });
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
        const score = g.score;
        const bestId = longRef.current ? "long" : level.id;
        if (score > (p.best[bestId] || 0)) {
            p.best[bestId] = score;
        }
        if (g.status === "won" && !longRef.current) {
            p.stars[level.id] = Math.max(p.stars[level.id] || 0, g.stars);
            p.unlocked = Math.max(p.unlocked, levelIndex + 1);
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

    // the heartbeat of the game: score, arrivals, faces, the end
    useEffect(() => {
        if (screen !== "playing") {
            return;
        }
        const id = window.setInterval(() => {
            const g = game.current;
            const sim = api.getSim();
            const t = sim.time / 1000;
            const isLong = longRef.current;
            const lv = isLong ? levelAt(t) : level;
            const era = eraAt(t);
            const calm = isLong && t < OPENING_S;
            if (isLong && eraIndexAt(t) !== eraRef.current) {
                eraRef.current = eraIndexAt(t);
                setNumberOfFloors(lv.floors);
                toast(`The building grows: now ${lv.floors} floors, and more people live here.`, "surge");
                rec("era", [eraRef.current, lv.floors]);
                markSeen("growth");
            }

            api.drainEvents().forEach(e => {
                rec("ev", e.kind === "delivered" ? ["d", e.id, Math.round(e.waitedMs), Math.round(e.rideMs), e.vip ? 1 : 0] : e.kind === "gaveup" ? ["g", e.id, e.vip ? 1 : 0, e.angry ? 1 : 0, e.floors] : ["c", e.id]);
                if (e.kind === "gaveup" || e.kind === "complaint") {
                    markSeen(e.kind);
                }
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
            const perTick =
                (((isLong ? crowdLong(t) : crowdAt(level, t)) * DIFFICULTIES[g.diff].crowd) / 60000) * TICK_MS;
            if (t < 0.6 || Math.random() < perTick) {
                const a = newArrival(lv, Math.random, t);
                rec("arr", [a.from, a.to, a.count]);
                spawnPassengers({
                    floorNumber: a.from,
                    destination: a.to,
                    howMany: a.count
                });
            }
            const vipEvery = isLong ? (calm ? 0 : era.vip) : level.vipEveryS;
            if (
                vipEvery &&
                t > 12 &&
                Math.random() < TICK_MS / (vipEvery * 1000)
            ) {
                const a = newArrival(lv, Math.random);
                if (api.spawnVip(a.from, a.to)) {
                    rec("vip", [a.from, a.to]);
                    markSeen("vip");
                    toast("A VIP has arrived! Look for the crown.", "vip");
                }
            }

            // things we have seen with our own eyes
            if (sim.cars.some(c => c.buzz > 0)) {
                markSeen("overload");
            }
            if (sim.passengers.some(p => p.kind === "tech")) {
                markSeen("tech");
            }
            if (sim.passengers.some(p => p.kind === "stroller" && p.pushyMs > 0)) {
                markSeen("stroller");
            }

            // running costs: rent from the tenants, electricity for the cars
            g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length) * TICK_MS) / 1000);

            // latecomers are staged: whenever a car opens, somebody may sprint
            // up to it (only polite riders hold the door for them)
            sim.cars.forEach((c, i) => {
                const was = prevPhase.current[i];
                prevPhase.current[i] = c.phase;
                if (c.phase === "open" && was !== "open" && t > (isLong ? OPENING_S : 6) && Math.random() < 0.28) {
                    if (api.spawnLate()) {
                        rec("late");
                        markSeen("late");
                    }
                }
            });

            // the people who need more than a quick ride
            const specialEvery = isLong && flowAt(lv, t) === "day" ? 19000 : 38000; // between the rush hours there are more guests with their own needs
            if ((isLong ? !calm : levelIndex >= 1) && Math.random() < TICK_MS / specialEvery) {
                const kinds: Kind[] = isLong
                    ? era.specials
                    : levelIndex >= 2 ? ["wheelchair", "stroller", "cart"] : ["wheelchair", "stroller"];
                const k = kinds[Math.floor(Math.random() * kinds.length)];
                if (api.spawnSpecial(k)) {
                    rec("sp", k);
                    markSeen(k);
                    toast(SPECIAL_TOAST[k], "surge");
                }
            }
            if ((isLong ? !calm && era.kids : levelIndex >= 2) && Math.random() < TICK_MS / 70000) {
                if (api.spawnSpecial("kid")) {
                    rec("sp", "kid");
                    markSeen("kid");
                }
            }
            // a car goes for maintenance, a fire alarm: no warning
            if (
                (isLong ? !calm && era.breakdowns : levelIndex >= 2) &&
                !sim.cars.some(c => c.oos) &&
                Math.random() < TICK_MS / (75000 * (1 + 0.5 * (g.bought.maintenance || 0)))
            ) {
                const out = api.breakCar();
                rec("break", out);
                if (out !== null) {
                    markSeen("breakdown");
                }
            }
            if (
                (isLong ? era.alarms : levelIndex >= 4) &&
                !alarmDone.current &&
                sim.alarmMs <= 0 &&
                t > 60 &&
                t - lastAlarmAt.current > 240 &&
                Math.random() < TICK_MS / 220000
            ) {
                api.alarm();
                rec("alarm");
                lastAlarmAt.current = t;
                markSeen("alarm");
                alarmDone.current = !isLong && level.durationS > 0;
                toast("🔥 Fire alarm! The cars go down, everybody out!", "bad");
            }
            if (wasAlarm.current && sim.alarmMs <= 0) {
                g.coins += 20;
                toast("All clear. Well handled: +20 coins", "good");
            }
            wasAlarm.current = sim.alarmMs > 0;

            // the clock on the wall; the rush hours are written into the catalog
            const hour = hourAt(lv, t);
            sim.clockH = hour;
            if (rushAt(hour)) {
                markSeen("flow");
            }

            sample(sim, g);
            checkEnd(g, lv, t);
            if (isLong && g.status === "playing" && t >= RUN_S) {
                // the day is over: three stars for a happy house and a complete shop
                const shopDone = UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);
                g.status = "won";
                g.stars = 1 + (g.satisfaction >= 50 ? 1 : 0) + (shopDone ? 1 : 0);
                g.why = "The day is over and the tower is still standing.";
            }
            if (g.status !== "playing") {
                finish();
            }
            redraw();
        }, TICK_MS);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screen, levelIndex]);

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
            long: longRef.current ? 1 : 0,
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
        if (price === null || g.coins < price) {
            return;
        }
        g.coins -= price;
        g.bought[up.id] = (g.bought[up.id] || 0) + 1;
        setBought({ ...g.bought });
        if (up.id === "car") {
            setNnmberOfCars(sim.cars.length + 1);
        } else {
            api.setPerks(perksFor(g.bought));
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
        } else if (up.id === "express" && delta > 0 && sim.cars.length < 2) {
            toast("The express car needs 2 or more cars.", "surge");
            return;
        }
        g.bought[up.id] = next;
        setBought({ ...g.bought });
        if (up.id !== "car") {
            api.setPerks(perksFor(g.bought));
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
    // people and events are written into the catalog when you meet them
    const markSeen = (id: string) => {
        const p = progress.current;
        p.seen = p.seen || {};
        if (!p.seen[id]) {
            p.seen[id] = true;
            saveProgress(p);
        }
    };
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
                    <span>
                        {durS
                            ? `${fmt(Math.max(0, durS - t))}`
                            : fmt(t)}
                    </span>
                    <span>
                        {g.delivered}
                        {level.goal ? `/${level.goal}` : ""} delivered
                    </span>
                    <span>💰 {Math.floor(g.coins)}{rentTag(g, sim.cars.length)}</span>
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
                    {sim.cars.length ? (
                        <CarChip
                            holding={!!sim.priority}
                            fill={sim.priority ? 1 : 1 - sim.priorityCd / PRIORITY_CD_MS}
                            title="Right-click (on a phone: press and hold) a floor to send a car there as soon as possible"
                            onClick={() => toast(phone ? "Press and hold a floor to send a car there as soon as possible." : "Right-click a floor to send a car there as soon as possible.", "surge")}
                        >
                            <span>
                                ★ {sim.priority ? `car ${sim.priority.car + 1} on its way` : sim.priorityCd > 0 ? "wait…" : (phone ? "send: hold a floor" : "send: right-click a floor")}
                            </span>
                        </CarChip>
                    ) : null}
                    {expressCarId(sim) >= 0 ? (
                        <CarChip
                            holding={false}
                            fill={0}
                            title="Click the doors of the express car on a floor to switch that stop on or off. The bar over the doors is the demand there."
                            onClick={() => toast("Click the doors of the express car on a floor to switch that stop on or off. The bar over them is how many people would ride it.", "surge")}
                        >
                            <span>
                                <b style={{ color: "#ff6a5f" }}>EXPRESS</b>: click its doors
                            </span>
                        </CarChip>
                    ) : null}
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
                                    <span>
                                        {have ? <em style={{ opacity: 0.7, fontStyle: "normal", marginRight: 8 }}>Lv {have}</em> : null}
                                        {price === null ? (have >= up.prices.length ? "MAX" : "needs 2 cars") : `💰 ${price}`}
                                    </span>
                                </Row>
                                <Small>
                                    {up.desc}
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
                    <Small>
                        {durS
                            ? `${fmt(Math.max(0, durS - t))} left`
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
                {IS_DEV && showLab ? (
                    <div
                        style={{
                            marginTop: 8,
                            paddingTop: 6,
                            borderTop: "1px solid #444",
                            fontSize: 12
                        }}
                    >
                        <b>🧪 Test lab</b> (everything appears now, in the lobby)
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "6px 0" }}>
                            {[
                                ["guest", "🧍 Guest"],
                                ["vip", "👑 VIP"],
                                ["late", "💨 Latecomer"],
                                ["wheelchair", "♿ Wheelchair"],
                                ["stroller", "👶 Pram"],
                                ["cart", "📦 Trolley"],
                                ["kid", "😜 Kid"],
                                ["overload", "5️⃣ Overload"],
                                ["rush", "👥 Crowd"],
                                ["breakdown", "🔧 Breakdown"],
                                ["alarm", "🔥 Alarm"]
                            ].map(([id, label]) => (
                                <Btn
                                    key={id}
                                    small
                                    onClick={() => {
                                        const msg = api.lab(id);
                                        if (msg) {
                                            toast(msg, "surge");
                                        }
                                    }}
                                >
                                    {label}
                                </Btn>
                            ))}
                        </div>
                        <b>🧪 Upgrades</b> (free, any level)
                        <div style={{ margin: "6px 0" }}>
                            {UPGRADES.map(up => (
                                <div key={up.id} style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 3 }}>
                                    <span style={{ flex: 1 }}>{up.name}</span>
                                    <Btn small onClick={() => labLevel(up.id, -1)}>
                                        -
                                    </Btn>
                                    <span style={{ width: 34, textAlign: "center" }}>
                                        {g.bought[up.id] || 0}/{up.prices.length}
                                    </span>
                                    <Btn small onClick={() => labLevel(up.id, 1)}>
                                        +
                                    </Btn>
                                </div>
                            ))}
                        </div>
                        <Small>Lab guests count in the score. Close with the Lab button.</Small>
                    </div>
                ) : null}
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
            <Toasts>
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
                            Keep the guests happy. Cheer people up, buy upgrades
                            and watch their faces: there is a lot to discover.
                        </Small>
                        <Row style={{ margin: "10px 0 4px" }}>
                            {(Object.keys(DIFFICULTIES) as Difficulty[]).map(d => (
                                <Btn
                                    key={d}
                                    small
                                    primary={difficulty === d}
                                    onClick={() => {
                                        setDifficultyState(d);
                                        progress.current.difficulty = d;
                                        saveProgress(progress.current);
                                    }}
                                >
                                    {DIFFICULTIES[d].name}
                                </Btn>
                            ))}
                        </Row>
                        <Small style={{ marginBottom: 8 }}>{DIFFICULTIES[difficulty].blurb}</Small>
                        <LevelCard locked={false} onClick={() => openBriefing(LEVELS.length - 1, true)} style={{ marginBottom: 10, borderColor: "#ffb347" }}>
                            <b>🕰️ The Long Day</b>
                            <Small>One run of 30 minutes. The tower grows by itself, from 5 to 13 floors.</Small>
                            <Small>Best: {progress.current.best.long || 0}</Small>
                        </LevelCard>
                        <Small style={{ margin: "4px 0" }}>The first levels, one by one:</Small>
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
                            <Btn small onClick={() => openCatalog()}>
                                📖 Catalog {seen.length + entriesSeen}/{allFaces.length + entriesAll}
                            </Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {screen === "briefing" ? (
                <Overlay>
                    <Card>
                        <h2>
                            {long ? level.name : `Level ${levelIndex + 1}: ${level.name}`}
                        </h2>
                        <p>{level.blurb}</p>
                        <Small>Difficulty: {DIFFICULTIES[difficulty].name}</Small>
                        <Small>
                            {long
                                ? "Survive the whole day: 30 minutes. Every six minutes the building grows by two floors."
                                : level.durationS
                                ? `Survive ${level.durationS} seconds and deliver at least ${minDelivered(level, difficulty)} people. Stars: ${level.goal} delivered, or a happy house (satisfaction 55+/70+).`
                                : "Survive as long as you can."}{" "}
                            If satisfaction hits zero, it is game over.
                        </Small>
                        <Small style={{ margin: "8px 0" }}>💡 {forTouch(level.tip)}</Small>
                        <Small>
                            Click a waiting person: a kind word makes them wait longer, but do not
                            overdo it. Press and drag to lift them. Click a broken car to call the engineer.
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

            {screen === "paused" && !showFaces ? (
                <Overlay style={{ background: "rgba(10,10,14,0.45)" }}>
                    <Card>
                        <h2>Paused</h2>
                        <Row>
                            <Btn primary onClick={() => setScreen("playing")}>
                                Resume
                            </Btn>
                            <Btn onClick={() => openBriefing(levelIndex, long)}>Restart</Btn>
                            <Btn onClick={() => setScreen("menu")}>Menu</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}

            {screen === "result" ? (
                <Overlay style={{ background: "rgba(10,10,14,0.55)" }}>
                    <Card style={{ textAlign: "center" }}>
                        <h1>{g.status === "won" ? (long ? "The day is done!" : "Level complete!") : "Game over"}</h1>
                        <Small>{g.why}</Small>
                        {g.status === "won" ? <Stars>{starText(g.stars)}</Stars> : null}
                        <p>
                            Score <b>{g.score}</b> · delivered {g.delivered} · stairs taken {g.gaveUp}
                            <br />
                            VIPs delivered {g.vipDelivered}, lost {g.vipLost}
                            {long
                                ? ` · best ${progress.current.best.long || 0} · ${fmt(Math.min(t, RUN_S))} of ${fmt(RUN_S)}`
                                : level.durationS === 0
                                ? ` · best ${progress.current.best[level.id] || 0}`
                                : ""}
                        </p>
                        <Row style={{ justifyContent: "center" }}>
                            <Btn onClick={() => openBriefing(levelIndex, long)}>Try again</Btn>
                            {g.status === "won" && !long && levelIndex + 1 < LEVELS.length ? (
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
                <Overlay onClick={() => closeCatalog()}>
                    <Card onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
                        <h2>📖 Catalog</h2>
                        <Row style={{ flexWrap: "wrap", gap: 6, justifyContent: "flex-start" }}>
                            {CATEGORIES.map(c => (
                                <Btn
                                    key={c.id}
                                    small
                                    primary={catTab === c.id}
                                    onClick={() => setCatTab(c.id)}
                                >
                                    {c.icon} {c.name}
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
                                        IS_DEV || e.always || !!(progress.current.seen || {})[e.id];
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
                                                background: "rgb(24, 24, 28)",
                                                borderBottom: "1px solid #3a3a42"
                                            }}
                                        >
                                            <b style={{ display: "block" }}>▶ {chosen.name}</b>
                                            <DemoStage key={chosen.id} demo={DEMOS[chosen.id]} />
                                        </div>
                                    ) : null;
                                })()}
                                <Faces style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
                                    {CATALOG.filter(e => e.cat === catTab).map(e => {
                                        const known = IS_DEV || e.always || !!(progress.current.seen || {})[e.id];
                                        const picked = known && demoId === e.id;
                                        return (
                                            <FaceCard
                                                key={e.id}
                                                seen={known}
                                                onClick={known ? () => setDemoId(e.id) : undefined}
                                                style={{
                                                    textAlign: "left",
                                                    cursor: known ? "pointer" : undefined,
                                                    outline: picked ? "2px solid #ffb347" : undefined
                                                }}
                                            >
                                                <b>{known ? e.name : "???"}</b>
                                                <div style={{ margin: "3px 0" }}>
                                                    {known ? forTouch(e.text) : "Not met yet."}
                                                </div>
                                                <div style={{ color: "#ffb347" }}>
                                                    {e.cat === "upgrades"
                                                        ? `Price: ${(UPGRADES.find(u => u.id === e.id || (e.id === "vipkey" && u.id === "vipkey")) || { prices: [] }).prices.join(" / ")} coins`
                                                        : forTouch(e.where)}
                                                </div>
                                                {e.chance ? (
                                                    <div style={{ color: "#8fb8ff", marginTop: 3 }}>
                                                        🎲 {forTouch(e.chance)}
                                                    </div>
                                                ) : null}
                                                {known && DEMOS[e.id] ? (
                                                    <div style={{ color: "#6aa7ff", marginTop: 3 }}>
                                                        {picked ? "▶ playing above" : "▶ watch"}
                                                    </div>
                                                ) : null}
                                            </FaceCard>
                                        );
                                    })}
                                </Faces>
                            </>
                        )}
                        <Row style={{ justifyContent: "center", marginTop: 12 }}>
                            <Btn onClick={() => closeCatalog()}>Close</Btn>
                        </Row>
                    </Card>
                </Overlay>
            ) : null}
        </>
    );
};

export default Game;
