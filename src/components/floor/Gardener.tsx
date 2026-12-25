import React, { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { LiveFrame, useLiveFrames } from "../../style_mixin/liveFrames";
import { BuildingContext, CarCountContext } from "../../context";
import { carW } from "../../layout";
import { plantIn } from "../../game/plants";
import { playAt } from "../../game/sound";
import { GardenPlan, GardenPoint, GardenStop, gardenFloorAt, gardenLeft, gardenStops, planGarden } from "../../game/gardener";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { Figure, SCENE_EVENT, WATERED_EVENT, sceneAfter, sceneCancel } from "./scenes";
import { BUILDING } from "../../layers";

// THE GARDENER. He is one man who walks one route through the whole building (game/gardener.ts): he is drawn here, over the lobbies and the shaft block,
// not by the single lobbies, so that he never leaves the picture: he goes from plant to plant, across in front of the elevators, up the stairs
// when the next plant is on a higher floor, waters each one, and after the last he walks away and fades. The lobbies only hear that a plant has been watered.

export const Layer = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: ${BUILDING.routes};
    pointer-events: none;
`;
const MoverBox = styled.div`
    position: absolute;
    margin-left: -5px;
`;
/** the man on his walk: the route is played on him (element.animate, see style_mixin/liveFrames), linear, for s seconds */
export const Mover: React.FC<{ anim: LiveFrame[]; s: number } & React.HTMLAttributes<HTMLDivElement> & { [data: string]: unknown }> = ({ anim, s, children, ...rest }) => {
    const ref = useRef<HTMLDivElement>(null);
    useLiveFrames(ref, anim, s);
    return (
        <MoverBox ref={ref} {...rest}>
            {children}
        </MoverBox>
    );
};

/** the keyframes of a walk through the building: the position (in a lobby, in front of the shafts, or on the stairs), the height and how
 * visible he is, all on one clock (the gardener and the cleaner, Cleaner.tsx, walk like this) */
export const routeFrames = (_id: string, points: GardenPoint[], total: number, floors: number, shaftPx: number): LiveFrame[] => {
    // a lobby is half of what the shafts leave, less the 2 px wall
    const lobby = `((100% - ${shaftPx}px) / 2 - 2px)`;
    const x = (p: GardenPoint) =>
        p.side === "left" ? `calc(2px + ${p.pct / 100} * ${lobby} + ${p.px}px)` : `calc((100% - ${shaftPx}px) / 2 + ${shaftPx}px + ${p.pct / 100} * ${lobby} + ${p.px}px)`;
    return points.map(p => ({
        offset: Number(((p.t / Math.max(0.001, total)) * 100).toFixed(3)) / 100,
        left: x(p),
        bottom: `calc(${p.y} * (100% / ${floors}) + 2px)`,
        opacity: String(p.o)
    }));
};
const walkFrames = (plan: GardenPlan, floors: number, shaftPx: number) => routeFrames(plan.key, plan.points, plan.total, floors, shaftPx);

interface Walk {
    key: number;
    plan: GardenPlan;
    frames: LiveFrame[];
}

export const Gardener: React.FC<{ demo: boolean }> = ({ demo }) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const cars = useContext(CarCountContext);
    const layer = useRef<HTMLDivElement>(null);
    const [walk, setWalk] = useState<Walk | null>(null);
    const world = useRef({ floors: numberOfFloors, cars });
    world.current = { floors: numberOfFloors, cars };

    useEffect(() => {
        let counter = 0;
        let timers: ReturnType<typeof sceneAfter>[] = [];
        let going: { stops: GardenStop[]; plan: GardenPlan; t0: number } | null = null;
        let alarm = false;
        let waiting: GardenStop[] = []; // what he still has to water when the alarm is over
        const later = (fn: () => void, sec: number) => timers.push(sceneAfter(fn, sec, demo));
        const clear = () => {
            timers.forEach(sceneCancel);
            timers = [];
        };
        const run = (stops: GardenStop[]) => {
            const el = layer.current;
            if (!el || !stops.length) {
                return;
            }
            const { floors, cars: n } = world.current;
            const shaftPx = n * carW();
            const w = el.getBoundingClientRect().width || 800;
            const plan = planGarden(stops, { lobbyW: Math.max(40, (w - shaftPx) / 2 - 2), shaftW: shaftPx, stairX: STAIR_X, stairW: stairW() }, demo);
            going = { stops, plan, t0: Date.now() };
            setWalk({ key: ++counter, plan, frames: walkFrames(plan, floors, shaftPx) });
            plan.pours.forEach(pour => {
                // the water is heard as it is poured; the plant perks up a moment later
                later(() => playAt("plant", pour.side), pour.t + 0.55);
                later(() => window.dispatchEvent(new CustomEvent(WATERED_EVENT, { detail: { floor: pour.floor, side: pour.side, demo } })), pour.t + 1.2);
            });
            later(() => {
                going = null;
                setWalk(null);
            }, plan.total);
        };
        const onScene = (e: Event) => {
            const c = (e as CustomEvent).detail;
            if (!c || c.id !== "plant" || !!c.demo !== demo || going || alarm) {
                return;
            }
            if (!plantIn(c.floor, c.side, demo)) {
                return; // no plant in the lobby he was sent to
            }
            run(gardenStops({ floor: c.floor, side: c.side }, Math.floor(2 + Math.random() * 3), world.current.floors, demo));
        };
        // the fire alarm: he goes down like everybody else, and after the alarm comes back and goes on with the plants he has not watered yet
        const onAlarm = () => {
            if (demo) {
                return;
            }
            alarm = true;
            if (!going) {
                return;
            }
            const sec = (Date.now() - going.t0) / 1000;
            waiting = gardenLeft(going.plan, going.stops, sec);
            window.dispatchEvent(new CustomEvent("lift-worker-evac", { detail: { floor: gardenFloorAt(going.plan, sec), kit: "plain" } }));
            clear();
            going = null;
            setWalk(null);
        };
        const onOver = () => {
            if (!alarm) {
                return;
            }
            alarm = false;
            const todo = waiting;
            waiting = [];
            if (todo.length) {
                later(() => run(todo), 12 + Math.random() * 14);
            }
        };
        window.addEventListener(SCENE_EVENT, onScene);
        window.addEventListener("lift-alarm-start", onAlarm);
        window.addEventListener("lift-alarm-over", onOver);
        return () => {
            window.removeEventListener(SCENE_EVENT, onScene);
            window.removeEventListener("lift-alarm-start", onAlarm);
            window.removeEventListener("lift-alarm-over", onOver);
            clear();
        };
    }, [demo]);

    return (
        <Layer ref={layer}>
            {walk ? (
                <Mover key={walk.key} data-scene="gardener" anim={walk.frames} s={walk.plan.total}>
                    <Figure color="#6a8f3a" gear="sun" can={walk.plan.total} plan={walk.plan} />
                </Mover>
            ) : null}
        </Layer>
    );
};
