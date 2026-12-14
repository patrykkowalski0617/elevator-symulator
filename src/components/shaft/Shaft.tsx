import React, { useContext } from "react";
import {
    ShaftStyled,
    Slabs,
    ShaftDoor,
    DoorLayer,
    DoorCell,
    Wall,
    Leaf,
    Lamp
} from "./ShaftStyled";
import { FloorStyled } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";
import { ShaftContext } from "../../context";
import Car from "../car/Car";

type ShaftProps = {
    numberOfCars: number;
    carWidth: string;
    numberOfFloors: number;
};

const Shaft = ({ numberOfCars, carWidth, numberOfFloors }: ShaftProps) => {
    const { sim } = useContext(ShaftContext);

    // behind everything: the floors run through the shaft with a dark recess
    // that is the empty shaft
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

    // in front of the cabin: the doors are part of the floor, they never move,
    // they only slide open when the cabin stands behind them
    const renderDoors = (carId: number) => {
        const car = sim.cars[carId];
        const cells: JSX.Element[] = [];
        for (let i = 0; i < numberOfFloors; i++) {
            const floorNumber = numberOfFloors - i - 1;
            const color = floorColor({ numberOfFloors, floorNumber });
            const open =
                !!car &&
                (car.phase === "opening" || car.phase === "open") &&
                Math.round(car.pos) === floorNumber;
            const lit = !!car && Math.abs(car.pos - floorNumber) < 0.5;
            cells.push(
                <DoorCell
                    key={i}
                    numberOfFloors={numberOfFloors}
                    floorColor={color}
                >
                    <Wall part="top" color={color} />
                    <Wall part="left" color={color} />
                    <Wall part="right" color={color} />
                    <Leaf left color={color} open={open} />
                    <Leaf color={color} open={open} />
                    <Lamp lit={lit} />
                </DoorCell>
            );
        }
        return cells;
    };

    const renderCars = () => {
        const arr: JSX.Element[] = [];
        for (let i = 0; i < numberOfCars; i++) {
            arr.push(
                <ShaftStyled key={i} carWidth={carWidth}>
                    <Slabs>{renderSlabs()}</Slabs>
                    <Car carId={i} numberOfFloors={numberOfFloors} />
                    <DoorLayer>{renderDoors(i)}</DoorLayer>
                </ShaftStyled>
            );
        }

        return arr;
    };

    return <>{renderCars()}</>;
};

export default Shaft;
