import { jokeLine } from "../../game/jokes";
import { quarrelLine } from "../../game/quarrels";
import React, { useContext, useRef } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import Floor, { FloorView, PersonItem } from "../floor/Floor";
import { floorColor } from "../../style_mixin";
import { rowOf, depthOf } from "../car/cabinRows";
import { FloorWrapper } from "./FloorsStackStyled";
import {
    Sim,
    passengerDirection,
    moodOf,
    isCalling,
    patienceLeft,
    cheersLeft,
    coffeePhase,
    CHEER_TEASE_LIMIT,
    JUMP_MS
} from "../../simulation/engine";

type FloorsProps = {
    // lobby on the left or on the right of the shafts
    side: "left" | "right";
    floorWidth: string;
};

const EMPTY: FloorView = {
    onFloor: [],
    exiting: [],
    onStairs: [],
    lit: { up: false, down: false },
    display: null,
    alarm: false,
    leds: null,
    prio: false,
    lamp: false,
    concierge: null
};

const signature = (items: PersonItem[]) =>
    items
        .map(
            i =>
                `${i.id}|${i.kind}|${i.mood}|${i.lifeState}|${i.carId}|${i.placeInCar}|${i.row}|${i.frac}|${i.patience}|${i.cheers}|${i.cheerReady}|${i.bags}|${i.paint}|${i.parcel}|${i.look}|${i.barking}|${i.hand}|${i.pet}|${i.late}|${i.line}|${i.sneezeWind}|${i.noBalloon}`
        )
        .join(";");

// what is the same for both columns of lobbies (who somebody is, the mood, the patience...): worked out once for the picture of the building,
// not once per column (the two columns are drawn from the same picture of the simulation)
const basesOf = new WeakMap<Sim, { people: Sim["passengers"]; bases: ReturnType<typeof baseOf>[] }>();
const baseOf = (sim: Sim, p: Sim["passengers"][number]) => ({
            id: p.id,
            vip: p.vip,
            mood: moodOf(sim, p),
            kind: p.kind,
            carId: p.carId,
            placeInCar: p.place,
            // somebody who is taking his place in the cabin already floats (when he is in front of the shaft)
            ...(p.state === "boarding" ? { row: rowOf(sim, p), depth: depthOf(p) } : null),
            // the patience bar and the kind words left, only while queueing
            patience:
                p.state === "waiting" && p.arriveMs <= 0
                    ? Math.round(patienceLeft(p, sim) * 20) / 20
                    : undefined,
            // the number is shown only while a kind word would be accepted: somebody too annoyed to be cheered up has no chances to show
            cheers: p.state === "waiting" && p.role !== "dog" && p.tease < CHEER_TEASE_LIMIT ? cheersLeft(p) : undefined,
            cheerReady: p.tease < CHEER_TEASE_LIMIT,
            bags: p.bags,
            paint: p.paint,
            parcel: p.parcel,
            late: p.late,
            line: quarrelLine(p) || jokeLine(p),
            barking: p.role === "dog" && isCalling(p) && p.calmMs <= 0,
            // the last 0.6 s before a sneeze: the head swells (and then shrinks as the face changes and the "choo" is heard). Only while
            // the clock of the sneeze runs (in the line or in the car, not held): once he steps out it stops, and the head would stay swollen
            sneezeWind: p.role === "sniffle" && !p.held && ((p.state === "waiting" && p.arriveMs <= 0) || p.state === "riding") &&
                p.sneezeFx <= 0 && p.sneezeMs > 0 && p.sneezeMs <= 600,
            noBalloon: p.kind === "kid" && !!p.balloonGone,
            yawnNo: p.yawnNo,
            // the actors of the surprises are dressed a little differently from everybody else
            look: p.cleaner ? "cleaner" : p.parcel ? "courier" : p.quarrelled ? "quarrel" + p.quarrelRole : p.hop ? "hop" : p.party ? "party" : p.role || undefined,
            // the two who hold hands, and the cat (at somebody's feet or in the lady's arms): SCENES_PLAN.md
            ...(p.hand !== undefined ? { hand: p.hand } : null),
            ...(p.pet ? { pet: p.pet } : null)
        });
const peopleOf = (sim: Sim) => {
    let v = basesOf.get(sim);
    if (!v) {
        const people = sim.passengers.slice().sort((a, b) => a.id - b.id);
        v = { people, bases: people.map(p => baseOf(sim, p)) };
        basesOf.set(sim, v);
    }
    return v;
};

// sorts the people of the whole building onto their floors in one pass
const buildViews = (sim: Sim, side: "left" | "right") => {
    const views = new Map<number, FloorView>();
    const get = (floor: number) => {
        let v = views.get(floor);
        if (!v) {
            v = { onFloor: [], exiting: [], onStairs: [], lit: { up: false, down: false }, display: null, alarm: sim.alarmMs > 0, leds: null, prio: !!sim.priority && sim.priority.floor === floor, lamp: false, concierge: null };
            views.set(floor, v);
        }
        return v;
    };
    // hall indicators: lanterns over the doors (a car is coming up / down),
    // the nearest car's floor, and how long until the coming car arrives
    if (sim.perks.indicator > 0 && side === "left") {
        for (let fl = 0; fl < sim.floors; fl++) {
            let best: Sim["cars"][number] | null = null;
            for (const c of sim.cars) {
                if (!best || Math.abs(c.pos - fl) < Math.abs(best.pos - fl)) {
                    best = c;
                }
            }
            const upCar = sim.assign[`${fl}:up`];
            const downCar = sim.assign[`${fl}:down`];
            const coming = upCar !== undefined ? upCar : downCar;
            const cc = coming !== undefined ? sim.cars[coming] : null;
            const dist = cc ? Math.abs(cc.pos - fl) : 0;
            if (best) {
                get(fl).display = {
                    level: sim.perks.indicator,
                    up: upCar !== undefined,
                    down: downCar !== undefined,
                    floor: Math.round(best.pos),
                    dir: best.phase === "moving" ? best.dir : null,
                    eta: cc && dist > 0.4 ? Math.min(99, Math.round(dist / 1.5) + 1) : null
                };
            }
        }
    }
    if (sim.priority) {
        get(sim.priority.floor);
    }
    // the alarm lamps shine on every floor
    if (sim.alarmMs > 0) {
        for (let fl = 0; fl < sim.floors; fl++) {
            get(fl);
        }
    }
    // group control: the lamps of the cars, in the lobby
    if (sim.perks.parking && side === "right") {
        get(0).leds = sim.cars.map(c => (c.oos && !c.asleep ? "x" : c.phase === "idle" ? "p" : "m"));
    }
    // the dispatcher's lamp in the lobby
    if (sim.dispatchMs > 0 && side === "right") {
        get(0).lamp = true;
    }
    // the concierge on the stairs
    if (sim.concierge && !sim.egg && side === "left") {
        const fl = Math.min(sim.floors - 1, Math.floor(sim.concierge.pos + 1e-6));
        get(fl).concierge = { frac: Math.max(0, sim.concierge.pos - fl), waving: sim.concierge.waveMs > 0 };
    }
    const { people, bases } = peopleOf(sim);
    people.forEach((p, n) => {
        const base = bases[n];
        // (the men of the easter eggs light the button too, though no car of the service answers them)
        if (side === "left" && (isCalling(p) || (p.role.indexOf("egg") === 0 && p.state === "waiting" && p.arriveMs <= 0))) {
            const v = get(p.from);
            if (passengerDirection(p) === "up") {
                v.lit.up = true;
            } else {
                v.lit.down = true;
            }
        }
        if (
            p.side === side &&
            (p.state === "waiting" ||
                p.state === "boarding" ||
                p.state === "repairing" ||
                p.state === "leaving")
        ) {
            get(p.from).onFloor.push({
                ...base,
                side,
                floor: p.from,
                destination: p.to,
                ...(p.state === "leaving" && p.fled && p.fleeCar !== undefined ? { carId: p.fleeCar, placeInCar: p.fleePlace === undefined ? 0 : p.fleePlace } : null),
                // the sleepwalker who got out on the wrong floor: he steps out of the car's doors to the line (StickMan: not a walk in from the street)
                ...(p.state === "waiting" && p.swayCar !== undefined && p.swayMs !== undefined && p.swayMs > 0 ? { fromCar: p.swayCar, carId: p.swayCar, placeInCar: p.swayPlace || 0 } : null),
                // the engineer stands in front of the doors of the car he repairs
                ...(p.state === "repairing" && p.fixCar >= 0 ? { carId: p.fixCar, placeInCar: 0, ...(p.carId !== null && p.carId !== p.fixCar ? { fromCar: p.carId } : null) } : null),
                lifeState:
                    coffeePhase(p) === "walk"
                        ? p.charging ? "to-charge" : "to-coffee"
                        : coffeePhase(p) === "drink"
                        ? p.charging ? "at-charge" : "at-coffee"
                        : coffeePhase(p) === "back"
                        ? p.charging ? "from-charge" : "from-coffee"
                        : p.state === "boarding"
                        ? "get-into-car"
                        : p.state === "leaving"
                        ? p.fled && p.fleeCar !== undefined
                            ? "flee"
                            : p.hop && p.timer <= JUMP_MS
                            ? "jump"
                            : "give-up"
                        : p.state === "repairing"
                        ? "repair"
                        : "wait-for-car"
            });
        } else if (p.state === "exiting" && p.exitSide === side) {
            const exitFloor = p.evac ? 0 : p.to; // an evacuee walks out in the lobby, but keeps the colour of their own floor
            get(exitFloor).exiting.push({
                ...base,
                side,
                floor: exitFloor,
                destination: p.to,
                lifeState: p.viaStairs ? (p.hop ? "landing" : "exiting-stairs") : "exiting"
            });
        } else if (side === "left" && p.state === "stairs") {
            const floor = Math.floor(p.stairPos);
            get(floor).onStairs.push({
                ...base,
                side,
                floor,
                frac: p.stairPos - floor,
                destination: p.to,
                lifeState: "stairs"
            });
        }
    });
    return views;
};

const Floors = ({ side, floorWidth }: FloorsProps) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const { sim } = useContext(ShaftContext);
    // last view of every floor: reused while nothing on that floor changed,
    // so the floor (and everybody on it) is not rendered again
    const cache = useRef(new Map<number, { key: string; view: FloorView }>());
    // when the building grows, the floors that are new light up once
    const grown = useRef({ n: numberOfFloors, from: numberOfFloors });
    if (grown.current.n !== numberOfFloors) {
        grown.current = { n: numberOfFloors, from: grown.current.n };
    }

    const fresh = buildViews(sim, side);
    const getView = (floor: number): FloorView => {
        const v = fresh.get(floor) || EMPTY;
        const key = [
            signature(v.onFloor),
            signature(v.exiting),
            signature(v.onStairs),
            v.lit.up,
            v.lit.down,
            v.alarm,
            v.prio,
            v.lamp,
            v.concierge ? `${Math.round(v.concierge.frac * 40)}${v.concierge.waving}` : "",
            v.leds ? v.leds.join("") : "",
            v.display ? `${v.display.level}${v.display.up}${v.display.down}${v.display.floor}${v.display.dir}${v.display.eta}` : ""
        ].join("#");
        const old = cache.current.get(floor);
        if (old && old.key === key) {
            return old.view;
        }
        cache.current.set(floor, { key, view: v });
        return v;
    };

    const floors = [];
    for (let i = 0; i < numberOfFloors; i++) {
        const floorNumber = numberOfFloors - i - 1;
        floors.push(
            <Floor
                key={floorNumber}
                side={side}
                fresh={floorNumber >= grown.current.from}
                floorNumber={floorNumber}
                numberOfFloors={numberOfFloors}
                floorColor={floorColor({ numberOfFloors, floorNumber })}
                view={getView(floorNumber)}
            ></Floor>
        );
    }

    return <FloorWrapper floorWidth={floorWidth} side={side}>{floors}</FloorWrapper>;
};

export default Floors;
