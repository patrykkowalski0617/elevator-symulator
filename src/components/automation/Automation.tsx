import React, { useContext, useEffect } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import { AutomationWrapper, Button } from "./AutomationStyled";

// inclusive on both ends
const randomInt = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

const MIN_DELAY_MS = 4000;
const MAX_DELAY_MS = 10000;

const Automation: React.FC = () => {
    const { numberOfFloors, automationIsOn, setAutomationIsOn } = useContext(
        BuildingContext
    );
    const { spawnPassengers } = useContext(ShaftContext);

    // keep the newest spawn function without restarting the timer
    const spawnRef = React.useRef(spawnPassengers);
    spawnRef.current = spawnPassengers;

    useEffect(() => {
        if (!automationIsOn) {
            return;
        }
        let timeoutId: number;

        const newArrival = () => {
            // about a third of the traffic goes through the ground floor
            let floorNumber = randomInt(0, numberOfFloors - 1);
            let destination = randomInt(0, numberOfFloors - 1);
            const lobby = Math.random();
            if (lobby < 0.2) {
                floorNumber = 0;
            } else if (lobby < 0.35) {
                destination = 0;
            }
            if (destination === floorNumber) {
                destination = (floorNumber + randomInt(1, numberOfFloors - 1)) % numberOfFloors;
            }
            const howMany = Math.random() < 0.6 ? 1 : randomInt(2, 3);
            spawnRef.current({ floorNumber, destination, howMany });
        };

        const schedule = () => {
            timeoutId = window.setTimeout(() => {
                newArrival();
                schedule();
            }, randomInt(MIN_DELAY_MS, MAX_DELAY_MS));
        };

        newArrival();
        schedule();

        return () => window.clearTimeout(timeoutId);
    }, [automationIsOn, numberOfFloors]);

    return (
        <AutomationWrapper>
            <Button onClick={() => setAutomationIsOn(!automationIsOn)}>
                Automation is {automationIsOn ? "ON" : "OFF"}
            </Button>
        </AutomationWrapper>
    );
};

export default Automation;
