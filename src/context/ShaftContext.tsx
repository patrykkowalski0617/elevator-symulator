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
    poke,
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
        poke(simRef.current, id, action);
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
            hold: carId => holdDoors(simRef.current, carId),
            spawnVip: (from, to) => spawn(simRef.current, from, to, 1, true)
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
