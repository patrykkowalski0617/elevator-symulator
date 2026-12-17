import React, { useContext, useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { CAR_CALL_EVENT, CAR_HERE_EVENT } from "../../game/uievents";
import { stampSay, sayZ } from "../stickman/sayOrder";
import { CarSlot, CarStyled, CarOverlay, RepairBar, OutOfService, Buzzer, ButtonPanel, Express, ExpressTag, SpeedMarks, DoorMarks } from "./CarStyled";
import { Above, MoodBubble, Say, Crown } from "../stickman/StickManStyled";
import { EXTRAS, useHeldSay } from "../stickman/StickMan";
import { CAR_PAD, slot } from "../../layout";
import { BuildingContext, ShaftContext } from "../../context";
import { isDown, expressLineOf, serviceCarId, moodOf, cabinButtons, kidButtons, repairMs, REPAIR_WALK_MS } from "../../simulation/engine";
import StickManSet from "../stickman_set/StickManSet";
import { Burst, useRise } from "../floor/Burst";

type CarProps = { numberOfFloors: number; carId: number };

// "a car is already here": a send to a floor where this car stands lights it up yellow, so the player sees the mistake, not a fault
const hereGlow = keyframes`
    0% { opacity: 0; }
    15%, 55% { opacity: 1; }
    35%, 75% { opacity: 0.45; }
    100% { opacity: 0; }
`;
// the smell of the smelly guest: green clouds drift in the car and thin out as it goes
const drift = keyframes`
    from { transform: translate(0, 0) scale(1); }
    to { transform: translate(3px, -4px) scale(1.25); }
`;
const Stink = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 5;
    background: radial-gradient(circle at 30% 65%, rgba(140, 200, 60, 0.75) 0 18%, transparent 46%), radial-gradient(circle at 68% 40%, rgba(120, 185, 50, 0.7) 0 20%, transparent 50%), radial-gradient(circle at 45% 25%, rgba(160, 210, 70, 0.55) 0 14%, transparent 42%);
    animation: ${drift} 1.6s ease-in-out infinite alternate;
`;
const HereGlow = styled.div`
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    border: 3px solid #ffd23f;
    border-radius: 3px;
    background: rgba(255, 210, 63, 0.22);
    box-shadow: 0 0 12px 4px rgba(255, 210, 63, 0.75);
    pointer-events: none;
    z-index: 6;
    animation: ${hereGlow} 1.4s ease-out both;
`;
// counts the events of one kind that name this car (each new one restarts its flash)
const useCarEvent = (name: string, carId: number) => {
    const [n, setN] = useState(0);
    useEffect(() => {
        const on = (e: Event) => {
            if ((e as CustomEvent).detail?.car === carId) {
                setN(k => k + 1);
            }
        };
        window.addEventListener(name, on);
        return () => window.removeEventListener(name, on);
    }, [name, carId]);
    return n;
};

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
                left: `calc(${CAR_PAD}px + ${slot()}px * ${place})`,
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
    const expressLine = expressLineOf(sim, carId);
    const isExpressCar = expressLine > 0;
    // a flash of light when this car gets a new look: the express band or a faster drive
    const { bought } = useContext(BuildingContext);
    const doors = bought.doors || 0;
    // every new look flashes where the new thing is: the band on top, the chevrons below, the bars at the doors
    const expressFlash = useRise(isExpressCar ? 1 + (expressLine === 2 ? sim.perks.express2 : sim.perks.express) : 0);
    const speedFlash = useRise(sim.perks.speed);
    const doorsFlash = useRise(doors);
    const hereFlash = useCarEvent(CAR_HERE_EVENT, carId);
    const callFlash = useCarEvent(CAR_CALL_EVENT, carId);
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
    // taken out of service, but still finishing its last trip: not broken yet
    const down = isDown(sim, car);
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
    if (down) {
        const floor = Math.max(1, Math.round(car.pos));
        if (!car.called) {
            repairV = 0;
        } else if (!car.tech) {
            // a first stretch is filled at once, so that the click is seen
            repairV = 0.08 + (0.92 * (1 - car.svcMs / Math.max(1, car.svcTotal))) / 3;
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
        <CarSlot
            numberOfFloors={numberOfFloors}
            style={{
                transform: `translateY(-${car.pos * 100}%)`
            }}
        >
        <CarStyled numberOfFloors={numberOfFloors}>
            {hereFlash > 0 ? <HereGlow key={hereFlash} /> : null}
            {car.stinkMs > 0 ? <Stink style={{ opacity: Math.min(1, car.stinkMs / 3500) }} /> : null}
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
            {doors > 0 ? (
                <DoorMarks title="Faster door operators">
                    {"▮".repeat(doors)}
                    {doorsFlash > 0 ? <Burst key={doorsFlash} /> : null}
                </DoorMarks>
            ) : null}
            {sim.perks.speed > 0 ? (
                <SpeedMarks title="High-speed drives">
                    {"›".repeat(sim.perks.speed)}
                    {speedFlash > 0 ? <Burst key={speedFlash} /> : null}
                </SpeedMarks>
            ) : null}
            {expressFlash > 0 ? (
                <div style={{ position: "absolute", left: "50%", top: 4, width: 0, height: 0, pointerEvents: "none" }}>
                    <Burst key={expressFlash} />
                </div>
            ) : null}
            {car.oos && !car.asleep && !down ? <ExpressTag style={{ background: "#e0a020", color: "#222", top: "auto", bottom: 0 }}>LAST TRIP</ExpressTag> : null}
            {carId === serviceCarId(sim) && !car.oos ? <ExpressTag style={{ background: "#f2b705", color: "#222" }}>SERVICE</ExpressTag> : null}
            {express ? <Express>VIP EXPRESS</Express> : null}
            {car.buzz > 0 ? <Buzzer title="Overload" /> : null}
            {passengers.length ? (
                <StickManSet
                    data={passengers.map(p => ({
                        id: p.id,
                        vip: p.vip,
                        kind: p.kind,
                        bags: p.bags,
                        paint: p.paint,
                        parcel: p.parcel,
                        late: p.late,
                        look: p.cleaner ? "cleaner" : p.parcel ? "courier" : p.quarrelled ? "quarrel" + p.quarrelRole : p.hop ? "hop" : p.party ? "party" : p.role || undefined,
                        mood: moodOf(sim, p),
                        lifeState: "in-car",
                        destination: p.to,
                        carId,
                        placeInCar: p.place
                    }))}
                />
            ) : null}
        </CarStyled>
        </CarSlot>
            <CarOverlay
                z={Math.max(down ? 11 : 3, ...passengers.map(p => sayZ(p.id)))}
                numberOfFloors={numberOfFloors}
                // the overlay is 4px taller than a floor: do not let that add up with the floor number
                style={{ transform: `translateY(calc(${-car.pos} * (100% - 4px)))` }}
            >
                {/* the whole sign of a broken car is in front of the doors and the people */}
                {down ? <RepairBar v={repairV} color={repairColor} waiting={!car.called} /> : null}
                {down ? (
                    <OutOfService>
                        <span>{sign}</span>
                    </OutOfService>
                ) : null}
                {/* over the striped sign, not under it */}
                {callFlash > 0 ? <Burst key={"call" + callFlash} tone="blue" /> : null}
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
