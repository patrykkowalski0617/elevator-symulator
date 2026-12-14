import React, { useContext } from "react";
import {
    FloorStyled,
    CarInfo,
    CarInfoItem,
    CreateBtn,
    CallPanel,
    CallArrow,
    FloorNumber
} from "./FloorStyled";
import { ShaftContext, BuildingContext } from "../../context";
import { passengerDirection, moodOf, isCalling } from "../../simulation/engine";
import { floorNumberColor } from "../../style_mixin";
import StickManSet from "../stickman_set/StickManSet";

type FloorProps = {
    floorNumber: number;
    numberOfFloors: number;
    floorColor: string;
    // the lobby left or right of the shafts; people use both
    side?: "left" | "right";
};

const Floor = ({
    floorNumber,
    numberOfFloors,
    floorColor,
    side = "left"
}: FloorProps) => {
    const { sim, spawnPassengers } = useContext(ShaftContext);
    const { automationIsOn } = useContext(BuildingContext);

    // people standing on this side of the floor: waiting for a car,
    // walking into it or walking off to the stairs
    const onFloor = sim.passengers
        .filter(
            p =>
                p.from === floorNumber &&
                p.side === side &&
                (p.state === "waiting" ||
                    p.state === "boarding" ||
                    p.state === "leaving")
        )
        .sort((a, b) => a.id - b.id);

    // people who have just left a car and walk away on this side
    const exiting = sim.passengers.filter(
        p =>
            p.state === "exiting" &&
            p.to === floorNumber &&
            p.exitSide === side
    );

    // call buttons light up only for people who already stand and wait
    // (not for those who are still walking in)
    const calling = sim.passengers.filter(
        p => isCalling(p) && p.from === floorNumber
    );
    const lit = {
        up: calling.some(p => passengerDirection(p) === "up"),
        down: calling.some(p => passengerDirection(p) === "down")
    };

    // the plus adds one person who wants to go to a random other floor
    const addPerson = () => {
        let destination = Math.floor(Math.random() * (numberOfFloors - 1));
        if (destination >= floorNumber) {
            destination++;
        }
        spawnPassengers({ floorNumber, destination, howMany: 1 });
    };

    return (
        <FloorStyled numberOfFloors={numberOfFloors} floorColor={floorColor}>
            {side === "right" ? (
                <FloorNumber
                    numberOfFloors={numberOfFloors}
                    color={floorNumberColor({ numberOfFloors, floorNumber })}
                >
                    {floorNumber}
                </FloorNumber>
            ) : (
                <>
                    {!automationIsOn ? (
                        <CarInfo>
                            <CarInfoItem>
                                <CreateBtn onClick={addPerson}>+</CreateBtn>
                            </CarInfoItem>
                        </CarInfo>
                    ) : null}
                    <CallPanel>
                        <CallArrow dir="up" lit={lit.up} />
                        <CallArrow dir="down" lit={lit.down} />
                    </CallPanel>
                </>
            )}
            <StickManSet
                data={onFloor.map(p => ({
                    id: p.id,
                    side,
                    mood: moodOf(sim, p),
                    lifeState:
                        p.state === "boarding"
                            ? "get-into-car"
                            : p.state === "leaving"
                            ? "give-up"
                            : "wait-for-car",
                    destination: p.to,
                    carId: p.carId,
                    placeInCar: p.place
                }))}
            />
            <StickManSet
                data={exiting.map(p => ({
                    id: p.id,
                    side,
                    mood: moodOf(sim, p),
                    lifeState: "exiting",
                    destination: p.to,
                    carId: p.carId,
                    placeInCar: p.place
                }))}
            />
        </FloorStyled>
    );
};

export default Floor;
