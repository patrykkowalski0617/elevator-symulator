import React from "react";
import { ShaftStyled, Slabs, ShaftDoor } from "./ShaftStyled";
import { FloorStyled } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";
import Car from "../car/Car";

type ShaftProps = {
    numberOfCars: number;
    carWidth: string;
    numberOfFloors: number;
};

const Shaft = ({ numberOfCars, carWidth, numberOfFloors }: ShaftProps) => {
    // the floor itself runs through the shaft, so people stepping towards
    // the car always stand on something; the car travels in front of it
    const renderSlabs = () => {
        const slabs: JSX.Element[] = [];
        for (let i = 0; i < numberOfFloors; i++) {
            const floorNumber = numberOfFloors - i - 1;
            slabs.push(
                <FloorStyled
                    key={i}
                    numberOfFloors={numberOfFloors}
                    floorColor={floorColor({ numberOfFloors, floorNumber })}
                >
                    <ShaftDoor />
                </FloorStyled>
            );
        }
        return slabs;
    };

    const renderCars = () => {
        const arr: JSX.Element[] = [];
        for (let i = 0; i < numberOfCars; i++) {
            arr.push(
                <ShaftStyled key={i} carWidth={carWidth}>
                    <Slabs>{renderSlabs()}</Slabs>
                    <Car carId={i} numberOfFloors={numberOfFloors} />
                </ShaftStyled>
            );
        }

        return arr;
    };

    return <>{renderCars()}</>;
};

export default Shaft;
