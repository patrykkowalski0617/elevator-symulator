import React, { useContext, useEffect, useRef, useState } from "react";
import { LiveFrame } from "../../style_mixin/liveFrames";
import { BuildingContext, CarCountContext } from "../../context";
import { carW } from "../../layout";
import { GardenPoint } from "../../game/gardener";
import { painterWalk } from "../../game/painter";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { Figure, PAINTER_LIPS_EVENT, PAINTER_STEP_EVENT, PainterStep, RUN_RESET_EVENT, sceneAfter, sceneCancel } from "./scenes";
import { Layer, Mover, routeFrames } from "./Gardener";

// THE PAINTER. One man for the whole staircase, the same element from the first flight to the last. The floors keep the clock of his job
// (scenes.tsx: the red on the railing, the sign, the whistle, the next floor) and tell him every flight; he stands at the top of the last one
// while the next floor is busy.

export const Painter: React.FC<{ demo: boolean }> = ({ demo }) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const cars = useContext(CarCountContext);
    const [leg, setLeg] = useState<{ frames: LiveFrame[]; s: number } | null>(null);
    const [lips, setLips] = useState(false);
    const world = useRef({ floors: numberOfFloors, cars });
    world.current = { floors: numberOfFloors, cars };

    useEffect(() => {
        let at: GardenPoint | null = null; // where he stands at the end of the flight he is on
        let timers: ReturnType<typeof sceneAfter>[] = [];
        const clear = () => {
            timers.forEach(sceneCancel);
            timers = [];
        };
        const gone = () => {
            clear();
            at = null;
            setLeg(null);
            setLips(false);
        };
        const onStep = (e: Event) => {
            const d = (e as CustomEvent).detail as PainterStep;
            if (!d || !!d.demo !== demo) {
                return;
            }
            clear();
            const { floors, cars: n } = world.current;
            const points = painterWalk(at, d.floor, d.dur, { stairX: STAIR_X, stairW: stairW() });
            at = points[points.length - 1];
            setLeg({ frames: routeFrames("painter", points, d.dur, floors, n * carW()), s: d.dur });
            // after the last flight he goes into the elevator queue (the game gives him a place in it); else he waits for the next floor, and
            // a job that has been called off lets him go
            timers.push(sceneAfter(gone, d.last ? d.dur : d.dur + 40, demo));
        };
        const onLips = (e: Event) => {
            const d = (e as CustomEvent).detail;
            if (d && !!d.demo === demo) {
                setLips(!!d.on);
            }
        };
        // the fire alarm: the floor he was working on sends him out with everybody else (lift-worker-evac) and starts him again afterwards
        const onAway = () => {
            if (!demo) {
                gone();
            }
        };
        window.addEventListener(PAINTER_STEP_EVENT, onStep);
        window.addEventListener(PAINTER_LIPS_EVENT, onLips);
        window.addEventListener("lift-alarm-start", onAway);
        window.addEventListener(RUN_RESET_EVENT, onAway);
        return () => {
            window.removeEventListener(PAINTER_STEP_EVENT, onStep);
            window.removeEventListener(PAINTER_LIPS_EVENT, onLips);
            window.removeEventListener("lift-alarm-start", onAway);
            window.removeEventListener(RUN_RESET_EVENT, onAway);
            clear();
        };
    }, [demo]);

    return leg ? (
        <Layer>
            <Mover data-scene="painter" anim={leg.frames} s={leg.s}>
                <Figure color="#f2f2f2" kind="engineer" paint gear="paper" pursed={lips} />
            </Mover>
        </Layer>
    ) : null;
};
