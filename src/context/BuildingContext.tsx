import React, { createContext, useState } from "react";

interface IContextProps {
    numberOfFloors: number;
    setNumberOfFloors: (n: number) => void;
    numberOfCars: number;
    setNnmberOfCars: (n: number) => void;
    automotion: boolean;
    setAutomotion: (b: boolean) => void;
    creatingStickMan: number | null;
    setCreatingStickMan: (floorNumber: number | null) => void;
    carWidth: string;
    floorWidth: string;
    automationIsOn: boolean;
    setAutomationIsOn: (automationIsOn: boolean) => void;
    // how many groups of people call a car per minute in automation mode
    crowd: number;
    setCrowd: (crowd: number) => void;
}

export const BuildingContext = createContext({} as IContextProps);

const BuildingContextProvider = (props: { children: React.ReactNode }) => {
    const [numberOfFloors, setNumberOfFloors] = useState<number>(11);
    const [numberOfCars, setNnmberOfCars] = useState<number>(2);
    const [automotion, setAutomotion] = useState<boolean>(false);
    const [creatingStickMan, setCreatingStickMan] = useState<number | null>(
        null
    );
    const [automationIsOn, setAutomationIsOn] = useState<boolean>(false);
    const [crowd, setCrowd] = useState<number>(8);

    const carWidth: string = "64px";
    const floorWidth: string = `calc((100% - ${carWidth} * ${numberOfCars}) / 2)`;

    return (
        <BuildingContext.Provider
            value={{
                numberOfFloors,
                setNumberOfFloors,
                numberOfCars,
                setNnmberOfCars,
                automotion,
                setAutomotion,
                creatingStickMan,
                setCreatingStickMan,
                carWidth,
                floorWidth,
                automationIsOn,
                setAutomationIsOn,
                crowd,
                setCrowd
            }}
        >
            {props.children}
        </BuildingContext.Provider>
    );
};

export default BuildingContextProvider;
