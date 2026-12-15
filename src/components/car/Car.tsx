import React, { useContext } from "react";
import { stampSay, sayZ } from "../stickman/sayOrder";
import { CarStyled, CarOverlay, RepairBar, OutOfService, Buzzer, ButtonPanel, Express } from "./CarStyled";
import { Above, MoodBubble, Say, Crown } from "../stickman/StickManStyled";
import { EXTRAS, useHeldSay } from "../stickman/StickMan";
import { CAR_PAD, SLOT } from "../../layout";
import { ShaftContext } from "../../context";
import { moodOf, cabinButtons, kidButtons, repairMs, REPAIR_WALK_MS } from "../../simulation/engine";
import StickManSet from "../stickman_set/StickManSet";

type CarProps = { numberOfFloors: number; carId: number };

// what a rider says or feels, drawn in front of the doors
const RiderSpeech = ({
    id,
    mood,
    place,
    vip
}: {
    id: number;
    mood: string;
    place: number;
    vip: boolean;
}) => {
    const talk = useHeldSay(mood, id);
    stampSay(id, talk);
    if (!talk && !EXTRAS[mood] && !vip) {
        return null;
    }
    return (
        <div
            style={{
                position: "absolute",
                bottom: 0,
                left: `calc(${CAR_PAD}px + ${SLOT}px * ${place})`,
                width: 10,
                height: 35
            }}
        >
            <Above>
                {EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
                {vip ? <Crown>👑</Crown> : null}
                {talk ? <Say>{talk}</Say> : null}
            </Above>
        </div>
    );
};

const Car = ({ numberOfFloors, carId }: CarProps) => {
    const { sim } = useContext(ShaftContext);
    const car = sim.cars[carId];
    if (!car) {
        return null;
    }

    const passengers = sim.passengers
        .filter(p => p.carId === carId && p.state === "riding")
        .sort((a, b) => (a.place || 0) - (b.place || 0));

    const pressed = cabinButtons(sim, carId);
    const pranked = kidButtons(sim, carId);
    const express = sim.perks.vipKey && passengers.length === 1 && passengers[0].vip;
    // what the sign on a broken car says
    const tech = sim.passengers.find(p => p.kind === "tech" && p.fixCar === carId);
    const sign = !car.tech
        ? car.called
            ? "ENGINEER CALLED"
            : "CLICK: CALL ENGINEER"
        : tech && tech.state === "repairing"
        ? "REPAIR IN PROGRESS"
        : "ENGINEER ON THE WAY";

    // 0..1 over three parts: the engineer arrives, climbs, repairs
    let repairV = 0;
    let repairColor = "#ffb347";
    if (car.oos) {
        const floor = Math.max(1, Math.round(car.pos));
        if (!car.called) {
            repairV = 0;
        } else if (!car.tech) {
            repairV = (1 - car.svcMs / Math.max(1, car.svcTotal)) / 3;
            repairColor = "#6aa7ff";
        } else if (tech && tech.state === "repairing") {
            repairV = (2 + Math.max(0, 1 - tech.timer / (REPAIR_WALK_MS + repairMs(sim)))) / 3;
            repairColor = "#5cc47a";
        } else {
            repairV = (1 + Math.min(1, (tech ? tech.stairPos : 0) / floor)) / 3;
            repairColor = "#6ac4e0";
        }
    }

    return (
        <>
        <CarStyled
            numberOfFloors={numberOfFloors}
            style={{
                transform: `translateY(-${car.pos * 100}%)`
            }}
        >
            <ButtonPanel title="Floor buttons" prank={pranked.length > 0}>
                {Array.from({ length: Math.ceil(numberOfFloors / 3) * 3 }, (_, n) => {
                    // the highest floors on top, three to a row
                    const row = Math.ceil(numberOfFloors / 3) - 1 - Math.floor(n / 3);
                    const floor = row * 3 + (n % 3);
                    return (
                        <i
                            key={n}
                            style={
                                pranked.includes(floor)
                                    ? ({ "--d": `${pranked.indexOf(floor) * 0.3}s` } as React.CSSProperties)
                                    : undefined
                            }
                            className={
                                floor >= numberOfFloors
                                    ? "none"
                                    : pranked.includes(floor)
                                    ? "on kid"
                                    : pressed.includes(floor)
                                    ? "on"
                                    : ""
                            }
                        />
                    );
                })}
            </ButtonPanel>
            {express ? <Express>VIP EXPRESS</Express> : null}
            {car.buzz > 0 ? <Buzzer title="Overload" /> : null}
            {passengers.length ? (
                <StickManSet
                    data={passengers.map(p => ({
                        id: p.id,
                        vip: p.vip,
                        kind: p.kind,
                        mood: moodOf(sim, p),
                        lifeState: "in-car",
                        destination: p.to,
                        carId,
                        placeInCar: p.place
                    }))}
                />
            ) : null}
        </CarStyled>
            <CarOverlay
                z={Math.max(car.oos ? 11 : 3, ...passengers.map(p => sayZ(p.id)))}
                numberOfFloors={numberOfFloors}
                // the overlay is 4px taller than a floor: do not let that add up with the floor number
                style={{ transform: `translateY(calc(${-car.pos} * (100% - 4px)))` }}
            >
                {/* the whole sign of a broken car is in front of the doors and the people */}
                {car.oos ? <RepairBar v={repairV} color={repairColor} waiting={!car.called} /> : null}
                {car.oos && passengers.length === 0 ? (
                    <OutOfService>
                        <span>{sign}</span>
                    </OutOfService>
                ) : null}
                {passengers.map(p => (
                    <RiderSpeech
                        key={p.id}
                        id={p.id}
                        mood={moodOf(sim, p)}
                        place={p.place || 0}
                        vip={p.vip}
                    />
                ))}
            </CarOverlay>
        </>
    );
};

export default Car;
