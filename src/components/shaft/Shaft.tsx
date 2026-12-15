import React, { useContext } from "react";
import {
    ShaftStyled,
    Slabs,
    ShaftDoor,
    DoorLayer,
    DoorCell,
    Wall,
    Leaf,
    Lamp,
    ExpressMark
} from "./ShaftStyled";
import { FloorStyled } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";
import { ShaftContext, BuildingContext, GameApiContext } from "../../context";
import Car from "../car/Car";
import { expressCarId, expressStops } from "../../simulation/engine";

type ShaftProps = {
    numberOfCars: number;
    carWidth: string;
    numberOfFloors: number;
};

// behind everything: the floors run through the shaft with a dark recess
// that is the empty shaft. Never changes while the cars drive.
const SlabStack = React.memo(({ numberOfFloors }: { numberOfFloors: number }) => {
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
    return <>{slabs}</>;
});

// in front of the cabin: the doors are part of the floor, they never move,
// they only slide open when the cabin stands behind them. Drawn again only
// when the door or its lamp changes.
const DoorRow = React.memo(
    ({
        numberOfFloors,
        floorNumber,
        open,
        lit,
        fast,
        express
    }: {
        numberOfFloors: number;
        floorNumber: number;
        open: boolean;
        lit: boolean;
        fast: number;
        express: 0 | 1 | 2; // 1: the express car stops here, 2: it skips this floor
    }) => {
        const color = floorColor({ numberOfFloors, floorNumber });
        return (
            <DoorCell numberOfFloors={numberOfFloors} floorColor={color}>
                <Wall part="top" color={color} />
                <Wall part="left" color={color} />
                <Wall part="right" color={color} />
                <Leaf left color={color} open={open} fast={fast} />
                <Leaf color={color} open={open} fast={fast} />
                <Lamp lit={lit} />
                {express ? <ExpressMark skip={express === 2} /> : null}
            </DoorCell>
        );
    }
);

const Shaft = ({ numberOfCars, carWidth, numberOfFloors }: ShaftProps) => {
    const { sim } = useContext(ShaftContext);
    const { gameIsOn, bought } = useContext(BuildingContext);
    const fast = gameIsOn ? bought.doors || 0 : 0;
    const api = useContext(GameApiContext);

    const renderDoors = (carId: number) => {
        const car = sim.cars[carId];
        const cells: JSX.Element[] = [];
        const isExpress = carId === expressCarId(sim);
        for (let i = 0; i < numberOfFloors; i++) {
            const floorNumber = numberOfFloors - i - 1;
            const open =
                !!car &&
                (car.phase === "opening" || car.phase === "open") &&
                Math.round(car.pos) === floorNumber;
            const lit = !!car && Math.abs(car.pos - floorNumber) < 0.5;
            cells.push(
                <DoorRow
                    key={i}
                    numberOfFloors={numberOfFloors}
                    floorNumber={floorNumber}
                    open={open}
                    lit={lit}
                    fast={fast}
                    express={isExpress ? (expressStops(sim, floorNumber) ? 1 : 2) : 0}
                />
            );
        }
        return cells;
    };

    const renderCars = () => {
        const arr: JSX.Element[] = [];
        for (let i = 0; i < numberOfCars; i++) {
            arr.push(
                <ShaftStyled
                    key={i}
                    carWidth={carWidth}
                    onClick={gameIsOn ? () => api.hold(i) : undefined}
                    style={{
                        cursor: gameIsOn ? "pointer" : undefined,
                        boxShadow:
                            sim.cars[i] && sim.cars[i].hold > 0
                                ? "0 0 0 2px #ffb347, 0 0 14px 2px rgba(255,179,71,0.7)"
                                : undefined
                    }}
                >
                    <Slabs>
                        <SlabStack numberOfFloors={numberOfFloors} />
                    </Slabs>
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
