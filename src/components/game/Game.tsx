import { DESK_TOP } from "../../layout";
import { BAR, FS, H, R, SP, T } from "./theme";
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
import { CatalogOverlay, catalogLabel } from "./CatalogOverlay";
import { AsleepScreen, Dusk, MenuScreen, NightScreen, PausedScreen, PickScreen, ResultScreen, WeekScreen } from "./Screens";
import { Chips, ShopPanel, TestLab } from "./Panels";
import { ItemsOverlay } from "./ItemsOverlay";
import { IS_DEV, carLimit, fmt } from "./shared";
import { t as tr, tn as trn } from "../../i18n";
import { RunRef, useHeartbeat } from "./useHeartbeat";
import { GAME_NAME, VERSION } from "../../version";
import { isOpen, makeRunPlan, newSeed, parseSeed } from "../../game/runplan";
import { newAutoMemory } from "../../game/runevents";
import { rec, startRun, endRun, abandonRun, setClock } from "../../game/telemetry";
import { patienceLeft } from "../../simulation/engine";
import { LEVELS, Level } from "../../game/levels";
import { growthLate, labFloors, levelAt, setLongRules } from "../../game/director";
import { DayReport, WEEK_DAYS, dayIndexAt, goalText, stageName, topFloorOf } from "../../game/week";
import {
    GameState,
    newGame,
    DIFFICULTIES,
    Difficulty,
    perksFor,
    priceOf,
    UPGRADES,
    netPerSecond,
    carsNeeded,
    FEE_WORD,
    perDay
} from "../../game/game";
import AmbientLife from "./AmbientLife";
import { holdFlashes } from "../floor/Burst";
import { launchSurprise } from "./surprises";
import { eggFloors } from "../../game/easteregg";
import { callCleaner } from "../../game/cleaner";
import { PAINTER_DONE_EVENT, CLEANER_CALL_EVENT, resetCoat, resetStaff, setSceneFrozen } from "../floor/scenes";
import { resetHappenings } from "../floor/Happenings";
import { resetWalls } from "../floor/WallWear";
import { spawn, evacuateWorker, restorePower } from "../../simulation/engine";
import { FUSE_EVENT } from "../floor/FuseBox";
import { CoinFloat } from "./CoinFloat";
import { maxFloorPx } from "../building/BuildingStyled";
import { GameClock } from "./Clock";
import SwipeSheet from "./SwipeSheet";
import { setSayFrozen } from "../stickman/sayOrder";
import { BookIcon, CartIcon, CoinMark, CloseIcon, CoinIcon, FlaskIcon, PauseIcon, PlayIcon, SpeakerIcon } from "./icons";
import { useSoundDirector } from "./useSoundDirector";
import { isMuted, onSoundChange, play, setMuted, setSoundFrozen } from "../../game/sound";
import { LAB_TOAST_EVENT } from "../../game/uievents";
import { loadProgress, saveProgress, Progress } from "../../game/storage";
import { usePhone, forTouch, isTouch } from "../../screen";
import { useScreenAwake } from "../../screenAwake";
import { coachText, newLearned } from "../../game/coach";
import {
    CoachStrip,
    LabeledMeter,
    LabDock,
    Display,
    Pill,
    Tip,
    MiniBar,
    ShopBtn,
    CartPing,
    MiniRow,
    SidePanel,
    Small,
    Row,
    Meter,
    MeterFill,
    Toasts,
    Toast,
    PowerDim
} from "./GameStyled";
import { Btn, IconBtn } from "../ui";
import { PAGE, PANEL } from "../../layers";
import { BEDTIME_NAME, BED_FADE_S, BED_NO_EVENTS, giftMusic, isBedtime, isGift, nightsOf, setBedtime } from "../../game/bedtime";
import { refreshWeather } from "../../game/weatherStore";
import { sleepSounds, wakeSounds } from "../../game/sound";

/** the badge with the seed of the run: in the developer version, and on the site with ?dev in the address */
const SHOW_SEED = IS_DEV || new URLSearchParams(window.location.search).has("dev");

/** tells the page whether the shop is on the screen (the building makes room for it, see DeskVars) */
const ShopFlag: React.FC<{ on: boolean }> = ({ on }) => {
    useEffect(() => {
        if (on) {
            document.documentElement.setAttribute("data-shop", "1");
        } else {
            document.documentElement.removeAttribute("data-shop");
        }
    }, [on]);
    useEffect(() => {
        const id = window.setTimeout(() => document.documentElement.setAttribute("data-ready", "1"), 400);
        return () => window.clearTimeout(id);
    }, []);
    return null;
};

type Screen = "off" | "menu" | "playing" | "paused" | "pick" | "result" | "night" | "week" | "asleep";

/** the building as it was when the player started the night before (week.ts): a lost day is played again from here */
interface DayCheckpoint {
    sim: unknown;
    game: GameState;
    run: RunRef;
    era: number;
    growthLate: number[];
    lastAlarmAt: number;
    floors: number;
    cars: number;
}

/** a copy of plain data (numbers, Infinity, arrays, objects) that shares nothing with the original */
const deepCopy = <T,>(x: T): T => {
    if (Array.isArray(x)) {
        return (x.map(v => deepCopy(v)) as unknown) as T;
    }
    if (x && typeof x === "object") {
        const out: { [k: string]: unknown } = {};
        Object.keys(x as unknown as object).forEach(k => (out[k] = deepCopy((x as unknown as { [k: string]: unknown })[k])));
        return (out as unknown) as T;
    }
    return x;
};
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
    const shopRef = useRef<HTMLDivElement>(null);
    const [showFaces, setShowFaces] = useState(false);
    const [showLab, setShowLab] = useState(false);
    // sound: the mute switch (shown to everybody); the sound catalog is a tab of the catalog (development only)
    const [muted, setMutedState] = useState(isMuted());
    useEffect(() => onSoundChange(() => setMutedState(isMuted())), []);
    // the sounds of the screens: a run begins, pause and resume (the catalog pauses the game quietly), the shop opens and closes, every button ticks
    const prevScreen = useRef(screen);
    const quietScreen = useRef(false);
    useEffect(() => {
        const was = prevScreen.current;
        prevScreen.current = screen;
        if (was === screen) {
            return;
        }
        if (quietScreen.current) {
            quietScreen.current = false;
        } else if (screen === "paused" && was === "playing") {
            play("pause");
        } else if (screen === "playing" && was === "paused") {
            play("start"); // going on sounds like beginning
        } else if (screen === "playing" && (was === "menu" || was === "result")) {
            play("start");
        }
    }, [screen]);
    useEffect(() => {
        const tick = (e: MouseEvent) => {
            const el = e.target as HTMLElement | null;
            if (el && el.closest && el.closest("button") && !el.closest("[data-silent]")) {
                play("tap");
            }
        };
        document.addEventListener("click", tick);
        return () => document.removeEventListener("click", tick);
    }, []);
    const learned = useRef(newLearned());
    // the lessons of the opening are for the very first run only
    const firstPlay = useRef(false);
    // the test lab is a development tool only
    const labUnlocked = IS_DEV;
    // opening the catalog stops the game; closing it goes on where it was
    const resumeAfterCatalog = useRef(false);
    const openCatalog = () => {
        rec("catalog", "open");
        resumeAfterCatalog.current = screen === "playing";
        quietScreen.current = screen === "playing";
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
            quietScreen.current = true;
            setScreen("playing");
        }
    };
    // the list of all items (development, opened from the test lab) stops the game in the same way
    const [items, setItems] = useState(false);
    const resumeAfterItems = useRef(false);
    const showItems = (on: boolean) => {
        setItems(on);
        if (on) {
            resumeAfterItems.current = screen === "playing";
            quietScreen.current = screen === "playing";
            if (screen === "playing") {
                setScreen("paused");
            }
        } else if (resumeAfterItems.current) {
            resumeAfterItems.current = false;
            quietScreen.current = true;
            setScreen("playing");
        }
    };
    // Another tab, another window, the browser minimized: the game pauses by itself (quietly, nobody hears it), and goes on by itself when the
    // player comes back. Only a game that was running: one the player had paused (or a catalog that was open) stays as it was.
    const resumeAfterAway = useRef(false);
    const screenNow = useRef(screen);
    screenNow.current = screen;
    useEffect(() => {
        const check = () => {
            const away = document.hidden || !document.hasFocus();
            if (away && screenNow.current === "playing") {
                resumeAfterAway.current = true;
                quietScreen.current = true;
                setScreen("paused");
            } else if (!away && resumeAfterAway.current) {
                resumeAfterAway.current = false;
                if (screenNow.current === "paused") {
                    setScreen("playing");
                }
            }
        };
        document.addEventListener("visibilitychange", check);
        window.addEventListener("blur", check);
        window.addEventListener("focus", check);
        return () => {
            document.removeEventListener("visibilitychange", check);
            window.removeEventListener("blur", check);
            window.removeEventListener("focus", check);
        };
    }, []);
    const [shopOpen, setShopOpen] = useState(false);
    const shopWas = useRef(shopOpen);
    useEffect(() => {
        if (shopWas.current !== shopOpen) {
            shopWas.current = shopOpen;
            play(shopOpen ? "shopOpen" : "shopClose");
        }
    }, [shopOpen]);

    const [difficulty, setDifficultyState] = useState<Difficulty>(() => {
        const d = loadProgress().difficulty;
        return d === "easy" || d === "hard" ? d : "normal";
    });
    const chosenDifficulty = difficulty;
    const phone = usePhone();
    useScreenAwake(screen === "playing" && !(phone && shopOpen)); // not in the menu, the pause, the night, a choice, the result, nor in the shop of a phone (the building stands still behind it)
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
    // the seed of the run is not asked in the menu: ?seed=123456 in the address plays that run (to replay a reported one); otherwise a new one
    const [seedText, setSeedText] = useState(() => new URLSearchParams(window.location.search).get("seed") || "");
    const [pickOffer, setPickOffer] = useState<string[]>([]);
    const wasAlarm = useRef(false);
    const level: Level = levelAt(api.getSim().time / 1000);
    // the night closing of a day (week.ts) and the checkpoint a lost day is played again from
    const [night, setNight] = useState<{ report: DayReport; offer: string[] | null } | null>(null);
    const checkpoint = useRef<DayCheckpoint | null>(null);

    // phone: the flashes of a purchase wait until the shop drawer is closed (it hides the building)
    useEffect(() => {
        if (!(phone && shopOpen)) {
            const id = window.setTimeout(() => holdFlashes(false), 250);
            return () => window.clearTimeout(id);
        }
        holdFlashes(true);
        return undefined;
    }, [phone, shopOpen]);
    // the shop drawer belongs to the playing phone only: when the run goes to a choice, the result, a menu or the pause, or the screen
    // stops being a phone, it is shut (else it stayed "open" behind the scenes and came back, with its dimming, on the next screen)
    useEffect(() => {
        if (shopOpen && (screen !== "playing" || !phone)) {
            setShopOpen(false);
        }
    }, [screen, phone, shopOpen]);
    const isNightNow = useCallback(() => {
        const h = api.getSim().clockH;
        return h >= 1 && h < 5;
    }, [api]);
    // a notification that is pressed stays (and stays the only one on the roof) for as long as it is held
    const heldToast = useRef<number | null>(null);
    const [heldId, setHeldId] = useState<number | null>(null);
    const lateToasts = useRef<number[]>([]);
    const dropToast = useCallback((id: number) => {
        if (heldToast.current === id) {
            lateToasts.current.push(id);
            return;
        }
        setToasts(list => list.filter(t => t.id !== id));
    }, []);
    const holdToast = (id: number | null) => {
        heldToast.current = id;
        setHeldId(id);
        if (id === null) {
            const late = lateToasts.current;
            lateToasts.current = [];
            late.forEach(x => window.setTimeout(() => dropToast(x), 500));
        }
    };
    const toast = useCallback((text: string, tone: string) => {
        // every message has its little sound (the ones of one group do not pile up, see game/sound.ts)
        // (a new face for the collection and the VIP are silent)
        if (tone !== "face" && tone !== "vip") {
            play(tone === "good" || tone === "bad" || tone === "surge" ? tone : "surge");
        }
        const id = ++toastId.current;
        setToasts(list => [...list.slice(-3), { id, text: tr(text), tone }]);
        window.setTimeout(() => dropToast(id), 4500);
    }, [dropToast]);

    // the test lab says something when what it asked for has come about (the power cut waits for a moving car with riders)
    useEffect(() => {
        const on = (e: Event) => {
            const d = (e as CustomEvent).detail as { text: string; tone: string };
            if (d) {
                toast(d.text, d.tone);
            }
        };
        window.addEventListener(LAB_TOAST_EVENT, on);
        return () => window.removeEventListener(LAB_TOAST_EVENT, on);
    }, [toast]);

    // the game starts at the menu
    useEffect(() => {
        setScreen("menu");
    }, []);

    // everything except playing freezes the building
    useEffect(() => {
        // on a phone the open shop drawer covers the building, so it freezes it too (buying stays allowed: the screen is still "playing")
        const frozen = (screen !== "playing" && screen !== "off") || (phone && shopOpen);
        setPaused(frozen);
        setSoundFrozen(frozen); // what is sounding fades out, nothing long starts
        setSceneFrozen(frozen); // the little scenes (the cleaner, the painter, the lamp) stand still too
        setSayFrozen(frozen); // nobody babbles again because the screen was drawn again during the pause
    }, [screen, setPaused, phone, shopOpen]);

    // BEDTIME (bedtime.ts): the tower goes to sleep: the light and the sounds fade, then the last screen comes (and the phone may go dark)
    const [dusk, setDusk] = useState(false);
    useEffect(() => {
        if (!dusk || screen !== "playing") {
            return undefined;
        }
        sleepSounds(BED_FADE_S);
        const id = window.setTimeout(() => {
            const gg = game.current;
            endRun({ status: "asleep", sat: Math.round(gg.satisfaction * 10) / 10, delivered: gg.delivered, gaveUp: gg.gaveUp, coins: Math.round(gg.coins), bought: gg.bought });
            setScreen("asleep");
        }, BED_FADE_S * 1000);
        return () => window.clearTimeout(id);
    }, [dusk, screen]);
    // Start only starts the game: the building on the screen is already the one it is played in. After a run it is made
    // ready again on the way back to the menu, never under the Start button
    const usedBuilding = useRef(false);
    const clearBuilding = () => {
        resetCoat(); // bare railings
        resetStaff(); // ...nobody of the staff left in the building
        resetHappenings(); // ...no holes of the drill, no stains of a leak, no "lost cat" notes
        resetWalls(); // ...and a new draw of what is on the walls and in the lamps
    };
    // back in the menu: the mode is over, its sky and its silence too
    useEffect(() => {
        if (screen === "menu") {
            setBedtime(false);
            setDusk(false);
            wakeSounds();
            if (usedBuilding.current) {
                usedBuilding.current = false;
                labFloors.value = null;
                const lv = levelAt(0);
                game.current = newGame(LEVELS[0], chosenDifficulty);
                setBought({});
                setNumberOfFloors(lv.floors);
                setNnmberOfCars(lv.cars);
                api.resetSim({ floors: lv.floors, cars: lv.cars, patienceScale: LEVELS[0].patienceScale * DIFFICULTIES[chosenDifficulty].patience, perks: perksFor({}), collect: true });
                clearBuilding();
            }
            refreshWeather();
        }
    }, [screen]);

    const openBriefing = (diffNow: Difficulty | null = null, seedNow: number | null = null, bedtime = false) => {
        setLongRules(true);
        setBedtime(bedtime);
        setDusk(false);
        wakeSounds();
        refreshWeather();
        eraRef.current = 0;
        checkpoint.current = null;
        setNight(null);
        const difficulty = diffNow || chosenDifficulty;
        const seed = seedNow || parseSeed(seedText) || newSeed();
        run.current = { plan: makeRunPlan(seed), eventIdx: 0, mem: newAutoMemory(), lastT: 0, done: false };
        const lv = levelAt(0);
        labFloors.value = null;
        game.current = newGame(LEVELS[0], difficulty);
        if (bedtime) {
            run.current.plan.events = run.current.plan.events.filter(e => !BED_NO_EVENTS.includes(e.id));
            game.current.bought = { music: giftMusic(0) }; // the elevator music plays from the start
        }
        setBought({ ...game.current.bought });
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
            perks: perksFor(game.current.bought),
            collect: true
        });
        setClock(() => api.getSim().time);
        if (usedBuilding.current) {
            clearBuilding(); // a run right after a run (again, restart): what the last one left behind goes
        }
        usedBuilding.current = true;
        firstPlay.current = !progress.current.coached;
        if (firstPlay.current) {
            progress.current.coached = true;
            saveProgress(progress.current);
        }
        startRun({
            level: bedtime ? "bedtime" : "long",
            diff: difficulty,
            floors: lv.floors,
            cars: lv.cars,
            patienceScale: lv.patienceScale
        });
        rec("seed", seed);
        setScreen("playing");
    };

    const finish = (won = false) => {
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
        setScreen(won ? "week" : "result");
    };

    // THE NIGHT: the player starts the next day. The building as it is now (empty, the new floor built) is the checkpoint a lost day is played again from.
    const nextDay = (pickId: string | null) => {
        if (pickId) {
            game.current.picks.push(pickId);
            api.setPerks(perksFor(game.current.bought, game.current.picks));
            rec("pick", pickId);
            play("pickOk");
        }
        const sim = api.getSim();
        checkpoint.current = {
            sim: deepCopy(sim),
            game: deepCopy(game.current),
            run: { ...run.current, mem: deepCopy(run.current.mem), story: deepCopy(run.current.story), pace: undefined, cur: deepCopy(run.current.cur), room: undefined, overrun: undefined },
            era: eraRef.current,
            growthLate: growthLate.slice(),
            lastAlarmAt: lastAlarmAt.current,
            floors: sim.floors,
            cars: sim.cars.length
        };
        setNight(null);
        setScreen("playing");
    };
    // a lost day: back to the night before it, with the building and the coins of that night (Monday: the week starts again with the same seed)
    const retryDay = () => {
        const cp = checkpoint.current;
        if (!cp) {
            openBriefing(difficulty, run.current.plan.seed);
            return;
        }
        game.current = deepCopy(cp.game);
        run.current = { ...cp.run, mem: deepCopy(cp.run.mem), story: deepCopy(cp.run.story), cur: deepCopy(cp.run.cur) };
        eraRef.current = cp.era;
        cp.growthLate.forEach((v, i) => (growthLate[i] = v));
        lastAlarmAt.current = cp.lastAlarmAt;
        wasAlarm.current = false;
        prevPhase.current = [];
        couldBuy.current = false;
        setToasts([]);
        setNumberOfFloors(cp.floors);
        setNnmberOfCars(cp.cars);
        setBought({ ...game.current.bought });
        api.resetSim({ floors: cp.floors, cars: cp.cars, patienceScale: LEVELS[0].patienceScale * DIFFICULTIES[game.current.diff].patience, perks: perksFor(game.current.bought, game.current.picks), collect: true });
        Object.assign(api.getSim(), deepCopy(cp.sim));
        rec("retry", dayIndexAt(api.getSim().time / 1000));
        setScreen("playing");
    };
    const harderOf = (d: Difficulty): Difficulty | null => (d === "easy" ? "normal" : d === "normal" ? "hard" : null);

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

    // the building lives only when it is being played: not in a menu, not paused, and not behind the open shop drawer on a phone
    // (the building is frozen then: the heartbeat, the sounds and the ambient life must stand still with it)
    const live = screen === "playing" && !(phone && shopOpen);

    // the heartbeat of the game: score, arrivals, faces, the end
    useHeartbeat({
        active: live,
        api,
        spawnPassengers,
        refs: { game, progress, couldBuy, prevPhase, lastAlarmAt, wasAlarm, era: eraRef, run },
        onPick: offer => {
            setPickOffer(offer);
            setScreen("pick");
        },
        onNight: (report, offer) => {
            if (game.current.status === "won") {
                finish(true);
                return;
            }
            setNight({ report, offer });
            setScreen("night");
        },
        onGift: () => {
            setBought({ ...game.current.bought });
            api.setPerks(perksFor(game.current.bought, game.current.picks));
        },
        onAsleep: () => setDusk(true),
        setNumberOfFloors,
        toast,
        markSeen,
        finish,
        redraw
    });

    useSoundDirector(live, game, false, screen === "playing" && phone && shopOpen);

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
        // nothing is bought while the game is paused (or a choice is open): time must pass for the price of it
        if (screen !== "playing") {
            if (screen === "paused") {
                toast("Paused: resume to buy.", "surge");
            }
            return;
        }
        if (isGift(upId)) {
            toast("The elevator music is free tonight: it plays by itself.", "surge");
            return;
        }
        const g = game.current;
        const up = UPGRADES.find(u => u.id === upId)!;
        const sim = api.getSim();
        const price = priceOf(g, up, sim.cars.length, carLimit(), sim.floors);
        if (price === null || g.coins < price || !isOpen(run.current.plan, up, g.bought[up.id] || 0, Math.min(sim.time / 1000, run.current.lastT))) {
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
        run.current.quietUntil = sim.time / 1000 + 12; // a purchase gets the eyes of the player: no little surprise right now
        play("buy");
        rec("buy", { id: up.id, lvl: g.bought[up.id], coins: Math.round(g.coins) });
        toast(up.fee ? trn(perDay(up.fee[g.bought[up.id] - 1]), "Bought: {0}. {1}: {2} coin a day from now on.", "Bought: {0}. {1}: {2} coins a day from now on.", tr(up.name), tr(FEE_WORD[up.feeKind || "subscription"]), perDay(up.fee[g.bought[up.id] - 1])) : tr("Bought: {0}", tr(up.name)), "good");
        redraw();
    };

    // the painter has done every flight: now he rides down in the elevator like everybody else, bucket and brush in hand
    useEffect(() => {
        const onDone = (e: Event) => {
            const sim = api.getSim();
            const floor = Math.min(((e as CustomEvent).detail || {}).floor || 0, sim.floors - 1);
            run.current.workerUntil = 0; // the worker has finished: from now on his ride down keeps the others away (useHeartbeat)
            if (floor > 0) {
                spawn(sim, floor, 0, 1);
                const p = sim.passengers[sim.passengers.length - 1];
                p.paint = ((e as CustomEvent).detail || {}).kit !== "mop";
                p.cleaner = !p.paint;
                if (p.cleaner) {
                    // he has just walked across to the elevator: he stands there, in the lobby he mopped last
                    p.side = "right";
                    p.arriveMs = 0;
                }
                p.patienceMs = Math.max(p.patienceMs, 45000);
            }
        };
        window.addEventListener(PAINTER_DONE_EVENT, onDone);
        return () => window.removeEventListener(PAINTER_DONE_EVENT, onDone);
    }, [api]);

    // the player clicks the fuse box on the ground floor: the breaker goes back in (the cut lasts until then, runevents.ts)
    useEffect(() => {
        const onFuse = (e: Event) => {
            if (((e as CustomEvent).detail || {}).demo) {
                return; // the small building of the catalog has its own simulation (DemoStage.tsx)
            }
            if (restorePower(api.getSim())) {
                toast("⚡ The power is back!", "good");
            }
        };
        window.addEventListener(FUSE_EVENT, onFuse);
        return () => window.removeEventListener(FUSE_EVENT, onFuse);
    }, [api, toast]);

    // the cleaner comes back after a fire alarm: in from the street and up by elevator
    useEffect(() => {
        const onCall = (e: Event) => {
            const d = (e as CustomEvent).detail || {};
            const sim = api.getSim();
            if (d.floor < sim.floors) {
                callCleaner(sim, d.floor, d.end);
            }
        };
        window.addEventListener(CLEANER_CALL_EVENT, onCall);
        return () => window.removeEventListener(CLEANER_CALL_EVENT, onCall);
    }, [api]);

    // a fire alarm: the cleaner, the painter, the caretaker ... leave the building like everybody else (and come back after it)
    useEffect(() => {
        const onEvac = (e: Event) => {
            const d = (e as CustomEvent).detail || {};
            evacuateWorker(api.getSim(), d.floor || 0, d.kit || "plain");
        };
        window.addEventListener("lift-worker-evac", onEvac);
        return () => window.removeEventListener("lift-worker-evac", onEvac);
    }, [api]);

    // the test lab: the number of floors, by hand
    // the test lab plays any of the little surprises; the ones that need a guest bring their own
    const labSurprise = (id: string) => {
        // the second easter egg needs a tall building: the lab raises it first (the scene starts once the floors are there)
        if (id === "easteregg-wiertla" && sim.floors < eggFloors("wiertla")) {
            labSetFloors(eggFloors("wiertla"));
            window.setTimeout(() => launchSurprise(api.getSim(), id, Math.random, true), 400);
            return;
        }
        launchSurprise(sim, id, Math.random, true);
    };
    const labSetFloors = (n: number) => {
        labFloors.value = n;
        setNumberOfFloors(n);
        toast(`Lab: top floor ${n - 1}.`, "surge");
        redraw();
    };
    // development only: ?floors=13&cars=4 in the address sets the size of the building (to see how a big one lays out on a phone)
    useEffect(() => {
        if (!IS_DEV || screen !== "playing") {
            return;
        }
        const q = new URLSearchParams(window.location.search);
        const fl = Number(q.get("floors"));
        const cs = Number(q.get("cars"));
        if (fl >= 2) {
            labSetFloors(Math.min(13, fl));
        }
        if (cs >= 1) {
            setNnmberOfCars(Math.min(carLimit(), cs));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screen]);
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
        } else if ((up.id === "service" || up.id === "express") && delta > 0 && sim.cars.length < carsNeeded(g.bought, up.id)) {
            toast(tr("{0} needs {1} or more cars (one ordinary car must stay).", tr(up.id === "service" ? "The service elevator" : have < 2 ? "The express car" : "The second express car"), carsNeeded(g.bought, up.id)), "surge");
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
    // performance study only: ?perf in the address hands the measuring script (tools/perf) the lab's levers, in any build
    useEffect(() => {
        if (new URLSearchParams(window.location.search).has("perf")) {
            (window as any).__perf = { api, floors: labSetFloors, level: labLevel };
        }
    });

    const g = game.current;
    const sim = api.getSim();
    // the shelves of the shop follow the beat that announces them ("New in the shop"), not the clock of the sim, which runs up to a beat ahead:
    // otherwise the item can be bought a moment before the message about it arrives
    const t = Math.min(sim.time / 1000, run.current.lastT);
    const affordableCount = UPGRADES.filter(up => {
        if (isGift(up.id) || !isOpen(run.current.plan, up, g.bought[up.id] || 0, t)) {
            return false;
        }
        const price = priceOf(g, up, sim.cars.length, carLimit(), sim.floors);
        return price !== null && g.coins >= price;
    }).length;
    // something new can be bought: the cart pings (sound and a flash of the icon and the number). Not at the start, not when the count falls.
    const lastAffordable = useRef(affordableCount);
    const [cartPings, setCartPings] = useState(0);
    useEffect(() => {
        if (affordableCount > lastAffordable.current) {
            setCartPings(n => n + 1);
            play("afford");
        }
        lastAffordable.current = affordableCount;
    }, [affordableCount]);

    // the satisfaction bar turns red (crosses below 30): it shakes with a red ring and says "no", like the send chip asked for too early
    const [satFlash, setSatFlash] = useState(false);
    const [satCalm, setSatCalm] = useState(false);
    const satWasRed = useRef(false);
    useEffect(() => {
        const red = g.satisfaction <= 30;
        if (isBedtime()) {
            satWasRed.current = red; // no shaking, no glow and no sound: the bar only changes its color
            return undefined;
        }
        if (red && !satWasRed.current) {
            play("satLow");
            setSatCalm(false);
            setSatFlash(true);
            const id = window.setTimeout(() => setSatFlash(false), 900);
            satWasRed.current = true;
            return () => window.clearTimeout(id);
        }
        if (!red && satWasRed.current) {
            // out of the red into the yellow: a soft glow and the same blips resolved into a fifth (relief)
            satWasRed.current = false;
            play("satBack");
            setSatFlash(false);
            setSatCalm(true);
            const id = window.setTimeout(() => setSatCalm(false), 1600);
            return () => window.clearTimeout(id);
        }
        satWasRed.current = red;
        return undefined;
    }, [g.satisfaction <= 30]);

    if (screen === "off") {
        return null;
    }

    const satColor =
        g.satisfaction > 60 ? "#5cc47a" : g.satisfaction > 30 ? "#e6b035" : "#d9534f";
    const avgWait = g.delivered ? g.waitTotalMs / g.delivered / 1000 : 0;

    // the running income (rent minus the electricity of the cars), per minute
    const bedtime = isBedtime();
    const perMin = Math.round(netPerSecond(g, sim.cars.length, sim.floors) * 60);
    const clockH = sim.clockH;
    const clockChip = clockH < 0 ? null : <GameClock hour={clockH} />;
    const diffTag = <Pill tone={difficulty} title={tr("The difficulty of this run")}>{tr(DIFFICULTIES[difficulty].name)}</Pill>;
    const chips = <Chips sim={sim} phone={phone} toast={toast} teach={firstPlay.current} />;
    // the bar on top has the slim gauge on a computer too (the car is sent from a floor: right click there)
    const barChips = <Chips sim={sim} phone={true} toast={toast} teach={firstPlay.current} />;
    const shopList = <ShopPanel g={g} cars={sim.cars.length} floors={sim.floors} plan={run.current.plan} t={t} onBuy={buy} />;


    const catalogCount = catalogLabel(progress.current); // one place counts the discoveries
    // the day in the HUD: after its night screen the rest of the night already belongs to tomorrow
    const hudDay = Math.min(WEEK_DAYS - 1, dayIndexAt(t) + (run.current.nightShown === dayIndexAt(t) ? 1 : 0));
    // what the opening teaches right now (the first five minutes only)
    if (t < 1) {
        learned.current = newLearned();
    }
    // the phone's bar on top: the gauges (satisfaction, the send skill) and the clock; then the buttons: the catalog, the shop (with the
    // coins: they are what the shop is about) and the pause. Readouts look like readouts, only buttons look like buttons.
    const shopFace = (
        <>
        {/* in this order: a green banknote, the coins with their rate right next to them; then, at the far edge, the number of
            things that can be bought now and the cart (plain digits in the color of the text) */}
        <span style={{ display: "inline-flex", alignItems: "center", gap: SP[1], minWidth: 0 }}>
            <CoinMark size={28} />
            <span style={{ display: "inline-flex", alignItems: "baseline", gap: 3 }}>
                <b style={{ fontSize: FS.lg, fontWeight: 700 }}>
                    {Math.floor(g.coins)}
                    {/* the notes of gained and spent coins come out of the number */}
                    <CoinFloat coins={g.coins} perMin={perMin} onGold />
                </b>
                <small style={{ fontSize: FS.xs, fontWeight: 500, opacity: 0.75, whiteSpace: "nowrap" }}>
                    {perMin >= 0 ? "+" : ""}
                    {perDay(perMin)}{tr("/day")}
                </small>
            </span>
        </span>
        <CartPing key={cartPings} ping={cartPings > 0}>
            {affordableCount ? <b style={{ fontSize: FS.md, fontWeight: 700 }}>{affordableCount}</b> : null}
            <CartIcon size={17} />
        </CartPing>
        </>
    );
    const paused = screen === "paused" || shopOpen;
    const catalogBtn = (
    <Btn small style={{ minWidth: 0, overflow: "hidden", ...(phone ? {} : { padding: `0 ${SP[3]}px`, height: "auto" }) }} aria-label={tr("Catalog")} onClick={() => openCatalog()}>
        {/* on a phone only the book and the count: the word does not fit (the label is for screen readers) */}
        <BookIcon /> {phone ? null : tr("Catalog") + " "}<span style={{ color: T.muted, fontWeight: 500 }}>{catalogCount}</span>
    </Btn>
    );
    const pauseBtn = (
    <IconBtn
        aria-label={tr(paused ? "Resume" : "Pause")}
        aria-pressed={paused}
        style={{ ...(phone ? {} : { height: "auto" }), ...(paused ? { background: T.lamp, color: T.lampInk, borderColor: "#ffc878" } : {}) }}
        onClick={() => (shopOpen ? setShopOpen(false) : setScreen(screen === "paused" ? "playing" : "paused"))}
    >
        {paused ? <PlayIcon /> : <PauseIcon />}
    </IconBtn>
    );
    const soundBtn = (
    <IconBtn aria-label={tr(muted ? "Sound is off: turn it on" : "Sound is on: turn it off")} aria-pressed={muted} style={phone ? undefined : { height: "auto" }} onClick={() => setMuted(!muted)}>
        <SpeakerIcon off={muted} />
    </IconBtn>
    );
    const miniBar = (
        <MiniBar>
            {/* the thin strip on top: the difficulty of this run */}
            <div
                aria-label={tr("Difficulty")}
                style={{
                    height: BAR.strip,
                    lineHeight: BAR.strip + "px",
                    margin: `-${SP[2]}px -${SP[3]}px ${SP[2]}px`,
                    padding: `0 ${SP[3]}px`,
                    fontSize: FS.xs,
                    fontWeight: 600,
                    textAlign: "left",
                    background: "rgba(0, 0, 0, 0.3)",
                    borderBottom: `1px solid ${T.line}`,
                    color: difficulty === "hard" ? T.alarm : difficulty === "easy" ? "#7fd39a" : T.muted,
                    display: "flex",
                    justifyContent: "space-between"
                }}
            >
                {bedtime ? (
                    <span title={tr("Nothing can be lost here. The tower grows by itself, and after about half an hour it goes to sleep.")} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        <span style={{ fontWeight: 700, color: "#a9b8e8" }}>{tr(BEDTIME_NAME)}</span>
                        <span style={{ color: T.muted, fontWeight: 400 }}>{" · " + tr("up to floor {0}", sim.floors - 1)}</span>
                    </span>
                ) : (
                <span title={tr("The difficulty, the stage (one for every height of the tower) and its goal: get through to the night, with the bar at 50% or more for two stars, 75% for three")} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {/* the difficulty first, in its own color, on a phone too */}
                    <span style={{ fontWeight: 700, color: difficulty === "hard" ? T.alarm : difficulty === "easy" ? "#7fd39a" : T.text }}>{tr(DIFFICULTIES[difficulty].name)}</span>
                    {" · "}
                    {stageName(hudDay)}
                    <span style={{ color: T.muted, fontWeight: 400 }}>/{WEEK_DAYS}{phone ? "" : " · " + tr("up to floor {0}", topFloorOf(hudDay))}</span>
                    {" · "}
                    <span style={{ color: T.lamp }}>{goalText(g.satisfaction)}</span>
                    {phone ? null : <span style={{ color: T.muted, fontWeight: 400 }}>{" · " + tr("tower ★{0}", g.stars)}</span>}
                </span>
                )}
                <span title={tr("The name and the version of the game")} style={{ color: T.muted, fontWeight: 400 }}>
                    {GAME_NAME} v{VERSION}
                </span>
            </div>
            {phone ? null : (
                /* a computer: on the left a column (the satisfaction over the send skill and the clock), on the right the buttons */
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: SP[4] }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: SP[2], flex: "1 1 auto", minWidth: 0 }}>
                        <LabeledMeter flash={satFlash} calm={satCalm} style={{ flex: "none", width: "100%" }}>
                            <span className="label">
                                <span>{tr("Satisfaction")}</span>
                                <span>{Math.round(g.satisfaction)}%</span>
                            </span>
                            <MeterFill pct={g.satisfaction} color={satColor} />
                        </LabeledMeter>
                        <MiniRow>
                            {barChips}
                            {clockH < 0 ? null : <GameClock hour={clockH} slim />}
                        </MiniRow>
                    </div>
                    <div style={{ display: "flex", alignItems: "stretch", gap: SP[2], flex: "none" }}>
                        {catalogBtn}
                        {pauseBtn}
                        {soundBtn}
                    </div>
                </div>
            )}
            {phone ? <MiniRow>
                <LabeledMeter flash={satFlash} calm={satCalm}>
                    <span className="label">
                        <span>{tr("Satisfaction")}</span>
                        <span>{Math.round(g.satisfaction)}%</span>
                    </span>
                    <MeterFill pct={g.satisfaction} color={satColor} />
                </LabeledMeter>
                {barChips}
                {clockH < 0 ? null : <GameClock hour={clockH} slim />}
            </MiniRow> : null}
            {/* a grid of fixed shares: the shop is wider than the catalog (it carries the coins and the cart), always the same shares whatever they say, and the pause */}
            {phone ? <MiniRow style={{ marginTop: SP[2], display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.7fr) auto auto" }}>
                {catalogBtn}
                {/* left: what it is (the shop, and how many things you can buy now, on the cart); right: what you pay with (the coins,
                    and under them how fast they come) */}
                {phone ? (
                <ShopBtn
                    small
                    style={{ minWidth: 0, justifyContent: "space-between", padding: `0 ${SP[3]}px` }}
                    ready={affordableCount > 0}
                    aria-label={tr("Shop")}
                    onClick={() => (phone ? setShopOpen(true) : shopRef.current?.scrollTo({ top: 0, behavior: "smooth" }))}
                >
                    {shopFace}
                </ShopBtn>
                ) : null}
                {pauseBtn}
                {soundBtn}
            </MiniRow> : null}
        </MiniBar>
    );
    const lesson = screen === "playing" && firstPlay.current ? coachText(sim, g, t, learned.current, isTouch()) : null;
    const hud = phone ? (
        <>
            {miniBar}
            {lesson ? <CoachStrip>{forTouch(tr(lesson))}</CoachStrip> : null}
            {shopOpen ? (
                <SwipeSheet
                    onClose={() => setShopOpen(false)}
                    title={tr("Shop")}
                    left={
                        <Display>
                            <CoinIcon size={20} gap={6} />
                            <span style={{ textBox: "trim-both cap alphabetic" } as React.CSSProperties}>{Math.floor(g.coins)}</span>
                            <CoinFloat coins={g.coins} perMin={perMin} />
                        </Display>
                    }
                    right={
                        <>
                            {labUnlocked ? (
                                <Btn small style={{ height: 30 }} onClick={() => setShowLab(v => !v)}>
                                    <FlaskIcon />
                                </Btn>
                            ) : null}
                            <IconBtn aria-label={tr("Close the shop")} style={{ width: 30, height: 30 }} onClick={() => setShopOpen(false)}>
                                <CloseIcon />
                            </IconBtn>
                        </>
                    }
                >
                    {labUnlocked && showLab ? <TestLab api={api} toast={toast} bought={g.bought} onLevel={labLevel} floors={sim.floors} onFloors={labSetFloors} onSurprise={labSurprise} onItems={() => showItems(true)} /> : null}
                    {shopList}
                </SwipeSheet>
            ) : null}
        </>
    ) : (
        <>
            {miniBar}
            <SidePanel ref={shopRef}>
                {/* the head of the shop, as on the phone: the coins, the title, the lab */}
                <div style={{ position: "sticky", top: -SP[3], zIndex: PANEL.head, margin: `-${SP[3]}px -${SP[3]}px ${SP[2]}px`, padding: `${SP[2]}px ${SP[3]}px`, background: "rgba(24, 27, 33, 0.99)", borderBottom: `1px solid ${T.line}`, borderRadius: `${R.lg}px ${R.lg}px 0 0` }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", minHeight: 32 }}>
                        <div />
                        <b style={{ fontSize: FS.lg, letterSpacing: "0.04em" }}>{tr("Shop")}</b>
                        <div />
                    </div>
                    {/* under the title: what the shop is paid with (the coins and how fast they come) and how many things can be bought now */}
                    <div
                        aria-label={tr("Coins")}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            minHeight: H.control,
                            marginTop: SP[1],
                            padding: `0 ${SP[3]}px`,
                            borderRadius: R.md,
                            border: `1px solid ${T.line}`,
                            background: "transparent",
                            color: T.lamp
                        }}
                    >
                        {shopFace}
                    </div>
                </div>
                {shopList}
                <Small style={{ marginTop: SP[3] }}>
                    {forTouch(tr("Click a broken car to call the engineer."))}
                    <br />
                    {tr("Delivered {0} · score {1} · stairs taken {2}", g.delivered, g.score, g.gaveUp)}
                    {g.delivered ? " · " + tr("average wait {0} s", avgWait.toFixed(0)) : ""}
                </Small>
                {lesson ? <Tip>{forTouch(tr(lesson))}</Tip> : firstPlay.current && t < 10 ? <Tip>{forTouch(tr(level.tip))}</Tip> : null}
            </SidePanel>
        </>
    );

    // the building stands in the middle until the shop appears (on a computer), then it slides aside
    const hudShown = screen === "playing" || screen === "paused" || screen === "night" || screen === "week" || (screen === "result" && !phone);
    return (
        <>
            <ShopFlag on={hudShown} />
            {hudShown ? hud : null}
            {/* development: the test lab is always open, to the left of the building (on a computer; on a phone it is in the shop) */}
            {labUnlocked && !phone && (screen === "playing" || screen === "paused") ? (
                <LabDock>
                    <TestLab api={api} toast={toast} bought={g.bought} onLevel={labLevel} floors={sim.floors} onFloors={labSetFloors} onSurprise={labSurprise} onItems={() => showItems(true)} />
                </LabDock>
            ) : null}
            {screen === "playing" && api.getSim().powerMs > 0 ? (
                <PowerDim>
                    <div>{forTouch(tr("⚡ Power cut: the cars stand still until you click the fuse box on the ground floor, by the stairs."))}</div>
                </PowerDim>
            ) : null}
            <AmbientLife active={live} isNight={isNightNow} floors={sim.floors} />
            <Toasts style={{ ["--roof-top" as string]: `calc(var(--app-h) * 0.95 - min(var(--app-h) * 0.95 - ${DESK_TOP}px, ${sim.floors * maxFloorPx(sim.floors) + 12}px) - 20px)` }}>
                {toasts.filter(x => heldId === null || x.id === heldId).map(x => (
                    <Toast
                        key={x.id}
                        tone={x.tone}
                        // a mouse holds it while it hovers over it, a finger while it presses it
                        onPointerEnter={e => e.pointerType === "mouse" && holdToast(x.id)}
                        onPointerLeave={() => heldToast.current === x.id && holdToast(null)}
                        onPointerDown={e => e.pointerType !== "mouse" && holdToast(x.id)}
                        onPointerUp={e => e.pointerType !== "mouse" && holdToast(null)}
                        onPointerCancel={() => holdToast(null)}
                        onContextMenu={e => e.preventDefault()}
                    >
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
                    onStart={() => openBriefing()}
                    onBedtime={() => openBriefing("easy", null, true)}
                    onCatalog={openCatalog}
                />
            ) : null}

            {screen === "paused" && !showFaces ? (
                <PausedScreen openedBy={resumeAfterAway.current ? "app" : "player"} onResume={() => setScreen("playing")} onRestart={() => (isBedtime() ? openBriefing("easy", null, true) : openBriefing())} onMenu={() => setScreen("menu")} />
            ) : null}

            {dusk && (screen === "playing" || screen === "asleep") ? <Dusk /> : null}
            {screen === "asleep" ? <AsleepScreen delivered={g.delivered} nights={nightsOf(t)} onMenu={() => setScreen("menu")} /> : null}

            {screen === "night" && night ? <NightScreen report={night.report} week={g.days || []} offer={night.offer} onNext={nextDay} /> : null}

            {screen === "week" ? (
                <WeekScreen
                    g={g}
                    progress={progress.current}
                    harder={harderOf(g.diff) ? tr(DIFFICULTIES[harderOf(g.diff) as Difficulty].name) : null}
                    onNextWeek={() => {
                        const next = harderOf(g.diff) || g.diff;
                        setDifficultyState(next);
                        progress.current.difficulty = next;
                        saveProgress(progress.current);
                        setSeedText("");
                        openBriefing(next, newSeed());
                    }}
                    onMenu={() => setScreen("menu")}
                />
            ) : null}

            {SHOW_SEED && screen !== "menu" ? (
                /* the developer version (or ?dev in the address): the number of this run, always in the lower right corner, over everything */
                <div
                    title={tr("The seed of this run: add ?seed=this number to the address to play it again")}
                    style={{ position: "fixed", right: 4, bottom: 4, zIndex: PAGE.devBadge, padding: "2px 6px", borderRadius: 4, font: "11px/1.4 monospace", color: "#fff", background: "rgba(0, 0, 0, 0.7)", pointerEvents: "none" }}
                >
                    #{run.current.plan.seed}
                </div>
            ) : null}

            {screen === "result" ? (
                <ResultScreen g={g} progress={progress.current} t={t} day={hudDay} onRetryDay={retryDay} onAgain={() => openBriefing(difficulty, newSeed())} onMenu={() => setScreen("menu")} />
            ) : null}

            {screen === "pick" ? (
                <PickScreen
                    offer={pickOffer}
                    floors={level.floors}
                    onPick={id => {
                        game.current.picks.push(id);
                        api.setPerks(perksFor(game.current.bought, game.current.picks));
                        rec("pick", id);
                        play("pickOk");
                        setScreen("playing");
                    }}
                />
            ) : null}

            {labUnlocked && items ? <ItemsOverlay onClose={() => showItems(false)} /> : null}
            {showFaces ? <CatalogOverlay progress={progress.current} onClose={closeCatalog} /> : null}
        </>
    );
};

export default Game;
