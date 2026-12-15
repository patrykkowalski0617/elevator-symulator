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
import { moodOf, ALL_MOODS, DEFAULT_PERKS, Kind, PRIORITY_MS, PRIORITY_CD_MS } from "../../simulation/engine";
import { LEVELS, Level } from "../../game/levels";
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
    flowAt,
    surgeAt,
    newArrival,
    minDelivered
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
    const lastSurge = useRef<string | null>(null);
    const couldBuy = useRef(false);
    // the events of a day
    const prevPhase = useRef<string[]>([]);
    const shown = useRef<{ [k: string]: boolean }>({});
    const alarmDone = useRef(false);
    const lastAlarmAt = useRef(-9999);
    // events that have been announced and are about to happen
    const pending = useRef<{ at: number; kind: "alarm" | "breakdown" }[]>([]);
    const wasAlarm = useRef(false);
    const lastFlow = useRef<string | null>(null);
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
            setBought({});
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
    }, [gameIsOn, api, setNumberOfFloors, setNnmberOfCars, setBought]);

    const openBriefing = (index: number) => {
        const lv = LEVELS[index];
        setLevelIndex(index);
        game.current = newGame(lv, difficulty);
        setBought({});
        lastSurge.current = null;
        couldBuy.current = false;
        prevPhase.current = [];
        shown.current = {};
        alarmDone.current = false;
        pending.current = [];
        lastAlarmAt.current = -9999;
        wasAlarm.current = false;
        lastFlow.current = null;
        setToasts([]);
        setNumberOfFloors(lv.floors);
        setNnmberOfCars(lv.cars);
        api.resetSim({
            floors: lv.floors,
            cars: lv.cars,
            patienceScale: lv.patienceScale * DIFFICULTIES[difficulty].patience,
            perks: perksFor({}),
            collect: true
        });
        setClock(() => api.getSim().time);
        startRun({
            level: lv.id,
            diff: difficulty,
            floors: lv.floors,
            cars: lv.cars,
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
                ((crowdAt(level, t) * DIFFICULTIES[g.diff].crowd) / 60000) * TICK_MS;
            if (t < 0.6 || Math.random() < perTick) {
                const a = newArrival(level, Math.random, t);
                rec("arr", [a.from, a.to, a.count]);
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
            // up to it, so holding the doors matters
            sim.cars.forEach((c, i) => {
                const was = prevPhase.current[i];
                prevPhase.current[i] = c.phase;
                if (c.phase === "open" && was !== "open" && t > 6 && Math.random() < 0.28) {
                    if (api.spawnLate()) {
                        rec("late");
                        markSeen("late");
                    }
                    if (!shown.current.late && c.phase === "open" && sim.passengers.some(p => p.late)) {
                        shown.current.late = true;
                        toast("Somebody is running for the lift! Click the shaft to hold the doors.", "surge");
                    }
                }
            });

            // the people who need more than a quick ride
            if (levelIndex >= 1 && Math.random() < TICK_MS / 38000) {
                const kinds: Kind[] =
                    levelIndex >= 2 ? ["wheelchair", "stroller", "cart"] : ["wheelchair", "stroller"];
                const k = kinds[Math.floor(Math.random() * kinds.length)];
                if (api.spawnSpecial(k)) {
                    rec("sp", k);
                    markSeen(k);
                    toast(SPECIAL_TOAST[k], "surge");
                }
            }
            if (levelIndex >= 2 && Math.random() < TICK_MS / 70000) {
                if (api.spawnSpecial("kid")) {
                    rec("sp", "kid");
                    markSeen("kid");
                    toast("A kid is about to press all the buttons...", "surge");
                }
            }
            // a car goes for maintenance; the plan is announced 10 s ahead
            if (
                levelIndex >= 2 &&
                !pending.current.some(p => p.kind === "breakdown") &&
                Math.random() < TICK_MS / (75000 * (1 + 0.5 * (g.bought.maintenance || 0)))
            ) {
                pending.current.push({ at: t + 10, kind: "breakdown" });
                rec("warn", "breakdown");
                toast("⚠ In 10 s one car goes out of service. Keep it empty if you can.", "surge");
            }
            // a fire alarm: everybody out, the cars go down (announced 15 s ahead)
            if (
                levelIndex >= 4 &&
                !alarmDone.current &&
                !pending.current.some(p => p.kind === "alarm") &&
                t > 60 &&
                t - lastAlarmAt.current > 240 &&
                Math.random() < TICK_MS / 220000
            ) {
                pending.current.push({ at: t + 15, kind: "alarm" });
                rec("warn", "alarm");
                toast("⚠ Fire drill in 15 s: the cars will return to the ground floor.", "surge");
            }
            pending.current = pending.current.filter(p => {
                if (t < p.at) {
                    return true;
                }
                if (p.kind === "breakdown") {
                    const out = api.breakCar();
                    rec("break", out);
                    if (out !== null) {
                        markSeen("breakdown");
                        toast(`Car ${out + 1} is out of service. Click it to call the engineer.`, "bad");
                    }
                } else {
                    api.alarm();
                    rec("alarm");
                    lastAlarmAt.current = t;
                    markSeen("alarm");
                    alarmDone.current = level.durationS > 0;
                    toast("🔥 Fire alarm! The cars go down, everybody out!", "bad");
                }
                return false;
            });
            // a rush is announced too
            level.surges.forEach(sg => {
                const key = "rush" + sg.atS;
                if (t >= sg.atS - 15 && t < sg.atS && !shown.current[key]) {
                    shown.current[key] = true;
                    toast(`⚠ In 15 s: ${sg.label}`, "surge");
                }
            });
            if (wasAlarm.current && sim.alarmMs <= 0) {
                g.coins += 20;
                toast("All clear. Well handled: +20 coins", "good");
            }
            wasAlarm.current = sim.alarmMs > 0;

            // the rhythm of the day
            const flow = flowAt(level, t);
            if (flow && flow !== lastFlow.current) {
                markSeen("flow");
                lastFlow.current = flow;
                toast(
                    flow === "morning"
                        ? "Morning: everybody comes in and goes up."
                        : flow === "evening"
                        ? "Evening: everybody heads for the exit."
                        : "Midday: people go every which way.",
                    "surge"
                );
            }

            const surge = surgeAt(level, t);
            if (surge && lastSurge.current !== surge.label) {
                markSeen("surge");
                lastSurge.current = surge.label;
                toast(surge.label, "surge");
            }

            sample(sim, g);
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
            if (showFaces) {
                if (e.key === "Escape") {
                    closeCatalog();
                }
            } else if (e.key === "Escape" || e.key === "p") {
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

    if (screen === "off") {
        return null;
    }

    const g = game.current;
    const sim = api.getSim();
    const t = sim.time / 1000;
    const surge = surgeAt(level, t);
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
                    <span>💰 {Math.floor(g.coins)}</span>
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
                    {sim.cars.length ? (
                        <CarChip
                            holding={!!sim.priority}
                            fill={sim.priority ? sim.priority.ms / PRIORITY_MS : 1 - sim.priorityCd / PRIORITY_CD_MS}
                            title="Right-click a floor to send the nearest empty car there"
                            onClick={() => toast("Right-click a floor to send the nearest empty car there.", "surge")}
                        >
                            <span>
                                ★ {sim.priority ? "car sent" : sim.priorityCd > 0 ? "wait…" : "send: right-click a floor"}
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

    // what is about to happen, for the HUD
    const upcoming = (() => {
        const now = api.getSim().time / 1000;
        const list: { at: number; text: string }[] = pending.current.map(p => ({
            at: p.at,
            text: p.kind === "alarm" ? "Fire drill" : "Car out of service"
        }));
        level.surges.forEach(sg => {
            if (sg.atS > now && sg.atS - now <= 15) {
                list.push({ at: sg.atS, text: sg.label });
            }
        });
        list.sort((a, b) => a.at - b.at);
        return list.length ? `${list[0].text} in ${Math.max(1, Math.ceil(list[0].at - now))} s` : "";
    })();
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
                    <span>💰 {Math.floor(g.coins)}</span>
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
                        <Small>Lab guests count in the score. Close with the Lab button.</Small>
                    </div>
                ) : null}
                {upcoming ? <Small style={{ marginTop: 4, color: "#ffb347" }}>⚠ {upcoming}</Small> : null}
                {t < 14 ? <Small style={{ marginTop: 6 }}>💡 {level.tip}</Small> : null}
            </Hud>
            <SidePanel>
                <Title>Doors</Title>
                <Small style={{ marginBottom: 6 }}>
                    Click a shaft (or press 1–{Math.min(6, sim.cars.length)}) to hold the doors open.
                    Right-click a floor to send the nearest empty car there (every 12 s).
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
                        <Small>Difficulty: {DIFFICULTIES[difficulty].name}</Small>
                        <Small>
                            {level.durationS
                                ? `Survive ${level.durationS} seconds and deliver at least ${minDelivered(level, difficulty)} people. Stars: ${level.goal} delivered, or a happy house (satisfaction 55+/70+).`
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

            {screen === "paused" && !showFaces ? (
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
                                                    {known ? e.text : "Not met yet."}
                                                </div>
                                                <div style={{ color: "#ffb347" }}>
                                                    {e.cat === "upgrades"
                                                        ? `Price: ${(UPGRADES.find(u => u.id === e.id || (e.id === "vipkey" && u.id === "vipkey")) || { prices: [] }).prices.join(" / ")} coins`
                                                        : e.where}
                                                </div>
                                                {e.chance ? (
                                                    <div style={{ color: "#8fb8ff", marginTop: 3 }}>
                                                        🎲 {e.chance}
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
