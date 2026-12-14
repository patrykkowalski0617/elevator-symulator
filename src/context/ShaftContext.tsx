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
    Sim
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

export const ShaftContext = createContext({} as IContextProps);

// things that never change between frames: components that only need these
// (people, floors) can skip re-rendering while the simulation ticks
export const ShaftActionsContext = createContext(
    {} as Pick<IContextProps, "spawnPassengers" | "pokePassenger">
);
export const CarCountContext = createContext(0);

const MAX_FRAME_MS = 100; // a stalled tab must not make cars teleport

const ShaftContextProvider = (props: { children: React.ReactNode }) => {
    const { numberOfFloors, numberOfCars } = useContext(BuildingContext);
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
            step(simRef.current, dt);
            setSim(snapshot(simRef.current));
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

    return (
        <ShaftActionsContext.Provider value={actions}>
            <CarCountContext.Provider value={sim.cars.length}>
                <ShaftContext.Provider
                    value={{ sim, spawnPassengers, pokePassenger }}
                >
                    {props.children}
                </ShaftContext.Provider>
            </CarCountContext.Provider>
        </ShaftActionsContext.Provider>
    );
};

export default ShaftContextProvider;
