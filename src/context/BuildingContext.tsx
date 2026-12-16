import React, { createContext, useState } from "react";
import { CAR_W } from "../layout";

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
    setBought: (bought: { [upgradeId: string]: number }) => void;
}

export const BuildingContext = createContext({} as IContextProps);

const BuildingContextProvider = (props: { children: React.ReactNode }) => {
    const [numberOfFloors, setNumberOfFloors] = useState<number>(11);
    const [numberOfCars, setNnmberOfCars] = useState<number>(2);
    const [paused, setPaused] = useState<boolean>(false);
    const [bought, setBought] = useState<{ [upgradeId: string]: number }>({});

    const carWidth: string = `${CAR_W}px`;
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
                setBought
            }}
        >
            {props.children}
        </BuildingContext.Provider>
    );
};

export default BuildingContextProvider;
