import React, { createContext, useState } from "react";
import { carW, fleet } from "../layout";

interface IContextProps {
    numberOfFloors: number;
    setNumberOfFloors: (n: number) => void;
    numberOfCars: number;
    setNnmberOfCars: (n: number) => void;
    carWidth: string;
    floorWidth: string;
    // the simulation stands still (menus, briefings, pause)
    paused: boolean;
    setPaused: (paused: boolean) => void;
    // what the player has bought in the shop (level of each upgrade): the
    // building shows it
    bought: { [upgradeId: string]: number };
    // the small building of the catalog: it plays its own scenes and ignores those of the game (and the other way round)
    isDemo: boolean;
    setBought: (bought: { [upgradeId: string]: number }) => void;
}

export const BuildingContext = createContext({} as IContextProps);

// floors and cars only set the first state: the catalog small building starts at its own size instead of jumping from the default one
const BuildingContextProvider = (props: { children: React.ReactNode; floors?: number; cars?: number; demo?: boolean }) => {
    const [numberOfFloors, setNumberOfFloors] = useState<number>(props.floors || 11);
    const [numberOfCars, setNnmberOfCars] = useState<number>(props.cars || 2);
    const [paused, setPaused] = useState<boolean>(false);
    const [bought, setBought] = useState<{ [upgradeId: string]: number }>({});

    if (!props.demo) {
        fleet.cars = numberOfCars; // before the first carW(): every shaft and rider of this render reads it
    }
    const carWidth: string = `${carW()}px`;
    const floorWidth: string = `calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    return (
        <BuildingContext.Provider
            value={{
                numberOfFloors,
                setNumberOfFloors,
                numberOfCars,
                setNnmberOfCars,
                carWidth,
                floorWidth,
                paused,
                setPaused,
                bought,
                isDemo: !!props.demo,
                setBought
            }}
        >
            {props.children}
        </BuildingContext.Provider>
    );
};

export default BuildingContextProvider;
