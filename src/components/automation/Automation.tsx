import React, { useContext, useEffect, useRef, useState } from "react";
import { BuildingContext, ShaftActionsContext, GameApiContext } from "../../context";
import { Hud, Title, Small, Btn, Row, Bar, Sheet } from "../game/GameStyled";
import { Control, Tips } from "./AutomationStyled";
import { maxCarsForScreen, usePhone } from "../../screen";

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

/**
 * The sandbox: build any building you like, let people appear on their own
 * (automation) or add them by hand, and poke them to see how they feel.
 * On a computer it is a panel next to the building, on a phone a bar at the
 * bottom with the settings in a sheet. In the game mode it is not there.
 */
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
    const { spawnLate } = useContext(GameApiContext);
    const phone = usePhone();
    const [sheet, setSheet] = useState(false);

    // the timer below always reads the newest values, so moving a slider
    // takes effect at once without restarting anything
    const latest = useRef({ spawnPassengers, spawnLate, numberOfFloors, crowd });
    latest.current = { spawnPassengers, spawnLate, numberOfFloors, crowd };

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
            // now and then somebody sprints for a car that stands open
            if (Math.random() < TICK_MS / 20000) {
                latest.current.spawnLate();
            }
        }, TICK_MS);

        return () => window.clearInterval(intervalId);
    }, [automationIsOn]);

    if (gameIsOn) {
        return null;
    }

    const controls = (
        <>
            <Control>
                <span>Floors</span>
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
                <span>Cars</span>
                <input
                    type="range"
                    min={MIN_CARS}
                    max={Math.min(MAX_CARS, maxCarsForScreen())}
                    value={numberOfCars}
                    onChange={e => setNnmberOfCars(Number(e.target.value))}
                />
                <output>{numberOfCars}</output>
            </Control>
            <Control>
                <span>Crowd</span>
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
    );

    const tips = (
        <Tips>
            <li>The + on a floor adds a person (while automation is off).</li>
            <li>Click a person to say hi. Press and drag to pick them up.</li>
            <li>Watch their faces: they get bored, angry, or give up and take the stairs.</li>
        </Tips>
    );

    const automationButton = (
        <Btn
            small
            primary={automationIsOn}
            onClick={() => setAutomationIsOn(!automationIsOn)}
        >
            Automation {automationIsOn ? "ON" : "OFF"}
        </Btn>
    );

    // phone: a bar at the bottom, the settings slide up over it
    if (phone) {
        return (
            <>
                <Bar>
                    {automationButton}
                    <span style={{ flex: 1 }} />
                    <Btn small onClick={() => setSheet(true)}>
                        ⚙ Settings
                    </Btn>
                </Bar>
                {sheet ? (
                    <Sheet>
                        <Row>
                            <Title style={{ margin: 0 }}>Sandbox</Title>
                            <Btn small onClick={() => setSheet(false)}>
                                Close
                            </Btn>
                        </Row>
                        {controls}
                        {tips}
                        <Btn
                            primary
                            style={{ width: "100%", marginTop: 12 }}
                            onClick={() => setGameIsOn(true)}
                        >
                            Play the game
                        </Btn>
                    </Sheet>
                ) : null}
            </>
        );
    }

    return (
        <Hud>
            <Title>
                <span>Sandbox</span>
                <Small>build and watch</Small>
            </Title>
            <Row>
                <Small>People appear on their own</Small>
                {automationButton}
            </Row>
            {controls}
            {tips}
            <Btn
                primary
                style={{ width: "100%", marginTop: 10 }}
                onClick={() => setGameIsOn(true)}
            >
                Play the game
            </Btn>
        </Hud>
    );
};

export default Automation;
