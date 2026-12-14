import React, { useContext } from "react";
import { CarStyled } from "./CarStyled";
import { ShaftContext } from "../../context";
import { moodOf } from "../../simulation/engine";
import StickManSet from "../stickman_set/StickManSet";

type CarProps = { numberOfFloors: number; carId: number };

const Car = ({ numberOfFloors, carId }: CarProps) => {
    const { sim } = useContext(ShaftContext);
    const car = sim.cars[carId];
    if (!car) {
        return null;
    }

    const passengers = sim.passengers
        .filter(p => p.carId === carId && p.state === "riding")
        .sort((a, b) => (a.place || 0) - (b.place || 0));

    return (
        <CarStyled
            numberOfFloors={numberOfFloors}
            style={{
                transform: `translateY(-${car.pos * 100}%)`
            }}
        >
            {passengers.length ? (
                <StickManSet
                    data={passengers.map(p => ({
                        id: p.id,
                        vip: p.vip,
                        mood: moodOf(sim, p),
                        lifeState: "in-car",
                        destination: p.to,
                        carId,
                        placeInCar: p.place
                    }))}
                />
            ) : null}
        </CarStyled>
    );
};

export default Car;
