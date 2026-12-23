import { play } from "../game/sound";
import { CAR_HERE_EVENT, LAB_TOAST_EVENT, SKILL_WAIT_EVENT } from "../game/uievents";
import { rec as realRec } from "../game/telemetry";
import { unstable_batchedUpdates } from "react-dom";
import React, {
    createContext,
    useContext,
    useEffect,
    useCallback,
    useMemo,
    useRef,
    useState
} from "react";
import { BuildingContext } from "./BuildingContext";
import { runEvent, spawnTourGroup } from "../game/runevents";
import {
    createSim,
    step,
    spawn,
    spawnLatecomer,
    prioritize,
    carStandingAt,
    callEngineer,
    spawnSpecial,
    powerReady,
    breakDown,
    startAlarm,
    Kind,
    poke,
    patienceLeft,
    PokeAction,
    resize,
    snapshot,
    Perks,
    Sim,
    SimEvent
} from "../simulation/engine";

interface IContextProps {
    // read-only picture of the simulation, refreshed every frame
    sim: Sim;
    // put people on a floor; returns how many of them fit
    spawnPassengers: (data: {
        floorNumber: number;
        destination: number;
        howMany: number;
    }) => number;
    // the user clicked / lifted / dropped somebody
    pokePassenger: (id: number, action: PokeAction) => void;
}

// what the game needs: the live simulation itself, not a per-frame copy
export interface IGameApi {
    getSim: () => Sim;
    // start a clean building for a level
    resetSim: (opts: {
        floors: number;
        cars: number;
        patienceScale: number;
        perks: Perks;
        collect: boolean;
    }) => void;
    setPerks: (perks: Perks) => void;
    drainEvents: () => SimEvent[];
    hold: (carId: number) => boolean;
    spawnVip: (from: number, to: number) => number;
    spawnLate: () => boolean;
    spawnSpecial: (kind: Kind) => boolean;
    breakCar: () => number | null;
    alarm: () => void;
    // the test lab: make any guest or event appear right now; returns a message
    lab: (what: string) => string;
    prioritize: (floor: number) => boolean;
}

export const ShaftContext = createContext({} as IContextProps);

// things that never change between frames: components that only need these
// (people, floors) can skip re-rendering while the simulation ticks
export const ShaftActionsContext = createContext(
    {} as Pick<IContextProps, "spawnPassengers" | "pokePassenger">
);
export const CarCountContext = createContext(0);
// the same simulation, but refreshed only a few times a second: for what moves slowly (the clock, the sky, the weather, the roof), so that
// those do not render again with every frame of the cars
export const ShaftSlowContext = createContext({} as Sim);
const SLOW_MS = 250;
// The picture of the building is refreshed about 30 times a second at most (the cars glide between two refreshes: see --draw-ms in CarStyled), and
// less often when drawing it is slow: twice as long as one drawing takes, so that the page always has time left for everything else.
const MIN_REFRESH_MS = 33;
const MAX_REFRESH_MS = 120;
export const GameApiContext = createContext({} as IGameApi);

const MAX_FRAME_MS = 100; // a stalled tab must not make cars teleport

const ShaftContextProvider = (props: { children: React.ReactNode; demo?: boolean }) => {
    // a demo (the catalog's small building) never writes to the play log
    const rec: typeof realRec = props.demo ? () => undefined : realRec;
    const { numberOfFloors, numberOfCars, paused } = useContext(BuildingContext);
    const pausedRef = useRef(paused);
    pausedRef.current = paused;
    const simRef = useRef<Sim>(createSim(numberOfFloors, numberOfCars));
    const [sim, setSim] = useState<Sim>(() => snapshot(simRef.current));
    const [slow, setSlow] = useState<Sim>(sim);

    // floors / cars can be changed while the building is running
    useEffect(() => {
        resize(simRef.current, numberOfFloors, numberOfCars);
    }, [numberOfFloors, numberOfCars]);

    useEffect(() => {
        let frameId: number;
        let last = performance.now();
        let lastDraw = 0;
        let lastSlow = 0;
        let shown = 0;
        // The frame watch: when the page cannot keep up (the average time between two frames stays over 36 ms for 3 s, a short while after the start),
        // the decorations that only move for the eye are stopped (index.css, html[data-lite]). It stays so until the page is loaded again.
        const born = performance.now();
        let rafPrev = born;
        let gapAvg = 16;
        let slowSince = 0;
        let lite = false;
        // the cost of drawing the building (a moving average): a heavy building (many people, many cars) is drawn less often than every frame,
        // the simulation itself still runs on every frame, so the game keeps its speed and does not freeze while it paints
        let cost = 0;
        const frame = (now: number) => {
            const dt = Math.max(0, Math.min(now - last, MAX_FRAME_MS));
            last = now;
            if (!props.demo && !lite) {
                const gap = now - rafPrev;
                if (gap < 250) {
                    gapAvg = gapAvg * 0.97 + gap * 0.03;
                }
                if (now - born > 10000 && gapAvg > 36) {
                    slowSince = slowSince || now;
                    if (now - slowSince > 3000) {
                        lite = true;
                        document.documentElement.setAttribute("data-lite", "1");
                    }
                } else {
                    slowSince = 0;
                }
            }
            rafPrev = now;
            if (!pausedRef.current) {
                step(simRef.current, dt);
                const every = Math.min(MAX_REFRESH_MS, Math.max(MIN_REFRESH_MS, cost * 2));
                // 4 ms of slack: a frame that comes a hair early is not skipped (that would make 33 ms into 50)
                if (now - lastDraw >= every - 4) {
                    if (!props.demo && Math.abs(every - shown) > 4) {
                        shown = every;
                        document.documentElement.style.setProperty("--draw-ms", `${Math.round(every * 1.25)}ms`);
                    }
                    lastDraw = now;
                    const snap = snapshot(simRef.current);
                    const slowDue = now - lastSlow >= SLOW_MS;
                    const t0 = performance.now();
                    unstable_batchedUpdates(() => {
                        setSim(snap);
                        if (slowDue) {
                            lastSlow = now;
                            setSlow(snap);
                        }
                    });
                    cost = cost * 0.8 + (performance.now() - t0) * 0.2;
                }
            }
            frameId = requestAnimationFrame(frame);
        };
        frameId = requestAnimationFrame(frame);

        return () => cancelAnimationFrame(frameId);
    }, []);

    const spawnPassengers = useCallback(({
        floorNumber,
        destination,
        howMany
    }: {
        floorNumber: number;
        destination: number;
        howMany: number;
    }) => spawn(simRef.current, floorNumber, destination, howMany), []);

    const pokePassenger = useCallback((id: number, action: PokeAction) => {
        const sim = simRef.current;
        const p = sim.passengers.find(q => q.id === id);
        const before = p ? Math.round(patienceLeft(p, sim) * 100) / 100 : 0;
        const mood = poke(sim, id, action);
        if (p && (action !== "click" || p.state === "waiting")) {
            play(action === "click" ? "cheer" : action === "lift" ? "lift" : "drop");
        }
        if (p && (action !== "click" || p.state === "waiting")) {
            rec("poke", [action, p.id, p.from, p.kind, before, p.cheers, mood]);
        }
    }, []);

    const actions = useMemo(() => ({ spawnPassengers, pokePassenger }), [
        spawnPassengers,
        pokePassenger
    ]);

    const gameApi = useMemo<IGameApi>(
        () => ({
            getSim: () => simRef.current,
            resetSim: ({ floors, cars, patienceScale, perks, collect }) => {
                const fresh = createSim(floors, cars);
                fresh.patienceScale = patienceScale;
                fresh.perks = { ...perks };
                fresh.collect = collect;
                simRef.current = fresh;
                const snap = snapshot(fresh);
                setSim(snap);
                setSlow(snap);
            },
            setPerks: perks => {
                simRef.current.perks = { ...perks };
            },
            drainEvents: () => simRef.current.log.splice(0),
            // a click on a broken car calls the engineer; a working one does nothing
            hold: carId => {
                const c = simRef.current.cars[carId];
                const broken = !!(c && c.oos);
                if (!broken) {
                    return false;
                }
                const ok = callEngineer(simRef.current, carId);
                if (ok) {
                    play("engineer");
                }
                rec("engineer", [carId, ok ? 1 : 0, c ? Math.round(c.pos * 10) / 10 : null]);
                return ok;
            },
            spawnVip: (from, to) => spawn(simRef.current, from, to, 1, true),
            spawnLate: () => spawnLatecomer(simRef.current),
            spawnSpecial: kind => spawnSpecial(simRef.current, kind),
            breakCar: () => breakDown(simRef.current),
            alarm: () => startAlarm(simRef.current),
            lab: what => {
                const sim = simRef.current;
                const top = Math.max(1, sim.floors - 1);
                const far = () => 1 + Math.floor(Math.random() * top);
                rec("lab", what);
                switch (what) {
                    case "guest":
                        return spawn(sim, 0, far(), 1) ? "A guest is on the ground floor." : "Not now.";
                    case "vip":
                        return spawn(sim, 0, far(), 1, true) ? "A VIP is on the ground floor." : "Not now.";
                    case "late":
                        return spawnLatecomer(sim)
                            ? "A latecomer is sprinting for an open car."
                            : "No car stands open right now. Try when one opens its doors.";
                    case "wheelchair":
                    case "stroller":
                    case "cart":
                    case "kid":
                        return spawn(sim, 0, far(), 1, false, what as Kind)
                            ? `A ${what} guest is on the ground floor.`
                            : "Not now.";
                    case "overload": {
                        // as in the game: a full car (four) and a fifth who tries to squeeze in anyway (in the game it is a chance of one in two,
                        // the lab makes it certain, so that there is something to see)
                        const n = spawn(sim, 0, far(), 5);
                        if (n >= 5) {
                            sim.passengers[sim.passengers.length - 1].eager = true;
                        }
                        return n ? "Five people want the same car: watch the fifth." : "Not now.";
                    }
                    case "rush": {
                        // as in the game: a rush hour is not a crowd that drops in at once, it is guests who come more often, one by one, to the lobby
                        // (in the evening rush) and go up
                        for (let i = 0; i < 10; i++) {
                            window.setTimeout(() => {
                                const s = simRef.current;
                                spawn(s, 0, 1 + Math.floor(Math.random() * Math.max(1, s.floors - 1)), 1);
                            }, i * 900);
                        }
                        return "Rush hour: guests keep arriving, one after another.";
                    }
                    case "breakdown": {
                        const id = breakDown(sim, true);
                        return id === null
                            ? "Needs two cars, and no other breakdown or alarm going on."
                            : `Car ${id + 1} is broken. Click its shaft to call the engineer.`;
                    }
                    case "tech": {
                        // the engineer: a broken car (the lab breaks one if none is) and him on his way to it
                        let id = sim.cars.findIndex(c => c.oos && !c.asleep);
                        if (id < 0) {
                            const b = breakDown(sim, true);
                            if (b === null) {
                                return "Needs two cars, and no other breakdown or alarm going on.";
                            }
                            id = b;
                        }
                        return callEngineer(sim, id) ? `Car ${id + 1} is broken: the engineer is on his way.` : "Not now.";
                    }
                    case "alarm":
                        startAlarm(sim);
                        return "Fire alarm!";
                    case "elder":
                        return spawn(sim, 0, far(), 1, false, "elder") ? "An elderly resident is in the lobby." : "Not now.";
                    case "santa":
                        return spawn(sim, 0, far(), 1, false, "santa") ? "Santa Claus is in the lobby." : "Not now.";
                    case "tour":
                        return spawnTourGroup(sim, Math.random) ? "A apartment showing: the agent and three buyers are waiting." : "Not now.";
                    case "moving":
                    case "tenants":
                    case "party":
                    case "delegation":
                    case "heat": {
                        const res = runEvent(sim, what, Math.random);
                        return res ? res.text : "Not now.";
                    }
                    case "power": {
                        // as in the game: the power goes while a car is on the move with people inside (see powerReady). The lab makes the occasion:
                        // a guest who wants to go up, and the cut comes the moment a car is moving with riders.
                        if (powerReady(sim)) {
                            const res = runEvent(sim, "power", Math.random);
                            return res ? res.text : "Not now.";
                        }
                        spawn(sim, 0, far(), 2);
                        const wait = (left: number) => {
                            const s = simRef.current;
                            if (powerReady(s)) {
                                const res = runEvent(s, "power", Math.random);
                                if (res) {
                                    window.dispatchEvent(new CustomEvent(LAB_TOAST_EVENT, { detail: { text: res.text, tone: res.tone } }));
                                }
                            } else if (left > 0) {
                                window.setTimeout(() => wait(left - 1), 200);
                            }
                        };
                        wait(300);
                        return "Two guests are on their way up: the power goes as soon as a car is moving with them inside.";
                    }
                    default:
                        return "";
                }
            },
            prioritize: floor => {
                const ok = prioritize(simRef.current, floor);
                const here = ok ? -1 : carStandingAt(simRef.current, floor);
                if (here >= 0 && !simRef.current.priority && simRef.current.priorityCd <= 0) {
                    window.dispatchEvent(new CustomEvent(CAR_HERE_EVENT, { detail: { car: here } })); // a car is already here: show it
                } else if (!ok && (simRef.current.priorityCd > 0 || simRef.current.priority)) {
                    window.dispatchEvent(new CustomEvent(SKILL_WAIT_EVENT)); // already used or still recharging: tell the player
                }
                play(ok ? "send" : "deny");
                rec("send", [floor, ok ? 1 : 0]);
                return ok;
            }
        }),
        []
    );

    return (
        <GameApiContext.Provider value={gameApi}>
        <ShaftActionsContext.Provider value={actions}>
            <CarCountContext.Provider value={sim.cars.length}>
                <ShaftContext.Provider
                    value={{ sim, spawnPassengers, pokePassenger }}
                >
                    <ShaftSlowContext.Provider value={slow}>{props.children}</ShaftSlowContext.Provider>
                </ShaftContext.Provider>
            </CarCountContext.Provider>
        </ShaftActionsContext.Provider>
        </GameApiContext.Provider>
    );
};

export default ShaftContextProvider;
