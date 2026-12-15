import { rec } from "../game/telemetry";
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
import {
    createSim,
    step,
    spawn,
    spawnLatecomer,
    prioritize,
    callEngineer,
    spawnSpecial,
    breakDown,
    startAlarm,
    Kind,
    poke,
    patienceLeft,
    PokeAction,
    resize,
    snapshot,
    holdDoors,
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
    prioritize: (floor: number) => boolean;
}

export const ShaftContext = createContext({} as IContextProps);

// things that never change between frames: components that only need these
// (people, floors) can skip re-rendering while the simulation ticks
export const ShaftActionsContext = createContext(
    {} as Pick<IContextProps, "spawnPassengers" | "pokePassenger">
);
export const CarCountContext = createContext(0);
export const GameApiContext = createContext({} as IGameApi);

const MAX_FRAME_MS = 100; // a stalled tab must not make cars teleport

const ShaftContextProvider = (props: { children: React.ReactNode }) => {
    const { numberOfFloors, numberOfCars, paused } = useContext(BuildingContext);
    const pausedRef = useRef(paused);
    pausedRef.current = paused;
    const simRef = useRef<Sim>(createSim(numberOfFloors, numberOfCars));
    const [sim, setSim] = useState<Sim>(() => snapshot(simRef.current));

    // floors / cars can be changed while the building is running
    useEffect(() => {
        resize(simRef.current, numberOfFloors, numberOfCars);
    }, [numberOfFloors, numberOfCars]);

    useEffect(() => {
        let frameId: number;
        let last = performance.now();
        const frame = (now: number) => {
            const dt = Math.min(now - last, MAX_FRAME_MS);
            last = now;
            if (!pausedRef.current) {
                step(simRef.current, dt);
                setSim(snapshot(simRef.current));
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
                setSim(snapshot(fresh));
            },
            setPerks: perks => {
                simRef.current.perks = { ...perks };
            },
            drainEvents: () => simRef.current.log.splice(0),
            // a click on a broken car calls the engineer; on a working one it holds the doors
            hold: carId => {
                const c = simRef.current.cars[carId];
                const broken = !!(c && c.oos);
                const ok = broken ? callEngineer(simRef.current, carId) : holdDoors(simRef.current, carId);
                rec(broken ? "engineer" : "hold", [carId, ok ? 1 : 0, c ? Math.round(c.pos * 10) / 10 : null]);
                return ok;
            },
            spawnVip: (from, to) => spawn(simRef.current, from, to, 1, true),
            spawnLate: () => spawnLatecomer(simRef.current),
            spawnSpecial: kind => spawnSpecial(simRef.current, kind),
            breakCar: () => breakDown(simRef.current),
            alarm: () => startAlarm(simRef.current),
            prioritize: floor => {
                const ok = prioritize(simRef.current, floor);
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
                    {props.children}
                </ShaftContext.Provider>
            </CarCountContext.Provider>
        </ShaftActionsContext.Provider>
        </GameApiContext.Provider>
    );
};

export default ShaftContextProvider;
