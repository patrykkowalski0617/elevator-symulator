import React, { useContext, useEffect, useRef, useState } from "react";
import { LiveFrame, useLiveFrames } from "../../style_mixin/liveFrames";
import { BuildingContext, CarCountContext } from "../../context";
import { carW } from "../../layout";
import { GardenPoint } from "../../game/gardener";
import { cleanerWalk } from "../../game/cleaner";
import { isSoundFrozen, isWhistlerSounding, keepWhistler, panOf, setWhistlerPan, stopWhistler } from "../../game/sound";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { CLEANER_STEP_EVENT, CleanerStep, Figure, RUN_RESET_EVENT, sceneAfter, sceneCancel } from "./scenes";
import { Layer, Mover, routeFrames } from "./Gardener";

// THE CLEANER. He is one man: he is drawn here, over the lobbies and the shaft block, not by the single lobbies, so that he never leaves the
// picture between them. The lobbies keep the clock of his job (scenes.tsx: the wet patch, the sign, the whistle, the next lobby) and tell
// him each step; he walks it from where the last one left him (game/cleaner.ts): across in front of the elevators, up the stairs, on.
// He whistles while he is at work on the floors and only then: not in the street, not waiting for the elevator, not riding in it.
const WHISTLE_REST_S = 5; // the whole tune, this long a rest, the whole tune again

interface Leg {
    key: number;
    step: CleanerStep["step"];
    dur: number;
    frames: LiveFrame[];
}

// he works the floor with the mop from side to side while he stands at his spot (from 26 % to 76 % of the step)
const SCRUB: LiveFrame[] = [
    { offset: 0, transform: "translateX(0px)" },
    { offset: 0.26, transform: "translateX(0px)" },
    ...[30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70].map((p, i) => ({ offset: p / 100, transform: `translateX(${i % 2 ? 9 : -9}px)` })),
    { offset: 0.76, transform: "translateX(0px)" },
    { offset: 1, transform: "translateX(0px)" }
];
// the same element for every step: the man is never drawn anew, only the walk on him changes
const Sweeping: React.FC<{ frames: LiveFrame[] | null; s: number }> = ({ frames, s, children }) => {
    const ref = useRef<HTMLDivElement>(null);
    useLiveFrames(ref, frames, s, "ease-in-out");
    return <div ref={ref}>{children}</div>;
};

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
        let tune: ReturnType<typeof sceneAfter> | null = null; // the next pucker of his lips (it keeps the tune going too)
        const hush = () => {
            if (!tune) {
                return;
            }
            sceneCancel(tune);
            tune = null;
            setLips(false);
            if (!demo) {
                stopWhistler(0.6);
            }
        };
        const whistle = (on: boolean) => {
            if (!demo) {
                keepWhistler(1.5, WHISTLE_REST_S);
            }
            // (in the catalog the game's sound stands: the lips keep the rhythm of a tune there)
            setLips(on && (demo ? (Date.now() / 1000) % 11 < 6 : isWhistlerSounding() && !isSoundFrozen()));
            tune = sceneAfter(() => whistle(!on), on ? 0.2 + Math.random() * 0.35 : 0.15 + Math.random() * 0.25, demo);
        };
        const gone = () => {
            hush();
            clear();
            at = null;
            setLeg(null);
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
            if (!demo && d.step !== "T") {
                setWhistlerPan(panOf(d.step === "L" ? "left" : "right") * 0.6);
            }
            if (!tune) {
                whistle(true);
            }
            if (d.last) {
                timers.push(sceneAfter(hush, d.dur * 0.78, demo)); // the mopping is over: on the way to the elevator he is silent
                // into the elevator queue (the game gives him a place in it and the ride down), or out of a building of one floor
                timers.push(sceneAfter(gone, d.dur, demo));
            } else {
                // he waits where he is while the next lobby is busy (somebody at the window); a job that has been called off lets him go
                timers.push(sceneAfter(gone, d.dur + 40, demo));
            }
        };
        // the fire alarm: the lobby he was working in sends him out with everybody else (lift-worker-evac) and starts him again afterwards
        const onAlarm = () => {
            if (!demo) {
                gone();
            }
        };
        window.addEventListener(CLEANER_STEP_EVENT, onStep);
        window.addEventListener("lift-alarm-start", onAlarm);
        window.addEventListener(RUN_RESET_EVENT, onAlarm); // a new run: nobody is left
        return () => {
            window.removeEventListener(CLEANER_STEP_EVENT, onStep);
            window.removeEventListener("lift-alarm-start", onAlarm);
            window.removeEventListener(RUN_RESET_EVENT, onAlarm);
            hush();
            clear();
        };
    }, [demo]);

    if (!leg) {
        return null;
    }
    return (
        <Layer>
            {/* a new step is a new walk from the spot where the last one ended, on the same element: the same man, never a second one */}
            <Mover data-scene="cleaner" anim={leg.frames} s={leg.dur}>
                <Sweeping frames={leg.step === "T" ? null : SCRUB} s={leg.dur} key="man">
                    <Figure color="#2f8f9d" cap={3} mop bucket={leg.step === "T" ? 0 : leg.dur} step={leg.key} pursed={lips} />
                </Sweeping>
            </Mover>
        </Layer>
    );
};
