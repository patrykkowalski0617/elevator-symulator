import React, { useContext, useEffect, useRef } from "react";
import { BuildingContext, ShaftActionsContext } from "../../context";
import { AutomationWrapper, Button, Control } from "./AutomationStyled";

// inclusive on both ends
const randomInt = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

const TICK_MS = 250;

export const MIN_FLOORS = 4;
export const MAX_FLOORS = 16;
export const MIN_CARS = 1;
export const MAX_CARS = 6;
export const MIN_CROWD = 1;
export const MAX_CROWD = 40;

const Automation: React.FC = () => {
    const {
        numberOfFloors,
        setNumberOfFloors,
        numberOfCars,
        setNnmberOfCars,
        automationIsOn,
        setAutomationIsOn,
        crowd,
        setCrowd,
        gameIsOn,
        setGameIsOn
    } = useContext(BuildingContext);
    const { spawnPassengers } = useContext(ShaftActionsContext);

    // the timer below always reads the newest values, so moving a slider
    // takes effect at once without restarting anything
    const latest = useRef({ spawnPassengers, numberOfFloors, crowd });
    latest.current = { spawnPassengers, numberOfFloors, crowd };

    useEffect(() => {
        if (!automationIsOn) {
            return;
        }

        const newArrival = () => {
            const { numberOfFloors: floors, spawnPassengers: spawn } = latest.current;
            let floorNumber = randomInt(0, floors - 1);
            let destination = randomInt(0, floors - 1);
            // about a third of the traffic goes through the ground floor
            const lobby = Math.random();
            if (lobby < 0.2) {
                floorNumber = 0;
            } else if (lobby < 0.35) {
                destination = 0;
            }
            if (destination === floorNumber) {
                destination =
                    (floorNumber + randomInt(1, floors - 1)) % floors;
            }
            const howMany = Math.random() < 0.6 ? 1 : randomInt(2, 3);
            spawn({ floorNumber, destination, howMany });
        };

        newArrival();
        // random arrivals: each tick a group shows up with probability
        // crowd / minute, so the rhythm is irregular but averages out
        const intervalId = window.setInterval(() => {
            const perTick = (latest.current.crowd / 60000) * TICK_MS;
            if (Math.random() < perTick) {
                newArrival();
            }
        }, TICK_MS);

        return () => window.clearInterval(intervalId);
    }, [automationIsOn]);

    return (
        <AutomationWrapper>
            <Button
                onClick={() => {
                    setGameIsOn(false);
                    setAutomationIsOn(!automationIsOn);
                }}
            >
                Automation is {automationIsOn ? "ON" : "OFF"}
            </Button>
            <Button onClick={() => setGameIsOn(!gameIsOn)}>
                Game is {gameIsOn ? "ON" : "OFF"}
            </Button>
            {gameIsOn ? null : (
                <>
            <Control>
                Floors
                <input
                    type="range"
                    min={MIN_FLOORS}
                    max={MAX_FLOORS}
                    value={numberOfFloors}
                    onChange={e => setNumberOfFloors(Number(e.target.value))}
                />
                <output>{numberOfFloors}</output>
            </Control>
            <Control>
                Cars
                <input
                    type="range"
                    min={MIN_CARS}
                    max={MAX_CARS}
                    value={numberOfCars}
                    onChange={e => setNnmberOfCars(Number(e.target.value))}
                />
                <output>{numberOfCars}</output>
            </Control>
            <Control>
                Crowd
                <input
                    type="range"
                    min={MIN_CROWD}
                    max={MAX_CROWD}
                    value={crowd}
                    onChange={e => setCrowd(Number(e.target.value))}
                />
                <output>{crowd}/min</output>
            </Control>
                </>
            )}
        </AutomationWrapper>
    );
};

export default Automation;
