import React, { useContext } from "react";
import {
    FloorStyled,
    CarInfo,
    CarInfoItem,
    CreateBtn,
    Light
} from "./FloorStyled";
import { ShaftContext, BuildingContext } from "../../context";
import { passengerDirection, moodOf } from "../../simulation/engine";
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
    const { sim } = useContext(ShaftContext);
    const { setCreatingStickMan, automationIsOn } = useContext(
        BuildingContext
    );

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

    // hall buttons that are lit (both sides press the same buttons)
    const waiting = sim.passengers.filter(
        p => p.state === "waiting" && p.from === floorNumber
    );
    const waitingForCar = {
        up: waiting.some(p => passengerDirection(p) === "up"),
        down: waiting.some(p => passengerDirection(p) === "down")
    };

    return (
        <FloorStyled numberOfFloors={numberOfFloors} floorColor={floorColor}>
            {side === "left" ? (
                <CarInfo>
                    {!automationIsOn ? (
                        <CarInfoItem>
                            <CreateBtn
                                onClick={() => setCreatingStickMan(floorNumber)}
                            >
                                +
                            </CreateBtn>
                        </CarInfoItem>
                    ) : null}
                    <CarInfoItem>
                        <Light
                            waitingForCar={waitingForCar}
                            noCar={false}
                        ></Light>
                    </CarInfoItem>
                    <CarInfoItem>
                        <p>{floorNumber}</p>
                    </CarInfoItem>
                </CarInfo>
            ) : null}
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
