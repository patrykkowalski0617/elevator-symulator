import React, { useContext } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import { moodOf } from "../../simulation/engine";
import StickManSet from "../stickman_set/StickManSet";
import Floor from "../floor/Floor";
import { FloorStyled } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";
import { FloorWrapper } from "./FloorsStackStyled";

type FloorsProps = {
    role: string;
    floorWidth: string;
};

const Floors = ({ role, floorWidth }: FloorsProps) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const { sim } = useContext(ShaftContext);

    const renderFloors = () => {
        const arr = [];
        if (role === "enter-floor") {
            for (let i = 0; i < numberOfFloors; i++) {
                arr.push(
                    <Floor
                        key={i}
                        floorNumber={numberOfFloors - i - 1}
                        numberOfFloors={numberOfFloors}
                        floorColor={floorColor({
                            numberOfFloors,
                            floorNumber: numberOfFloors - i - 1
                        })}
                    ></Floor>
                );
            }
        } else if (role === "exit-floor") {
            for (let i = 0; i < numberOfFloors; i++) {
                arr.push(
                    <FloorStyled
                        key={i}
                        numberOfFloors={numberOfFloors}
                        floorColor={floorColor({
                            numberOfFloors,
                            floorNumber: numberOfFloors - i - 1
                        })}
                    >
                        <StickManSet
                            data={sim.passengers
                                .filter(
                                    p =>
                                        p.state === "exiting" &&
                                        p.to === numberOfFloors - i - 1
                                )
                                .map(p => ({
                                    id: p.id,
                                    mood: moodOf(sim, p),
                                    lifeState: "exiting",
                                    destination: p.to,
                                    carId: p.carId,
                                    placeInCar: p.place
                                }))}
                        />
                    </FloorStyled>
                );
            }
        }

        return arr;
    };

    return (
        <FloorWrapper floorWidth={floorWidth}>{renderFloors()}</FloorWrapper>
    );
};

export default Floors;
