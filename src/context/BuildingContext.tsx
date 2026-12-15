import React, { createContext, useState } from "react";
import { CAR_W } from "../layout";

interface IContextProps {
    numberOfFloors: number;
    setNumberOfFloors: (n: number) => void;
    numberOfCars: number;
    setNnmberOfCars: (n: number) => void;
    automotion: boolean;
    setAutomotion: (b: boolean) => void;
    carWidth: string;
    floorWidth: string;
    automationIsOn: boolean;
    setAutomationIsOn: (automationIsOn: boolean) => void;
    // how many groups of people call a car per minute in automation mode
    crowd: number;
    setCrowd: (crowd: number) => void;
    // game mode: levels, score, shop (the sandbox keeps working as before)
    gameIsOn: boolean;
    setGameIsOn: (on: boolean) => void;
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
    const [automotion, setAutomotion] = useState<boolean>(false);
    const [automationIsOn, setAutomationIsOn] = useState<boolean>(false);
    const [crowd, setCrowd] = useState<number>(8);
    const [gameIsOn, setGameIsOn] = useState<boolean>(false);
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
                automotion,
                setAutomotion,
                carWidth,
                floorWidth,
                automationIsOn,
                setAutomationIsOn,
                crowd,
                setCrowd,
                gameIsOn,
                setGameIsOn,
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
