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
};

const Floor = ({ floorNumber, numberOfFloors, floorColor }: FloorProps) => {
    const { sim } = useContext(ShaftContext);
    const { setCreatingStickMan, automationIsOn } = useContext(
        BuildingContext
    );

    // people standing on this floor: waiting for a car or walking into it
    const onFloor = sim.passengers
        .filter(
            p =>
                p.from === floorNumber &&
                (p.state === "waiting" ||
                    p.state === "boarding" ||
                    p.state === "leaving")
        )
        .sort((a, b) => a.id - b.id);

    // hall buttons that are lit
    const waiting = onFloor.filter(p => p.state === "waiting");
    const waitingForCar = {
        up: waiting.some(p => passengerDirection(p) === "up"),
        down: waiting.some(p => passengerDirection(p) === "down")
    };

    return (
        <FloorStyled numberOfFloors={numberOfFloors} floorColor={floorColor}>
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
            <StickManSet
                data={onFloor.map(p => ({
                    id: p.id,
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
        </FloorStyled>
    );
};

export default Floor;
