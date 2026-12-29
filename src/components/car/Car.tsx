import React, { useContext, useEffect, useState } from "react";
import styled from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { CAR_CALL_EVENT, CAR_HERE_EVENT } from "../../game/uievents";
import { stampSay, sayZ, sayEdge } from "../stickman/sayOrder";
import { rowOf, depthOf } from "./cabinRows";
import { CallCard } from "./CallCard";
import { CarSlot, CarStyled, CabLight, CarOverlay, RepairBar, OutOfService, Buzzer, ButtonPanel, Express, ExpressTag, SpeedMarks } from "./CarStyled";
import { Above, MoodBubble, Say } from "../stickman/StickManStyled";
import { EXTRAS, useHeldSay } from "../stickman/StickMan";
import { heldMood, mimicKey } from "../../game/mimics";
import { CAR_PAD, slot } from "../../layout";
import { BuildingContext, ShaftContext } from "../../context";
import { isDown, expressLineOf, serviceCarId, moodOf, cabinButtons, kidButtons, repairMs, REPAIR_WALK_MS } from "../../simulation/engine";
import { jokeLine } from "../../game/jokes";
import { quarrelLine } from "../../game/quarrels";
import StickManSet from "../stickman_set/StickManSet";
import { Burst, useRise } from "../floor/Burst";
import { BUILDING, CABIN } from "../../layers";
import { t } from "../../i18n";
import { EggSpeech } from "../egg/EggSpeech";
import { eggTalker } from "../../game/easteregg";

type CarProps = { numberOfFloors: number; carId: number };

// "a car is already here": a send to a floor where this car stands lights it up yellow, so the player sees the mistake, not a fault
const hereGlow = keyframes`
    0% { opacity: 0; }
    15%, 55% { opacity: 1; }
    35%, 75% { opacity: 0.45; }
    100% { opacity: 0; }
`;
// the smell of the smelly guest: soft green clouds grow in from the floor of the car, drift, and thin out (the faces stay above them)
const smellIn = keyframes`
    0% { opacity: 0; transform: translateY(8px) scale(0.2); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
`;
const drift = keyframes`
    from { transform: translate(0, 0) scale(1); }
    to { transform: translate(2px, -3px) scale(1.12); }
`;
const Stink = styled.div`
    position: absolute;
    left: 2px;
    right: 2px;
    top: 6px;
    bottom: 4px;
    pointer-events: none;
    z-index: ${CABIN.smell};
    i {
        position: absolute;
        display: block;
        border-radius: 50%;
        /* gas, not a ball: dense in the middle, fading to nothing before the edge */
        background: radial-gradient(circle, rgba(170, 215, 90, 0.7) 0%, rgba(135, 190, 65, 0.45) 40%, rgba(115, 170, 50, 0.15) 66%, rgba(115, 170, 50, 0) 80%);
        filter: blur(3px);
        animation: ${smellIn} 0.9s ease-out both, ${drift} 1.8s ease-in-out 0.9s infinite alternate;
    }
    i:nth-child(1) { width: 55%; height: 42%; left: 4%; bottom: 0; }
    i:nth-child(2) { width: 50%; height: 40%; right: 2%; bottom: 14%; animation-delay: 0.25s, 1.15s; }
    i:nth-child(3) { width: 42%; height: 34%; left: 22%; top: 18%; animation-delay: 0.5s, 1.4s; }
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
    z-index: ${CABIN.glow};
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
    carId,
    kind,
    mood: feels,
    line,
    place
}: {
    id: number;
    carId: number;
    kind?: string;
    mood: string;
    line?: string; // a joke that goes on in the cabin
    place: number;
}) => {
    // (the words go with the face, and the face may still be finishing a yawn)
    const { isDemo } = useContext(BuildingContext);
    const mood = heldMood(mimicKey(id, !!isDemo), feels, performance.now());
    const held = useHeldSay(mood, id, kind);
    const talk = stampSay(id, line || held, false, { mood: line ? "talking" : mood, kind }, `car${carId}`);
    if (!talk && !EXTRAS[mood]) {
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
            <Above style={{ marginBottom: 4 }}>
                {EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
                {talk ? <Say data-say={id} style={sayEdge(id)}>{t(talk)}</Say> : null}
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
    // every new look flashes where the new thing is: the band on top, the chevrons below
    const expressFlash = useRise(isExpressCar ? 1 + (expressLine === 2 ? sim.perks.express2 : sim.perks.express) : 0);
    const speedFlash = useRise(sim.perks.speed);
    const serviceFlash = useRise(carId === serviceCarId(sim) ? sim.perks.service : 0);
    const hereFlash = useCarEvent(CAR_HERE_EVENT, carId);
    const callFlash = useCarEvent(CAR_CALL_EVENT, carId);
    // the call whose card has faded away already
    const [callShown, setCallShown] = useState(0);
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
    // the phone of the engineer rings now: the green card lies over the sign (CallCard.tsx)
    // (also on its last trip: a car that is going out of service can be called already, and the ring is heard at once)
    const calling = car.oos && !car.asleep && callFlash > 0 && callShown !== callFlash;
    const sign = !car.tech
        ? car.called
            ? t("ENGINEER CALLED")
            : t("CLICK: CALL ENGINEER")
        : tech && tech.state === "repairing"
        ? t("REPAIR IN PROGRESS")
        : t("ENGINEER ON THE WAY");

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
            data-glow
            numberOfFloors={numberOfFloors}
            style={{
                transform: `translateY(-${car.pos * 100}%)`
            }}
        >
        <CarStyled numberOfFloors={numberOfFloors}>
            <CabLight />
            {hereFlash > 0 ? <HereGlow key={hereFlash} /> : null}
            {car.stinkMs > 0 ? <Stink style={{ opacity: Math.min(1, car.stinkMs / 3500) }}><i /><i /><i /></Stink> : null}
            <ButtonPanel title={t("Floor buttons")} prank={pranked.length > 0}>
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
            {sim.perks.speed > 0 ? (
                <SpeedMarks title={t("High-speed drives")}>
                    {"›".repeat(sim.perks.speed)}
                    {speedFlash > 0 ? <Burst key={speedFlash} glow="<[data-glow]" /> : null}
                </SpeedMarks>
            ) : null}
            {expressFlash > 0 ? (
                <div style={{ position: "absolute", left: "50%", top: 4, width: 0, height: 0, pointerEvents: "none" }}>
                    <Burst key={expressFlash} glow="[data-glow]" />
                </div>
            ) : null}
            {car.oos && !car.asleep && !down ? <ExpressTag style={{ background: "#e0a020", color: "#222", top: "auto", bottom: 0 }}>{t("LAST TRIP")}</ExpressTag> : null}
            {carId === serviceCarId(sim) && !car.oos ? (
                <ExpressTag data-sglow style={{ background: "#f2b705", color: "#222" }}>
                    {t("SERVICE")}
                </ExpressTag>
            ) : null}
            {serviceFlash > 0 ? (
                <div style={{ position: "absolute", left: "50%", top: 3, width: 0, height: 0, pointerEvents: "none" }}>
                    <Burst key={serviceFlash} glow="[data-sglow]" />
                </div>
            ) : null}
            {express ? <Express data-glow>{t("VIP EXPRESS")}</Express> : null}
            {car.buzz > 0 ? <Buzzer title={t("Overload")} /> : null}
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
                        yawnNo: p.yawnNo,
                        thingsSide: p.side, // what he carries stays in the same hand as in the lobby he came from
                        line: quarrelLine(p) || jokeLine(p),
                        sneezeWind: p.role === "sniffle" && !p.held && p.sneezeFx <= 0 && p.sneezeMs > 0 && p.sneezeMs <= 600,
                        look: p.cleaner ? "cleaner" : p.parcel ? "courier" : p.quarrelled ? "quarrel" + p.quarrelRole : p.hop ? "hop" : p.party ? "party" : p.role || undefined,
                        ...(p.pet ? { pet: p.pet } : null), // the cat rides along (SCENES_PLAN.md)
                        ...(sim.egg && p.role === "egg" + eggTalker(sim.egg) ? { talking: true } : null),
                        mood: moodOf(sim, p),
                        lifeState: "in-car",
                        destination: p.to,
                        carId,
                        placeInCar: p.place,
                        row: rowOf(sim, p),
                        depth: depthOf(p)
                    }))}
                />
            ) : null}
        </CarStyled>
        </CarSlot>
            <CarOverlay
                z={Math.max(sim.egg && sim.egg.car === carId ? BUILDING.eggBubble : down ? BUILDING.brokenCar : BUILDING.carSigns, ...passengers.map(p => sayZ(p.id)))}
                numberOfFloors={numberOfFloors}
                // the overlay is 4px taller than a floor: do not let that add up with the floor number
                style={{ transform: `translateY(calc(${-car.pos} * (100% - 4px)))` }}
            >
                {/* the whole sign of a broken car is in front of the doors and the people */}
                {down ? <RepairBar v={repairV} color={repairColor} waiting={!car.called} /> : null}
                {down ? (
                    // while the card of the call lies over it, the words of the sign are not seen through its glass (only the stripes)
                    <OutOfService>{calling ? null : <span>{sign}</span>}</OutOfService>
                ) : null}
                {/* over the striped sign, not under it: the green card with the handset, while the phone of the engineer rings */}
                {calling ? <CallCard key={"call" + callFlash} carId={carId} onDone={() => setCallShown(callFlash)} /> : null}
                {sim.egg && sim.egg.car === carId ? <EggSpeech egg={sim.egg} /> : null}
                {passengers.filter(p => p.role !== "egg1" && p.role !== "egg2").map(p => (
                    <RiderSpeech
                        key={p.id}
                        id={p.id}
                        carId={carId}
                        kind={p.kind}
                        mood={moodOf(sim, p)}
                        line={quarrelLine(p) || jokeLine(p)}
                        place={p.place || 0}
                    />
                ))}
            </CarOverlay>
        </>
    );
};

export default Car;
