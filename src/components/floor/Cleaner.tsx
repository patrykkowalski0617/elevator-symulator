import React, { useContext, useEffect, useRef, useState } from "react";
import { keyframes } from "styled-components";
import { BuildingContext, CarCountContext } from "../../context";
import { carW } from "../../layout";
import { GardenPoint } from "../../game/gardener";
import { cleanerWalk } from "../../game/cleaner";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { CLEANER_LIPS_EVENT, CLEANER_STEP_EVENT, CleanerStep, Figure, Sweep, sceneAfter, sceneCancel } from "./scenes";
import { Layer, Mover, routeFrames } from "./Gardener";

// THE CLEANER. He is one man: he is drawn here, over the lobbies and the shaft block, not by the single lobbies, so that he never leaves the
// picture between them. The lobbies keep the clock of his job (scenes.tsx: the wet patch, the sign, the whistle, the next lobby) and tell
// him each step; he walks it from where the last one left him (game/cleaner.ts): across in front of the elevators, up the stairs, on.

interface Leg {
    key: number;
    step: CleanerStep["step"];
    dur: number;
    frames: ReturnType<typeof keyframes>;
}

export const Cleaner: React.FC<{ demo: boolean }> = ({ demo }) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const cars = useContext(CarCountContext);
    const [leg, setLeg] = useState<Leg | null>(null);
    const [lips, setLips] = useState(false);
    const world = useRef({ floors: numberOfFloors, cars });
    world.current = { floors: numberOfFloors, cars };

    useEffect(() => {
        let counter = 0;
        let at: GardenPoint | null = null; // where he stands at the end of the step he is walking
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
            const d = (e as CustomEvent).detail as CleanerStep;
            if (!d || !!d.demo !== demo) {
                return;
            }
            clear();
            const { floors, cars: n } = world.current;
            const points = cleanerWalk(at, d, { stairX: STAIR_X, stairW: stairW() });
            const end = points[points.length - 1];
            at = end.o > 0 ? end : null;
            const id = "cleaner-" + d.step + "-" + points.map(p => `${p.t}:${p.side[0]}${p.pct.toFixed(2)}+${p.px}@${p.y}/${p.o}`).join(",");
            setLeg({ key: ++counter, step: d.step, dur: d.dur, frames: routeFrames(id, points, d.dur, floors, n * carW()) });
            if (d.last) {
                // into the elevator queue (the game gives him a place in it and the ride down), or out of a building of one floor
                timers.push(sceneAfter(gone, d.dur, demo));
            } else {
                // he waits where he is while the next lobby is busy (somebody at the window); a job that has been called off lets him go
                timers.push(sceneAfter(gone, d.dur + 40, demo));
            }
        };
        const onLips = (e: Event) => {
            const d = (e as CustomEvent).detail;
            if (d && !!d.demo === demo) {
                setLips(!!d.on);
            }
        };
        // the fire alarm: the lobby he was working in sends him out with everybody else (lift-worker-evac) and starts him again afterwards
        const onAlarm = () => {
            if (!demo) {
                gone();
            }
        };
        window.addEventListener(CLEANER_STEP_EVENT, onStep);
        window.addEventListener(CLEANER_LIPS_EVENT, onLips);
        window.addEventListener("lift-alarm-start", onAlarm);
        return () => {
            window.removeEventListener(CLEANER_STEP_EVENT, onStep);
            window.removeEventListener(CLEANER_LIPS_EVENT, onLips);
            window.removeEventListener("lift-alarm-start", onAlarm);
            clear();
        };
    }, [demo]);

    if (!leg) {
        return null;
    }
    const man = <Figure color="#2f8f9d" cap={3} mop bucket={leg.step === "T" ? 0 : leg.dur} pursed={lips} />;
    return (
        <Layer>
            {/* a new step is a new walk from the spot where the last one ended: the same man, never a second one */}
            <Mover key={leg.key} data-scene="cleaner" anim={leg.frames} s={leg.dur}>
                {leg.step === "T" ? man : <Sweep s={leg.dur}>{man}</Sweep>}
            </Mover>
        </Layer>
    );
};
