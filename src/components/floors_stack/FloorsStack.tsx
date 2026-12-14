import React, { useContext } from "react";
import { BuildingContext } from "../../context";
import Floor from "../floor/Floor";
import { floorColor } from "../../style_mixin";
import { FloorWrapper } from "./FloorsStackStyled";

type FloorsProps = {
    // lobby on the left or on the right of the shafts
    side: "left" | "right";
    floorWidth: string;
};

const Floors = ({ side, floorWidth }: FloorsProps) => {
    const { numberOfFloors } = useContext(BuildingContext);

    const floors = [];
    for (let i = 0; i < numberOfFloors; i++) {
        const floorNumber = numberOfFloors - i - 1;
        floors.push(
            <Floor
                key={i}
                side={side}
                floorNumber={floorNumber}
                numberOfFloors={numberOfFloors}
                floorColor={floorColor({ numberOfFloors, floorNumber })}
            ></Floor>
        );
    }

    return <FloorWrapper floorWidth={floorWidth}>{floors}</FloorWrapper>;
};

export default Floors;
