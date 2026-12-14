import React, { useContext, useRef } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import Floor, { FloorView, PersonItem } from "../floor/Floor";
import { floorColor } from "../../style_mixin";
import { FloorWrapper } from "./FloorsStackStyled";
import {
    Sim,
    passengerDirection,
    moodOf,
    isCalling,
    patienceLeft,
    cheersLeft,
    CHEER_TEASE_LIMIT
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
    lit: { up: false, down: false }
};

const signature = (items: PersonItem[]) =>
    items
        .map(
            i =>
                `${i.id}|${i.mood}|${i.lifeState}|${i.carId}|${i.placeInCar}|${i.frac}|${i.patience}|${i.cheers}|${i.cheerReady}`
        )
        .join(";");

// sorts the people of the whole building onto their floors in one pass
const buildViews = (sim: Sim, side: "left" | "right") => {
    const views = new Map<number, FloorView>();
    const get = (floor: number) => {
        let v = views.get(floor);
        if (!v) {
            v = { onFloor: [], exiting: [], onStairs: [], lit: { up: false, down: false } };
            views.set(floor, v);
        }
        return v;
    };
    const people = sim.passengers.slice().sort((a, b) => a.id - b.id);
    people.forEach(p => {
        const base = {
            id: p.id,
            vip: p.vip,
            mood: moodOf(sim, p),
            carId: p.carId,
            placeInCar: p.place,
            // the patience bar and the kind words left, only while queueing
            patience:
                p.state === "waiting" && p.arriveMs <= 0
                    ? Math.round(patienceLeft(p, sim) * 20) / 20
                    : undefined,
            cheers: p.state === "waiting" ? cheersLeft(p) : undefined,
            cheerReady: p.tease < CHEER_TEASE_LIMIT
        };
        if (side === "left" && isCalling(p)) {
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
                p.state === "leaving")
        ) {
            get(p.from).onFloor.push({
                ...base,
                side,
                floor: p.from,
                destination: p.to,
                lifeState:
                    p.state === "boarding"
                        ? "get-into-car"
                        : p.state === "leaving"
                        ? "give-up"
                        : "wait-for-car"
            });
        } else if (p.state === "exiting" && p.exitSide === side) {
            get(p.to).exiting.push({
                ...base,
                side,
                floor: p.to,
                destination: p.to,
                lifeState: p.viaStairs ? "exiting-stairs" : "exiting"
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

    const fresh = buildViews(sim, side);
    const getView = (floor: number): FloorView => {
        const v = fresh.get(floor) || EMPTY;
        const key = [
            signature(v.onFloor),
            signature(v.exiting),
            signature(v.onStairs),
            v.lit.up,
            v.lit.down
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
                key={i}
                side={side}
                floorNumber={floorNumber}
                numberOfFloors={numberOfFloors}
                floorColor={floorColor({ numberOfFloors, floorNumber })}
                view={getView(floorNumber)}
            ></Floor>
        );
    }

    return <FloorWrapper floorWidth={floorWidth}>{floors}</FloorWrapper>;
};

export default Floors;
