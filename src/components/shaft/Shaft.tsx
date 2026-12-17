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
    ExpressMark,
    DemandBar,
    ExpressLabel
} from "./ShaftStyled";
import { FloorStyled } from "../floor/FloorStyled";
import { floorColor } from "../../style_mixin";
import { ShaftContext, BuildingContext, GameApiContext } from "../../context";
import Car from "../car/Car";
import { Burst, useRise } from "../floor/Burst";
import { DOOR_TOP } from "../cabin";
import { CAR_CALL_EVENT } from "../../game/uievents";
import { expressLineOf, expressStops, expressDemand, toggleExpressStop } from "../../simulation/engine";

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
        express,
        demand,
        turbo,
        flash,
        expressFlash
    }: {
        numberOfFloors: number;
        floorNumber: number;
        open: boolean;
        lit: boolean;
        fast: number;
        express: 0 | 1 | 2; // 1: the express car stops here, 2: it skips this floor
        demand: number; // the express car: people who would ride it to or from here
        turbo: boolean; // express level 2: it also runs faster
        flash: number; // faster door operators were just bought: every door flashes
        expressFlash: number; // the express car is new or better: every EXPRESS plate flashes and glows
    }) => {
        const color = floorColor({ numberOfFloors, floorNumber });
        return (
            <DoorCell
                numberOfFloors={numberOfFloors}
                floorColor={color}
                data-stop={express && floorNumber > 0 ? floorNumber : undefined}
                style={express && floorNumber > 0 ? { cursor: "pointer" } : undefined}
            >
                <Wall part="top" color={color} />
                <Wall part="left" color={color} />
                <Wall part="right" color={color} />
                <Leaf data-glow left color={color} open={open} fast={fast} />
                <Leaf data-glow color={color} open={open} fast={fast} />
                <Lamp lit={lit} />
                {flash > 0 ? (
                    <div style={{ position: "absolute", left: "50%", top: "11%", width: 0, height: 0, pointerEvents: "none" }}>
                        <Burst key={flash} glow="[data-glow]" />
                    </div>
                ) : null}
                {express ? <ExpressMark skip={express === 2} /> : null}
                {express ? (
                    <ExpressLabel data-xglow turbo={turbo}>
                        {turbo ? "»EXPRESS»" : "EXPRESS"}
                    </ExpressLabel>
                ) : null}
                {express && expressFlash > 0 ? (
                    <div style={{ position: "absolute", left: "50%", top: `calc(${DOOR_TOP} + 5px)`, width: 0, height: 0, pointerEvents: "none" }}>
                        <Burst key={expressFlash} glow="[data-xglow]" />
                    </div>
                ) : null}
                {express ? <DemandBar level={Math.min(8, demand)} hot={demand >= 4} title={`${demand} people would ride the express car to or from this floor`} /> : null}
            </DoorCell>
        );
    }
);

const Shaft = ({ numberOfCars, carWidth, numberOfFloors }: ShaftProps) => {
    const { sim } = useContext(ShaftContext);
    const { bought } = useContext(BuildingContext);
    const fast = bought.doors || 0;
    const api = useContext(GameApiContext);
    // a new car: a flash of light in its shaft, down by the lobby
    const newCar = useRise(numberOfCars);
    // faster door operators: the new trim is on every door of every floor, so every door flashes
    const doorsFlash = useRise(fast);
    // the express car (each line) is new or has a new level: all its plates flash
    const hasLine = (line: number) => sim.cars.some((_, i) => expressLineOf(sim, i) === line);
    const expressFlash1 = useRise(hasLine(1) ? 1 + sim.perks.express : 0);
    const expressFlash2 = useRise(hasLine(2) ? 1 + sim.perks.express2 : 0);

    const renderDoors = (carId: number) => {
        const car = sim.cars[carId];
        const cells: JSX.Element[] = [];
        const line = expressLineOf(sim, carId);
        const isExpress = line > 0;
        const demand = isExpress ? expressDemand(sim, line) : [];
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
                    express={isExpress ? (expressStops(sim, floorNumber, line) ? 1 : 2) : 0}
                    demand={isExpress ? demand[floorNumber] : 0}
                    flash={doorsFlash}
                    expressFlash={line === 1 ? expressFlash1 : line === 2 ? expressFlash2 : 0}
                    turbo={line === 1 ? sim.perks.express >= 2 : line === 2 && sim.perks.express2 >= 2}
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
                    onClick={(e: React.MouseEvent) => {
                        const live = api.getSim();
                        const door = (e.target as HTMLElement).closest("[data-stop]");
                        if (live.cars[i] && live.cars[i].oos && !live.cars[i].asleep) {
                            // a broken car (also the express one, whose doors are
                            // in front of it): call the engineer
                            // the flash only when the click changes something: the first one, that calls the engineer
                            const calling = !live.cars[i].called;
                            api.hold(i);
                            if (calling) {
                                window.dispatchEvent(new CustomEvent(CAR_CALL_EVENT, { detail: { car: i } }));
                            }
                        } else if (door && expressLineOf(live, i) > 0) {
                            // the doors of the express car: switch that stop on or off
                            toggleExpressStop(live, Number(door.getAttribute("data-stop")), expressLineOf(live, i));
                        }
                    }}
                    style={{ cursor: sim.cars[i] && sim.cars[i].oos && !sim.cars[i].asleep ? "pointer" : undefined }}
                >
                    <Slabs>
                        <SlabStack numberOfFloors={numberOfFloors} />
                    </Slabs>
                    <Car carId={i} numberOfFloors={numberOfFloors} />
                    <DoorLayer>{renderDoors(i)}</DoorLayer>
                    {newCar > 0 && i === numberOfCars - 1 ? (
                        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 70, pointerEvents: "none" }}>
                            <Burst key={newCar} glow="[data-glow]" />
                        </div>
                    ) : null}
                </ShaftStyled>
            );
        }

        return arr;
    };

    return <>{renderCars()}</>;
};

export default Shaft;
