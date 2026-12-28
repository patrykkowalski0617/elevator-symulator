import React, { useContext, useEffect, useRef, useState } from "react";
import { LiveFrame } from "../../style_mixin/liveFrames";
import { BuildingContext, CarCountContext } from "../../context";
import { carW } from "../../layout";
import { BowlerJob, BowlerLeg, BowlerMetrics, BowlerPos, BowlerWhat, addJob, bowlerAt, bowlerExit, bowlerIsGuest, bowlerLeg, dropJob, nextJob, setBowlerOnRound } from "../../game/bowler";
import { STAIR_X, stairW } from "../stickman/StickManStyled";
import { BOWLER_AT_EVENT, BOWLER_JOB_EVENT, RUN_RESET_EVENT, BowlerReport, Figure, sceneAfter, sceneCancel, sceneLeft } from "./scenes";
import { Layer, Mover, routeFrames } from "./Gardener";

// THE MAN IN THE BOWLER HAT on his round (game/bowler.ts): one figure for the whole building, the same element from the moment he comes in
// until he is gone. The lobbies only give him jobs (a window left open, a lamp that died) and hear what he has done (scenes.tsx).

const REST_S = 4; // after he has left, at least this long before he comes again

export const Bowler: React.FC<{ demo: boolean }> = ({ demo }) => {
    const { numberOfFloors } = useContext(BuildingContext);
    const cars = useContext(CarCountContext);
    const layer = useRef<HTMLDivElement>(null);
    const [walk, setWalk] = useState<{ frames: LiveFrame[]; s: number } | null>(null);
    const world = useRef({ floors: numberOfFloors, cars });
    world.current = { floors: numberOfFloors, cars };
    const rebuild = useRef<() => void>(() => undefined);

    useEffect(() => {
        let jobs: BowlerJob[] = [];
        let leg: (BowlerLeg & { job: BowlerJob | null; m: BowlerMetrics }) | null = null;
        let end: ReturnType<typeof sceneAfter> | null = null; // the clock of the leg
        let timers: ReturnType<typeof sceneAfter>[] = [];
        let wait: ReturnType<typeof sceneAfter> | null = null; // why he is not out: a rest, the alarm, the guest
        let alarm = false;
        const tell = (job: BowlerJob, what: BowlerWhat | "away") => window.dispatchEvent(new CustomEvent<BowlerReport>(BOWLER_AT_EVENT, { detail: { ...job, what, demo } }));
        const onRound = () => {
            if (!demo) {
                setBowlerOnRound(!!leg || jobs.length > 0);
            }
        };
        const clear = () => {
            timers.forEach(sceneCancel);
            timers = [];
            if (end) {
                sceneCancel(end);
                end = null;
            }
        };
        const metrics = (): BowlerMetrics | null => {
            const el = layer.current;
            if (!el) {
                return null;
            }
            const box = el.getBoundingClientRect();
            const shaftW = world.current.cars * carW();
            return { lobbyW: Math.max(40, ((box.width || 800) - shaftW) / 2 - 2), shaftW, stairX: STAIR_X, stairW: stairW(), floorH: Math.max(36, (box.height || world.current.floors * 56) / world.current.floors) };
        };
        const here = (): BowlerPos | null => (leg && end ? bowlerAt(leg, leg.total - sceneLeft(end, demo), leg.m) : null);
        const walking = (): boolean => !!leg && !!end && leg.total - sceneLeft(end, demo) < leg.arrive;
        const hold = (s: number) => {
            if (wait) {
                sceneCancel(wait);
            }
            wait = sceneAfter(
                () => {
                    wait = null;
                    go(null);
                },
                s,
                demo
            );
        };
        const out = () => {
            clear();
            leg = null;
            setWalk(null);
        };
        /** the next leg from where he is now (`from` null: he is not in the picture) */
        const go = (from: BowlerPos | null) => {
            const m = metrics();
            if (!m || alarm || (!from && wait)) {
                return;
            }
            jobs = jobs.filter(j => j.floor < world.current.floors);
            if (!from && !demo && bowlerIsGuest()) {
                if (jobs.length) {
                    hold(1); // he is riding the elevator just now: the round waits until he has left
                }
                onRound();
                return;
            }
            const job = nextJob(from, jobs, m);
            const next = job ? bowlerLeg(from, job, m) : from ? bowlerExit(from, m) : null;
            clear();
            if (!next) {
                out();
                onRound();
                return;
            }
            leg = { ...next, job, m };
            onRound();
            const floors = world.current.floors;
            setWalk({ frames: routeFrames("bowler", next.points, next.total, floors, m.shaftW), s: next.total });
            if (job) {
                next.effects.forEach(e => {
                    timers.push(
                        sceneAfter(
                            () => {
                                // the job is done at its effect: should the alarm sound now, he does not come back for it
                                if (e.what === "relit" || e.what === "shut") {
                                    jobs = dropJob(jobs, job);
                                }
                                tell(job, e.what);
                            },
                            e.t,
                            demo
                        )
                    );
                });
            }
            end = sceneAfter(
                () => {
                    const at = bowlerAt(next, next.total, m);
                    if (job) {
                        jobs = dropJob(jobs, job);
                        go(at);
                    } else {
                        out();
                        hold(REST_S);
                        onRound();
                    }
                },
                next.total,
                demo
            );
        };
        const onJob = (e: Event) => {
            const d = (e as CustomEvent).detail;
            if (!d || !!d.demo !== demo) {
                return;
            }
            jobs = addJob(jobs, { kind: d.kind, floor: d.floor, side: d.side, at: d.at });
            onRound();
            if (!leg) {
                go(null);
            } else if (!leg.job || walking()) {
                go(here()); // on his way (or on his way out): the route takes the new job in
            }
        };
        // the fire alarm: he goes down like everybody else, and after it comes back to what is left to do
        const onAlarm = () => {
            if (demo) {
                return;
            }
            alarm = true;
            const at = here();
            if (at && at.o > 0) {
                window.dispatchEvent(new CustomEvent("lift-worker-evac", { detail: { floor: Math.max(0, Math.floor(at.y)), kit: "plain" } }));
            }
            if (leg && leg.job) {
                const job = leg.job;
                tell(job, jobs.some(j => j.kind === job.kind && j.floor === job.floor && j.side === job.side) ? "away" : "done");
            }
            out();
        };
        const onOver = () => {
            if (alarm) {
                alarm = false;
                hold(12 + Math.random() * 14);
            }
        };
        const onReset = () => {
            if (demo) {
                return;
            }
            jobs = [];
            alarm = false;
            if (wait) {
                sceneCancel(wait);
                wait = null;
            }
            out();
            onRound();
        };
        // the building grows or gets another shaft: the walk is laid again from where he is (at work he finishes first)
        rebuild.current = () => {
            if (leg && (!leg.job || walking())) {
                go(here());
            }
        };
        window.addEventListener(BOWLER_JOB_EVENT, onJob);
        window.addEventListener(RUN_RESET_EVENT, onReset);
        window.addEventListener("lift-alarm-start", onAlarm);
        window.addEventListener("lift-alarm-over", onOver);
        return () => {
            window.removeEventListener(BOWLER_JOB_EVENT, onJob);
            window.removeEventListener(RUN_RESET_EVENT, onReset);
            window.removeEventListener("lift-alarm-start", onAlarm);
            window.removeEventListener("lift-alarm-over", onOver);
            clear();
            if (wait) {
                sceneCancel(wait);
            }
            jobs = [];
            leg = null;
            onRound();
        };
    }, [demo]);

    useEffect(() => {
        rebuild.current();
    }, [numberOfFloors, cars]);

    return (
        <Layer ref={layer}>
            {walk ? (
                <Mover data-scene="bowler" anim={walk.frames} s={walk.s}>
                    <Figure color="#2b2b30" gear="bowler" />
                </Mover>
            ) : null}
        </Layer>
    );
};
