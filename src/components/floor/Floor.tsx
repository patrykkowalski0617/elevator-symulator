import React, { useContext } from "react";
import {
    FloorStyled,
    CarInfo,
    CarInfoItem,
    CreateBtn,
    CallPanel,
    CallArrow,
    FloorNumber,
    Flight
} from "./FloorStyled";
import { ShaftActionsContext, BuildingContext } from "../../context";
import { floorNumberColor } from "../../style_mixin";
import StickManSet from "../stickman_set/StickManSet";

export type PersonItem = {
    id: number;
    side: "left" | "right";
    floor: number;
    frac?: number;
    vip?: boolean;
    patience?: number;
    cheers?: number;
    cheerReady?: boolean;
    mood: string;
    lifeState: string;
    destination: number;
    carId: number | null;
    placeInCar: number | null;
};

// everything one floor has to draw, built once per frame by FloorsStack
export type FloorView = {
    onFloor: PersonItem[];
    exiting: PersonItem[];
    onStairs: PersonItem[];
    lit: { up: boolean; down: boolean };
};

type FloorProps = {
    floorNumber: number;
    numberOfFloors: number;
    floorColor: string;
    // the lobby left or right of the shafts; people use both
    side?: "left" | "right";
    view: FloorView;
};

const Floor = ({
    floorNumber,
    numberOfFloors,
    floorColor,
    side = "left",
    view
}: FloorProps) => {
    const { spawnPassengers } = useContext(ShaftActionsContext);
    const { automationIsOn, gameIsOn } = useContext(BuildingContext);
    const { onFloor, exiting, onStairs, lit } = view;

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
                    {floorNumber < numberOfFloors - 1 ? (
                        <Flight
                            flip={floorNumber % 2 === 1}
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                        >
                            <path
                                d="M0 100 L14 100 L14 86 L29 86 L29 71 L43 71 L43 57 L57 57 L57 43 L71 43 L71 29 L86 29 L86 14 L100 14 L100 0"
                                fill="none"
                                stroke="rgba(0,0,0,0.38)"
                                strokeWidth="3"
                                vectorEffect="non-scaling-stroke"
                            />
                            <line
                                x1="0"
                                y1="82"
                                x2="100"
                                y2="-4"
                                stroke="rgba(255,255,255,0.18)"
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                            />
                        </Flight>
                    ) : null}
                    {!automationIsOn && !gameIsOn ? (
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
                data={onFloor}
            />
            <StickManSet
                data={onStairs}
            />
            <StickManSet
                data={exiting}
            />
        </FloorStyled>
    );
};

export default React.memo(Floor);
