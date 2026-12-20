import React, { useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { Dude } from "./FloorStyled";
import { PlantSpot, plantsIn, nextPlantLobby } from "../../game/plants";
import { isSoundFrozen, playAt, soundLength, stopSound, whistle } from "../../game/sound";
import { StickManStyled, StickManHead, Hat, PaintKit, FlatCap, HeadGear, Gear, STAIR_X, stairW } from "../stickman/StickManStyled";

// SMALL SCENES IN THE BUILDING. A few of the little surprises (game/curiosities.ts) happen in the building itself: a lamp burns out
// and somebody changes it, somebody opens a window (and somebody else closes it a minute later), somebody paints the stair railing
// red, two people argue, somebody walks through with shopping. They are only for the eyes: they change nothing in the simulation.
// The game (or the test lab) sends the event, the floor that is meant plays it.

export const SCENE_EVENT = "lift-scene";
export type SceneId = "bulb" | "window" | "painter" | "mop" | "plant";
export const SCENE_IDS: SceneId[] = ["bulb", "window", "painter", "mop", "plant"];
export interface SceneCall {
    id: SceneId;
    floor: number;
    side: "left" | "right";
    chain?: boolean; // the painter / the cleaner has just come from the floor or the lobby before
    step?: "L" | "R" | "T"; // the cleaner: mops the left lobby, then the right one, then goes up the stairs
    kit?: "paint" | "mop"; // what the one who comes down in the elevator carries
    color?: string; // the painter: the color of this job (the first flight draws it, the next ones get it)
    left?: number; // the gardener: how many more plants he waters after this one (he walks on to the next lobby that has one)
    from?: "stairs" | "edge"; // the gardener: comes down the stairs of this floor, or from the edge of the lobby (he was in the lobby before)
    force?: boolean; // the test lab: play it again even if it has been played on this floor
    demo?: boolean; // meant for the small building of the catalog (the game ignores it; and the catalog ignores what is not marked)
}
export const PAINTER_DONE_EVENT = "lift-painter-done";
// The painter paints the railings in a new color on every visit: red first, then blue, green, ... The color of the last finished job is
// the color of the building: floors built later get it from the start (module level: the floors come and go, the coat stays; a new run
// starts with bare railings, and the catalog scene is always the first color).
// The walls take every hue from red to violet, dark and grayish: a paint has to be bright and clean to stand out on all of them
// (no purple: it vanished on the top floors; no orange: too close to the amber of the panels).
export const PAINT_COLORS = ["#e53935", "#f2ead8", "#43b36a", "#f2c230", "#4fa3e0"];
let coat: string | null = null;
export const resetCoat = () => {
    coat = null;
};
const nextCoat = (inDemo: boolean): string => (inDemo ? PAINT_COLORS[0] : PAINT_COLORS[(PAINT_COLORS.indexOf(coat || "") + 1) % PAINT_COLORS.length]);
// Timers of the scenes stand still while the game does (pause, menu, the shop on a phone): the CSS animations are paused by the
// data-frozen mark of the page (see BuildingStyled), and these timers wait with them, so that a scene never ends (or goes on) behind the pause.
interface SceneTimer {
    fn: () => void;
    left: number;
    at: number;
    h: number;
}
const liveTimers = new Set<SceneTimer>();
let sceneFrozen = false;
const arm = (t: SceneTimer) => {
    t.at = Date.now();
    t.h = window.setTimeout(() => {
        liveTimers.delete(t);
        t.fn();
    }, t.left);
};
export const sceneAfter = (fn: () => void, s: number): SceneTimer => {
    const t: SceneTimer = { fn, left: s * 1000, at: 0, h: 0 };
    liveTimers.add(t);
    if (!sceneFrozen) {
        arm(t);
    }
    return t;
};
export const sceneCancel = (t: SceneTimer) => {
    window.clearTimeout(t.h);
    liveTimers.delete(t);
};
export const setSceneFrozen = (frozen: boolean) => {
    if (frozen === sceneFrozen) {
        return;
    }
    sceneFrozen = frozen;
    liveTimers.forEach(t => {
        if (frozen) {
            window.clearTimeout(t.h);
            t.left = Math.max(0, t.left - (Date.now() - t.at));
        } else {
            arm(t);
        }
    });
    if (frozen) {
        document.documentElement.setAttribute("data-frozen", "");
    } else {
        document.documentElement.removeAttribute("data-frozen");
    }
};
export const playScene = (call: SceneCall) => window.dispatchEvent(new CustomEvent(SCENE_EVENT, { detail: call }));

// seconds
/** when the cleaner may whistle again (ms): the pause between his tunes goes on from one lobby to the next */
let whistleNext = 0;
const WHISTLE_PAUSE_S = 5;
const DUR: { [id: string]: number } = { bulb: 30, window: 9, windowClose: 7, painter: 6.5, mopL: 9, mopR: 9, mopT: 8.5, plant: 14 };
// The gardener waters 2 to 4 plants of the lobby, one after another: he walks in (3 s), and at every plant he stands (pour from 0.4 s to 3.4 s of its 4.6 s), then
// steps to the next; after the last one he walks out (2.5 s). All the beats of the walk, the can and the water are placed on this one clock.
export const GARDEN_IN_S = 3;
export const GARDEN_STEP_S = 4.6;
export const GARDEN_OUT_S = 2.5;
export const gardenSeconds = (n: number): number => GARDEN_IN_S + n * GARDEN_STEP_S + GARDEN_OUT_S;
/** the moment (s from the start) the gardener stands at his k-th plant */
export const gardenAt = (k: number): number => GARDEN_IN_S + k * GARDEN_STEP_S;
// the wet patch of the mop comes in seven shapes; most of the patches of a building have its main shape (game/variety.ts)
import { lookFor } from "../../game/variety";
export const PUDDLES = 7;
const nextPuddle = (): number => lookFor("puddle", Math.random());
const WET_PAINT_S = 45; // how long the sign stays after the last stroke
/** how long the guest is away from the queue (the whole walk: to the window, a look at the sky, back) */
export const DUR_WINDOW = DUR.window;
const WINDOW_OPEN_S: [number, number] = [70, 120]; // how long a window stays open before somebody closes it

export interface FloorScene {
    active: { id: string; key: number; at: number; to: number; atPx?: number; cross: number; color?: string; stops?: number[]; dur?: number; out?: string; guest?: number } | null;
    winOpen: number | null; // the window that is open now (0 or 1)
    paintColor: string | null; // the color of the railing of this flight (null: bare)
    signAt: number | null; // the "wet floor" sign of the cleaner (percent of the lobby)
    puddleV: number; // which of the seven shapes of the wet patch
    puddleAt: number | null; // the wet patch he leaves where he mopped (percent of the lobby): it goes together with the sign
    wet: boolean; // the sign "Wet paint" is up (while the painter works and for a while after)
    plants: PlantSpot[]; // the plants of this lobby (they stand there all run)
    watered: number[]; // for every plant: counts up every time the gardener has just watered it
    pursed: boolean; // the cleaner whistles: his lips are pursed now (it alternates with the plain face while the tune lasts)
}

/** a floor listens for the scenes meant for it; `windows` are the middles of its windows (percent of the lobby) */
/** a guest of the queue who may go to the window: his id and where he stands (percent of the lobby) */
export interface Waiter {
    id: number;
    at: number;
}
export const useFloorScene = (floorNumber: number, side: "left" | "right", windows: number[], lampAt: number, floors: number, crossPx = 52, inDemo = false, waiters: Waiter[] = []): FloorScene => {
    const [active, setActiveState] = useState<FloorScene["active"]>(null);
    const activeRef = useRef<FloorScene["active"]>(null);
    const setActive = (a: FloorScene["active"]) => {
        activeRef.current = a;
        setActiveState(a);
    };
    const [winOpen, setWinOpen] = useState<number | null>(null);
    const [paintColor, setPaintColor] = useState<string | null>(inDemo ? null : coat);
    const plants = plantsIn(floorNumber, side, inDemo);
    const [watered, setWatered] = useState<number[]>([]);
    const [wet, setWet] = useState(false);
    const [signAt, setSignAt] = useState<number | null>(null);
    const [puddleAt, setPuddleAt] = useState<number | null>(null);
    const [puddleV, setPuddleV] = useState(0);
    const [pursed, setPursed] = useState(false);
    const busy = useRef(false);
    const resumeRef = useRef<(() => void) | null>(null); // how the scene that is going on is begun again after a fire alarm
    const alarmOn = useRef(false);
    const deferred = useRef<(() => void)[]>([]);
    const open = useRef<number | null>(null);
    const timers = useRef<SceneTimer[]>([]);
    const key = useRef(0);
    const later = (fn: () => void, s: number) => timers.current.push(sceneAfter(fn, s));
    const stateRef = useRef<{ windows: number[]; waiters: Waiter[] }>({ windows, waiters });
    stateRef.current = { windows, waiters };

    useEffect(() => {
        const go = (id: string, at: number, to: number, atPx?: number, color?: string, extra?: { stops: number[]; dur: number; out?: string }, guest?: number) => {
            // the lamp burning out is a recorded sample (nothing without it), the window is synthesized
            const heard = id === "bulb" ? "bulb" : "";
            if (heard) {
                playAt(heard, side);
            }
            busy.current = true;
            setActive({ id, key: ++key.current, at, to, atPx, cross: crossPx, color, guest, ...extra });
            later(() => {
                busy.current = false;
                resumeRef.current = null;
                setActive(null);
            }, extra ? extra.dur : DUR[id]);
        };
        const onScene = (e: Event) => {
            const c = (e as CustomEvent).detail as SceneCall;
            if (!c || c.floor !== floorNumber || c.side !== side || !!c.demo !== inDemo) {
                return;
            }
            if (busy.current) {
                if (c.chain) {
                    later(() => onScene(e), 1.5); // the next stop of a long job waits until this floor is free
                }
                return;
            }
            if (alarmOn.current) {
                return; // nobody begins anything during a fire alarm
            }
            resumeRef.current = () => playScene({ ...c, force: false });
            const w = stateRef.current.windows;
            if (c.id === "window") {
                if (!w.length) {
                    return;
                }
                if (open.current !== null) {
                    if (c.force) {
                        close(open.current); // the lab: the open window is closed now
                    }
                    return;
                }
                // The one who opens it is an ordinary guest of the queue (the same body, the same color of his floor): he steps out of the line to the
                // window, looks at the sky and steps back to his place. Nobody waiting on this side: no scene.
                const who = stateRef.current.waiters;
                if (!who.length) {
                    return;
                }
                let idx = 0;
                let guest = who[0];
                let best = Infinity;
                w.forEach((x, n) =>
                    who.forEach(q => {
                        if (Math.abs(q.at - x) < best) {
                            best = Math.abs(q.at - x);
                            idx = n;
                            guest = q;
                        }
                    })
                );
                open.current = idx;
                go("window", 4, w[idx], undefined, undefined, undefined, guest.id);
                later(() => setWinOpen(idx), 3.2);
                // the creak begins as the sash starts to slide up (the recording starts with the animation)
                later(() => playAt("windowOpen", side), 3.2);
                // much later somebody else closes it
                later(() => {
                    if (busy.current) {
                        // somebody is in the middle of something: a little later
                        later(() => close(idx), 12);
                    } else {
                        close(idx);
                    }
                    // (the catalog scene cannot wait a minute and more: there he comes right after the opener has gone)
                }, inDemo ? DUR.window + 1.5 : WINDOW_OPEN_S[0] + Math.random() * (WINDOW_OPEN_S[1] - WINDOW_OPEN_S[0]));
            } else if (c.id === "painter") {
                // a flight that is painted already is painted over in the color of this visit (the old one shows until the brush comes)
                const color = c.color || nextCoat(inDemo);
                go("painter", 0, 0, undefined, color);
                setWet(true);
                later(() => setWet(false), DUR.painter + WET_PAINT_S);
                later(() => setPaintColor(color), DUR.painter - 0.3);
                // on to the next flight; after the last one he walks to the elevator and rides down
                later(() => {
                    if (floorNumber + 2 < floors) {
                        playScene({ demo: inDemo, id: "painter", floor: floorNumber + 1, side: "left", chain: true, color });
                    } else {
                        if (!inDemo) {
                            coat = color; // the whole building has this color now: floors built later get it too
                        }
                        window.dispatchEvent(new CustomEvent(PAINTER_DONE_EVENT, { detail: { floor: floorNumber + 1 } }));
                    }
                }, DUR.painter);
            } else if (c.id === "bulb") {
                go("bulb", 4, lampAt);
            } else if (c.id === "mop") {
                // The cleaner mops every floor, both lobbies: the left one (he comes in from outside, or down from the stairs), then the
                // right one (across the hall), then he takes the stairs to the next floor. His bucket stands next to him while he mops.
                const step = c.step || "L";
                const spot = 30 + Math.random() * 26;
                const top = floorNumber >= floors - 1;
                if (step === "T") {
                    go("mopT", 100, 0);
                    later(() => playScene({ demo: inDemo, id: "mop", step: "L", floor: floorNumber + 1, side: "left", chain: true }), DUR.mopT);
                } else {
                    go(step === "L" ? "mopL" : "mopR", step === "L" ? 3 : 0, spot, step === "L" && floorNumber > 0 ? STAIR_X + stairW() : undefined);
                    const dur = step === "L" ? DUR.mopL : DUR.mopR;
                    // he whistles all the time he cleans the building: a tune, five seconds of silence, the next tune (it goes on from lobby to lobby);
                    // the fire alarm stops it (the scene is cancelled and the whistle is cut off)
                    const t0 = Date.now();
                    const tune = (delayS: number) =>
                        later(() => {
                            const left = dur - (Date.now() - t0) / 1000;
                            if (left < 2.5) {
                                return;
                            }
                            const sec = Math.min(6, left - 0.3);
                            if (!whistle(sec)) {
                                tune(1); // no sample yet, or the sound is frozen: try again soon
                                return;
                            }
                            whistleNext = Date.now() + (sec + WHISTLE_PAUSE_S) * 1000;
                            // while the tune lasts the pursed lips and the plain face take turns
                            const until = Date.now() + sec * 1000;
                            const flip = (on: boolean) => {
                                if (Date.now() > until || isSoundFrozen()) {
                                    setPursed(false);
                                    return;
                                }
                                setPursed(on);
                                later(() => flip(!on), on ? 0.2 + Math.random() * 0.35 : 0.15 + Math.random() * 0.25);
                            };
                            flip(true);
                            tune(sec + WHISTLE_PAUSE_S);
                        }, delayS);
                    tune(Math.max(0.6, (whistleNext - Date.now()) / 1000));
                    // the sign of the wet floor stays where he mopped, a while after he is gone
                    later(() => setSignAt(spot + 9), dur * 0.24);
                    later(() => setSignAt(null), dur + 40);
                    // the wet patch of the mop: it appears as he mops and dries (goes) together with the sign
                    later(() => {
                        setPuddleV(nextPuddle());
                        setPuddleAt(spot);
                    }, dur * 0.24);
                    later(() => setPuddleAt(null), dur + 40);
                    later(() => {
                        if (step === "L") {
                            playScene({ demo: inDemo, id: "mop", step: "R", floor: floorNumber, side: "right", chain: true });
                        } else if (!top) {
                            playScene({ demo: inDemo, id: "mop", step: "T", floor: floorNumber, side: "left", chain: true });
                        } else {
                            // the last lobby: he rides down in the elevator like everybody else
                            window.dispatchEvent(new CustomEvent(PAINTER_DONE_EVENT, { detail: { floor: floorNumber, kit: "mop" } }));
                        }
                    }, dur);
                }
            } else if (c.id === "plant") {
                if (!plants.length) {
                    return; // no plants in this lobby
                }
                // the gardener waters a plant: he goes to it, stands next to it and pours; the can tilts and the water runs. Then, if he has more
                // to water (2 to 4 in all), he walks on to the next lobby that has a plant (up the stairs when it is on the next floor)
                const toWater = c.left === undefined ? Math.floor(2 + Math.random() * 3) : c.left + 1; // plants to water, this one included
                const next = toWater > 1 ? nextPlantLobby(floorNumber, side, floors, inDemo) : null;
                const stairsIn = c.from === "stairs" && side === "left" && floorNumber > 0;
                const from = stairsIn ? 3 : c.from === "edge" ? 3 : Math.random() < 0.5 ? 3 : 93;
                const dur = gardenSeconds(1);
                // on his way out: across the shaft block to the right lobby, or to the stairs (the next plant is on a higher floor)
                const out = !next ? undefined : next.floor === floorNumber ? "calc(100% + " + crossPx + "px)" : side === "left" ? STAIR_X + stairW() + "px" : "-" + crossPx + "px";
                go("plant", from, plants[0].at, stairsIn ? STAIR_X + stairW() : undefined, undefined, { stops: [plants[0].at], dur, out });
                // the water is heard as it is poured (the can has tilted at 0.7 s); the plant perks up a moment later
                later(() => playAt("plant", side), gardenAt(0) + 0.55);
                later(() => setWatered(w => [(w[0] || 0) + 1]), gardenAt(0) + 1.2);
                if (next) {
                    const travel = 1.5 + 3 * next.gap;
                    later(
                        () => playScene({ demo: inDemo, id: "plant", floor: next.floor, side: next.side, chain: true, left: toWater - 2, from: next.floor === floorNumber ? "edge" : "stairs" }),
                        dur + travel
                    );
                }
            }
        };
        const close = (idx: number) => {
            const w = stateRef.current.windows;
            if (open.current !== idx) {
                return;
            }
            if (alarmOn.current) {
                deferred.current.push(() => close(idx)); // the one who shuts the window comes after the alarm
                return;
            }
            busy.current = true;
            resumeRef.current = () => close(idx);
            setActive({ id: "windowClose", key: ++key.current, at: 96, to: w[idx] ?? 50, cross: crossPx });
            later(() => setWinOpen(null), 3.2);
            // the sash slides down for 1.6 s from 3.2 s: the recording ends when it has shut (and begins as early as it needs to for that)
            later(() => playAt("windowClose", side), Math.max(0, 4.8 - soundLength("windowClose")));
            later(() => {
                busy.current = false;
                open.current = null;
                setActive(null);
            }, DUR.windowClose);
        };
        // the fire alarm: whoever is at work here (the cleaner, the painter, the caretaker, the gardener, the man at the window) goes down
        // like everybody else, and after the alarm comes back and begins again where he was
        const onAlarm = () => {
            if (inDemo) {
                return;
            }
            alarmOn.current = true;
            if (!busy.current) {
                return;
            }
            const call = activeRef.current;
            const resume = resumeRef.current;
            const wasOpen = open.current;
            const id = call ? call.id : "";
            timers.current.forEach(sceneCancel);
            timers.current = [];
            busy.current = false;
            resumeRef.current = null;
            setActive(null);
            setPursed(false);
            stopSound("whistle", 0.2);
            whistleNext = 0;
            const kit = id === "painter" ? "paint" : id.startsWith("mop") ? "mop" : "plain";
            window.dispatchEvent(new CustomEvent("lift-worker-evac", { detail: { floor: floorNumber, kit } }));
            if (id === "window") {
                open.current = null; // the window he was opening stays shut: he opens it again later
                setWinOpen(null);
            } else if (id !== "windowClose" && wasOpen !== null) {
                deferred.current.push(() => close(wasOpen)); // the close timer of a window that stands open was cleared with the rest
            }
            if (resume) {
                deferred.current.push(resume);
            }
        };
        const onOver = () => {
            if (!alarmOn.current) {
                return;
            }
            alarmOn.current = false;
            const todo = deferred.current;
            deferred.current = [];
            // they come back from outside one after another
            todo.forEach(fn => later(fn, 12 + Math.random() * 14));
        };
        window.addEventListener("lift-alarm-start", onAlarm);
        window.addEventListener("lift-alarm-over", onOver);
        window.addEventListener(SCENE_EVENT, onScene);
        return () => {
            window.removeEventListener("lift-alarm-start", onAlarm);
            window.removeEventListener("lift-alarm-over", onOver);
            window.removeEventListener(SCENE_EVENT, onScene);
            timers.current.forEach(sceneCancel);
            timers.current = [];
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [floorNumber, side]);

    return { active, winOpen, paintColor, plants, watered, wet, signAt, puddleAt, puddleV, pursed };
};

// ---- the pieces --------------------------------------------------------------------------------------------------------------

// there and back: walks from --a to --b, stays a while (from p1 to p2 of the time), walks back
const errands: { [k: string]: ReturnType<typeof keyframes> } = {};
const errandFor = (p1: string, p2: string) =>
    errands[p1 + p2] ||
    (errands[p1 + p2] = keyframes`
        0% { left: var(--a); opacity: 0; }
        4% { opacity: 1; }
        ${p1} { left: var(--b); }
        ${p2} { left: var(--b); }
        96% { opacity: 1; }
        100% { left: var(--a); opacity: 0; }
    `);
// the lamp: walks to the ladder, climbs until the head touches the ceiling, changes the bulb, climbs down, walks back
const bulbTrip = keyframes`
    /* the lamp dies at 2.5 s of 30; he comes only after a long dark wait (10 s), is at the ladder at 14 s, the head at the ceiling at 16.5 s */
    0%, 32% { left: var(--a); bottom: 0; opacity: 0; }
    34% { left: var(--a); bottom: 0; opacity: 1; }
    47% { left: var(--b); bottom: 0; }
    55% { left: var(--b); bottom: calc(100% - 35px); }
    67% { left: var(--b); bottom: calc(100% - 35px); }
    75% { left: var(--b); bottom: 0; }
    96% { left: var(--a); bottom: 0; opacity: 1; }
    100% { left: var(--a); bottom: 0; opacity: 0; }
`;
const signShow = keyframes`
    0%, 24% { opacity: 0; }
    30%, 84% { opacity: 1; }
    92%, 100% { opacity: 0; }
`;
const potHold = keyframes`
    0%, 27% { opacity: 1; }
    29%, 100% { opacity: 0; }
`;
const canHold = keyframes`
    0%, 27% { opacity: 0; transform: rotate(0); }
    29% { opacity: 1; transform: rotate(0); }
    38%, 66% { opacity: 1; transform: rotate(38deg); }
    76%, 100% { opacity: 1; transform: rotate(0); }
`;
// ---- the gardener: one clock for the walk, the can and the water (see gardenAt) ----
const gp = (t: number, n: number) => ((t / gardenSeconds(n)) * 100).toFixed(2) + "%";
const gardenWalks: { [n: number]: ReturnType<typeof keyframes> } = {};
/** walks in from --a to the first plant (--b0), stands at each one (--b0 .. --b3) from the moment he is there until he has done pouring, and walks out to --a */
const gardenWalk = (n: number) => {
    if (!gardenWalks[n]) {
        let body = `0% { left: var(--a); opacity: 0; } ${gp(0.4, n)} { opacity: 1; }`;
        for (let k = 0; k < n; k++) {
            body += ` ${gp(gardenAt(k), n)} { left: var(--b${k}); } ${gp(gardenAt(k) + 3.8, n)} { left: var(--b${k}); }`;
        }
        body += ` ${gp(gardenSeconds(n) - 0.4, n)} { opacity: 1; } 100% { left: var(--z, var(--a)); opacity: 0; }`;
        gardenWalks[n] = keyframes`${body}`;
    }
    return gardenWalks[n];
};
const gardenCans: { [n: number]: ReturnType<typeof keyframes> } = {};
/** the can: in his hand from the first plant on, tilted (to pour) from 0.4 s to 3.4 s at every plant */
const gardenCan = (n: number) => {
    if (!gardenCans[n]) {
        let body = `0%, ${gp(gardenAt(0) - 0.6, n)} { opacity: 0; transform: rotate(0); } ${gp(gardenAt(0) - 0.4, n)} { opacity: 1; transform: rotate(0); }`;
        for (let k = 0; k < n; k++) {
            body += ` ${gp(gardenAt(k) + 0.4, n)} { transform: rotate(0); } ${gp(gardenAt(k) + 0.8, n)} { transform: rotate(40deg); } ${gp(gardenAt(k) + 3.2, n)} { transform: rotate(40deg); } ${gp(gardenAt(k) + 3.6, n)} { transform: rotate(0); }`;
        }
        body += " 100% { opacity: 1; transform: rotate(0); }";
        gardenCans[n] = keyframes`${body}`;
    }
    return gardenCans[n];
};
const gardenWaters: { [n: number]: ReturnType<typeof keyframes> } = {};
/** the water: runs only while the can is tilted (from 0.8 s to 3.2 s at every plant) */
const gardenWater = (n: number) => {
    if (!gardenWaters[n]) {
        let body = "0% { opacity: 0; }";
        for (let k = 0; k < n; k++) {
            body += ` ${gp(gardenAt(k) + 0.75, n)} { opacity: 0; } ${gp(gardenAt(k) + 0.85, n)} { opacity: 1; } ${gp(gardenAt(k) + 3.15, n)} { opacity: 1; } ${gp(gardenAt(k) + 3.25, n)} { opacity: 0; }`;
        }
        body += " 100% { opacity: 0; }";
        gardenWaters[n] = keyframes`${body}`;
    }
    return gardenWaters[n];
};
const streamFlow = keyframes`
    from { background-position: 0 0; }
    to { background-position: 0 8px; }
`;
const sweep = keyframes`
    from { transform: rotate(-22deg); }
    to { transform: rotate(22deg); }
`;
const mopTrip = keyframes`
    0% { left: var(--a); opacity: var(--os, 0); }
    4% { opacity: 1; }
    24% { left: var(--b); }
    78% { left: var(--b); }
    96% { opacity: 1; }
    100% { left: var(--c); opacity: var(--oe, 0); }
`;
// he works the floor with the mop from side to side, only while he stands at his spot
const scrub = keyframes`
    0%, 26% { transform: translateX(0); }
    30% { transform: translateX(-9px); }
    34% { transform: translateX(9px); }
    38% { transform: translateX(-9px); }
    42% { transform: translateX(9px); }
    46% { transform: translateX(-9px); }
    50% { transform: translateX(9px); }
    54% { transform: translateX(-9px); }
    58% { transform: translateX(9px); }
    62% { transform: translateX(-9px); }
    66% { transform: translateX(9px); }
    70% { transform: translateX(-9px); }
    76%, 100% { transform: translateX(0); }
`;
const bucketHand = keyframes`
    0%, 24% { opacity: 1; }
    26%, 76% { opacity: 0; }
    78%, 100% { opacity: 1; }
`;
const bucketFloor = keyframes`
    0%, 24% { opacity: 0; }
    26%, 76% { opacity: 1; }
    78%, 100% { opacity: 0; }
`;
const unhide = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;
const across = keyframes`
    0% { left: var(--a); opacity: var(--os, 0); }
    6% { opacity: 1; }
    94% { opacity: 1; }
    100% { left: var(--b); opacity: 0; }
`;
const rise = keyframes`
    0%, 43% { opacity: 0; }
    47%, 76% { opacity: 1; }
    80%, 100% { opacity: 0; }
`;
const fade = keyframes`
    0% { opacity: 0; }
    8%, 88% { opacity: 1; }
    100% { opacity: 0; }
`;
const shake = keyframes`
    from { transform: translateX(-1px) rotate(-8deg); }
    to { transform: translateX(1px) rotate(8deg); }
`;
const climb = keyframes`
    from { left: var(--x0); bottom: 0; }
    to { left: var(--x1); bottom: 100%; }
`;
// the red follows the painter: the edge of the paint is where his brush is (the flight leans one way on even floors, the other on odd ones)
const revealRight = keyframes`
    from { clip-path: inset(0 calc(100% - 11px) 0 0); }
    to { clip-path: inset(0 calc(100% - 51px) 0 0); }
`;
const revealLeft = keyframes`
    from { clip-path: inset(0 0 0 43px); }
    to { clip-path: inset(0 0 0 3px); }
`;

export const Walker = styled.div<{ s: number; mode: "errand" | "across" | "bulb" | "mop" | "garden"; p1?: string; p2?: string; stops?: number }>`
    position: absolute;
    bottom: 0;
    z-index: 3;
    pointer-events: none;
    margin-left: -5px;
    ${props => css`animation: ${props.mode === "across" ? across : props.mode === "bulb" ? bulbTrip : props.mode === "mop" ? mopTrip : props.mode === "garden" ? gardenWalk(props.stops || 2) : errandFor(props.p1 || "28%", props.p2 || "70%")} ${props.s}s linear both;`}
`;

// the ladder under the lamp: it is there while the lamp is being changed
export const Ladder = styled.div<{ s: number }>`
    position: absolute;
    bottom: 0;
    top: 0;
    width: 12px;
    margin-left: -6px;
    border-left: 2px solid #b08a4a;
    border-right: 2px solid #b08a4a;
    background: repeating-linear-gradient(transparent 0 5px, #b08a4a 5px 7px);
    transform: skewX(-6deg);
    animation: ${rise} ${props => props.s}s linear both;
    pointer-events: none;
    z-index: 2;
`;

export const PaintRail = styled.div<{ done: boolean; s: number; flip: boolean }>`
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    pointer-events: none;
    ${props => (props.done ? "" : css`animation: ${props.flip ? revealLeft : revealRight} ${props.s}s linear both;`)}
`;

export const Climber = styled.div<{ s: number; up: boolean; d?: number }>`
    position: absolute;
    left: 2px;
    width: 48px;
    top: 0;
    bottom: 0;
    z-index: 3;
    pointer-events: none;
    > i {
        position: absolute;
        width: 0;
        height: 0;
        --x0: ${props => (props.up ? STAIR_X + stairW() : STAIR_X) - 2}px;
        --x1: ${props => (props.up ? STAIR_X : STAIR_X + stairW()) - 2}px;
        ${props =>
            props.d
                ? css`animation: ${climb} ${props.s}s linear ${props.d}s both, ${unhide} 0.01s linear ${props.d}s both;`
                : css`animation: ${climb} ${props.s}s linear both;`}
    }
`;

// ---- what one floor draws ---------------------------------------------------------------------------------------------------

// what the cleaner, the gardener hold: a mop (it sweeps), a pot, a watering can
export const MopKit = styled.i`
    position: absolute;
    left: 11px;
    /* the pole is held at the hand, below the chin: it must not cover the face (the head ends at 12 px) */
    top: 15px;
    width: 2px;
    height: 21px;
    background: #b08a4a;
    transform-origin: 50% 0;
    animation: ${sweep} 0.7s ease-in-out infinite alternate;
    pointer-events: none;
    &::after {
        content: "";
        position: absolute;
        left: -3px;
        bottom: -2px;
        width: 8px;
        height: 5px;
        border-radius: 0 0 3px 3px;
        background: #cfd6dc;
    }
`;
// the cleaner's bucket: in his hand while he walks (s = 0: always), on the floor next to him while he mops
const bucketCss = `
    width: 8px;
    height: 8px;
    background: linear-gradient(#6fb6e8 0 2px, #8c939c 2px);
    clip-path: polygon(0 0, 100% 0, 85% 100%, 15% 100%);
    border-radius: 0 0 2px 2px;
`;
export const BucketHand = styled.i<{ s: number }>`
    position: absolute;
    left: -5px;
    top: 25px;
    ${bucketCss}
    pointer-events: none;
    ${props => (props.s ? css`animation: ${bucketHand} ${props.s}s linear both;` : "")}
`;
export const FloorBucket = styled.div<{ s: number }>`
    position: absolute;
    bottom: 0;
    ${bucketCss}
    width: 9px;
    height: 9px;
    opacity: 0;
    animation: ${bucketFloor} ${props => props.s}s linear both;
    pointer-events: none;
    z-index: 2;
`;
const Sweep = styled.div<{ s: number }>`
    animation: ${scrub} ${props => props.s}s ease-in-out both;
`;
const Kit = styled.i<{ s: number }>`
    position: absolute;
    left: 1px;
    top: 18px;
    width: 12px;
    height: 10px;
    pointer-events: none;
`;
export const PotKit = styled(Kit)`
    animation: ${potHold} ${props => props.s}s linear both;
    &::before {
        content: "";
        position: absolute;
        left: 2px;
        bottom: 0;
        width: 8px;
        height: 6px;
        background: #c2603a;
        border-radius: 0 0 2px 2px;
    }
    &::after {
        content: "";
        position: absolute;
        left: 1px;
        top: -2px;
        width: 10px;
        height: 6px;
        border-radius: 50%;
        background: #43a047;
    }
`;
export const CanKit = styled(Kit)<{ pours?: number }>`
    left: 7px;
    opacity: 0;
    transform-origin: 30% 80%;
    animation: ${props => (props.pours ? gardenCan(props.pours) : canHold)} ${props => props.s}s ease-in-out both;
    &::before {
        content: "";
        position: absolute;
        left: 0;
        bottom: 0;
        width: 7px;
        height: 6px;
        background: #3d8b6a;
        border-radius: 1px;
    }
    &::after {
        content: "";
        position: absolute;
        left: 6px;
        bottom: 3px;
        width: 6px;
        height: 2px;
        background: #3d8b6a;
        transform: rotate(-25deg);
    }
`;
/** the water from the spout of the can onto the plant: a bright stream that runs down (stripes that move), with a splash at its foot; it runs only while the can is tilted */
export const WaterStream = styled.i<{ s: number; pours: number }>`
    position: absolute;
    left: 15px;
    top: 24px;
    width: 3px;
    height: 12px;
    opacity: 0;
    pointer-events: none;
    z-index: 4;
    border-radius: 1px;
    background: repeating-linear-gradient(#bfe9ff 0 3px, #3fa7e8 3px 5px);
    box-shadow: 0 0 3px 1px rgba(111, 200, 255, 0.85);
    animation: ${props => gardenWater(props.pours)} ${props => props.s}s linear both, ${streamFlow} 0.2s linear infinite;
    &::after {
        content: "";
        position: absolute;
        left: -4px;
        bottom: -2px;
        width: 11px;
        height: 3px;
        border-radius: 50%;
        background: rgba(191, 233, 255, 0.9);
    }
`;
const puddleIn = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;
// the wet patch left by the mop: a soft, pale blue stain on the floor (it is removed together with the "wet floor" sign)
export const Puddle = styled.div`
    position: absolute;
    bottom: 0;
    width: 46px;
    height: 4px;
    margin-left: -23px;
    border-radius: 50%;
    background: rgba(111, 182, 232, 0.28);
    box-shadow: 14px -1px 0 -1px rgba(111, 182, 232, 0.2), -16px 0 0 -1px rgba(111, 182, 232, 0.2);
    pointer-events: none;
    z-index: 1;
    animation: ${puddleIn} 2s ease-in both;
    /* seven shapes: 0 a long patch with two side drops, 1 a round pool, 2 a thin streak, 3 two blobs, 4 a trail of drops, 5 a wide pool with a pale rim, 6 slanted mop strokes */
    &[data-v="1"] { width: 26px; height: 5px; margin-left: -13px; box-shadow: none; }
    &[data-v="2"] { width: 62px; height: 3px; margin-left: -31px; box-shadow: 18px 1px 0 -1px rgba(111, 182, 232, 0.16); }
    &[data-v="3"] { width: 20px; height: 4px; margin-left: -10px; box-shadow: 24px 1px 0 0 rgba(111, 182, 232, 0.24); }
    &[data-v="4"] { width: 9px; height: 3px; margin-left: -4px; box-shadow: -18px 0 0 -1px rgba(111, 182, 232, 0.26), 13px 1px 0 0 rgba(111, 182, 232, 0.26), 26px 0 0 -1px rgba(111, 182, 232, 0.22), -32px 1px 0 -2px rgba(111, 182, 232, 0.2); }
    &[data-v="5"] { width: 56px; height: 6px; margin-left: -28px; box-shadow: none; background: radial-gradient(ellipse, rgba(111, 182, 232, 0.34), rgba(111, 182, 232, 0.2) 62%, rgba(111, 182, 232, 0.08)); }
    &[data-v="6"] { width: 34px; height: 4px; margin-left: -17px; transform: skewX(-32deg); box-shadow: 9px -2px 0 -1px rgba(111, 182, 232, 0.2), -10px 2px 0 -1px rgba(111, 182, 232, 0.18); }
`;
export const WetSign = styled.div<{ s: number }>`
    position: absolute;
    bottom: 0;
    width: 9px;
    height: 13px;
    margin-left: -4px;
    background: #ffd21f;
    clip-path: polygon(50% 0, 100% 100%, 0 100%);
    pointer-events: none;
    z-index: 2;
    ${props => (props.s ? css`opacity: 0; animation: ${signShow} ${props.s}s linear both;` : "")}
`;
// the plant that somebody has brought: it stays
// the sign next to the stairs while the paint is wet
export const WetPaint = styled.div`
    position: absolute;
    left: 48px;
    bottom: 0;
    width: 25px;
    height: 14px;
    box-sizing: border-box;
    padding-top: 2px;
    background: #fff3b0;
    border: 1px solid #b38f00;
    border-radius: 2px;
    color: #7a1b1b;
    font: 700 5.5px/6px "Arial Narrow", Arial, sans-serif;
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 0.2px;
    pointer-events: none;
    z-index: 2;
    &::before,
    &::after {
        content: "";
        position: absolute;
        bottom: -3px;
        width: 1px;
        height: 3px;
        background: #6b6b6b;
    }
    &::before {
        left: 4px;
    }
    &::after {
        right: 4px;
    }
`;

const perk = keyframes`
    0% { transform: scale(1); filter: none; }
    35% { transform: scale(1.12, 1.18); filter: brightness(1.25) saturate(1.3); }
    100% { transform: scale(1); filter: none; }
`;
const drops = keyframes`
    0% { opacity: 0; transform: translateY(-10px); }
    30% { opacity: 1; }
    100% { opacity: 0; transform: translateY(3px); }
`;
// the potted plants of the building: seven models (see game/plants.ts); every one has the pot in ::before and the plant in ::after
const plantLook = (model: number) => {
    switch (model) {
        case 1: // a tall ficus: a thin trunk with a round crown, in a white pot
            return css`
                height: 27px;
                &::before {
                    left: 3px;
                    width: 8px;
                    height: 7px;
                    background: #e8e2d6;
                    border: 1px solid #b9b2a2;
                    box-sizing: border-box;
                }
                &::after {
                    left: 0;
                    bottom: 6px;
                    width: 14px;
                    height: 21px;
                    background: radial-gradient(circle at 50% 24%, #2e7d32 0 5px, transparent 5.5px), radial-gradient(circle at 24% 40%, #43a047 0 4px, transparent 4.5px),
                        radial-gradient(circle at 76% 40%, #388e3c 0 4px, transparent 4.5px), linear-gradient(#6d4c41, #6d4c41) 50% 100% / 2px 13px no-repeat;
                }
            `;
        case 2: // a cactus with two arms and a pink flower, in a small clay pot
            return css`
                height: 21px;
                &::before {
                    left: 2px;
                    width: 8px;
                    height: 5px;
                }
                &::after {
                    left: 1px;
                    bottom: 4px;
                    width: 10px;
                    height: 17px;
                    background: radial-gradient(circle, #ff6f91 0 2px, transparent 2.5px) 50% 0 / 5px 5px no-repeat, linear-gradient(#4e9f55, #4e9f55) 50% 100% / 4px 13px no-repeat,
                        linear-gradient(#4e9f55, #4e9f55) 0 10px / 5px 2px no-repeat, linear-gradient(#4e9f55, #4e9f55) 0 6px / 2px 6px no-repeat,
                        linear-gradient(#4e9f55, #4e9f55) 100% 8px / 5px 2px no-repeat, linear-gradient(#4e9f55, #4e9f55) 100% 4px / 2px 6px no-repeat;
                }
            `;
        case 3: // flowers: red, yellow and pink blossoms on green stems, in a blue pot
            return css`
                height: 20px;
                &::before {
                    left: 2px;
                    width: 8px;
                    height: 6px;
                    background: #5d7fb5;
                }
                &::after {
                    left: 0;
                    bottom: 5px;
                    width: 12px;
                    height: 15px;
                    background: radial-gradient(circle at 20% 22%, #e53935 0 2.5px, transparent 3px), radial-gradient(circle at 52% 10%, #ffd54f 0 2.5px, transparent 3px),
                        radial-gradient(circle at 82% 28%, #f06292 0 2.5px, transparent 3px), linear-gradient(#43a047, #43a047) 20% 100% / 1px 11px no-repeat,
                        linear-gradient(#43a047, #43a047) 52% 100% / 1px 13px no-repeat, linear-gradient(#43a047, #43a047) 82% 100% / 1px 10px no-repeat,
                        radial-gradient(ellipse at 50% 100%, #2e7d32 0 5px, transparent 5.5px);
                }
            `;
        case 4: // a snake plant: stiff upright blades, in a dark gray pot
            return css`
                height: 24px;
                &::before {
                    left: 3px;
                    width: 8px;
                    height: 6px;
                    background: #50555d;
                }
                &::after {
                    left: 1px;
                    bottom: 5px;
                    width: 12px;
                    height: 19px;
                    background: linear-gradient(#3f8a4a, #3f8a4a) 8% 100% / 2px 12px no-repeat, linear-gradient(#5aa557, #5aa557) 28% 100% / 2px 17px no-repeat,
                        linear-gradient(#3f8a4a, #3f8a4a) 50% 100% / 2px 19px no-repeat, linear-gradient(#5aa557, #5aa557) 72% 100% / 2px 15px no-repeat,
                        linear-gradient(#3f8a4a, #3f8a4a) 92% 100% / 2px 10px no-repeat;
                }
            `;
        case 5: // a small palm: a slender trunk with three fronds, in a teal pot
            return css`
                height: 26px;
                &::before {
                    left: 3px;
                    width: 8px;
                    height: 6px;
                    background: #3f8f8a;
                }
                &::after {
                    left: 0;
                    bottom: 5px;
                    width: 14px;
                    height: 21px;
                    background: radial-gradient(ellipse 5px 2px at 18% 14%, #2f8f45 98%, transparent), radial-gradient(ellipse 5px 2px at 82% 14%, #2f8f45 98%, transparent),
                        radial-gradient(ellipse 4px 2.5px at 50% 4%, #4aa75a 98%, transparent), linear-gradient(#8a6a4a, #8a6a4a) 50% 100% / 2px 17px no-repeat;
                }
            `;
        case 6: // a rosette succulent in a round pink pot
            return css`
                height: 13px;
                &::before {
                    left: 2px;
                    width: 10px;
                    height: 5px;
                    background: #e7b7c5;
                    border-radius: 0 0 5px 5px;
                }
                &::after {
                    left: 1px;
                    bottom: 4px;
                    width: 12px;
                    height: 9px;
                    background: radial-gradient(ellipse 3px 4px at 20% 60%, #7fb8a4 98%, transparent), radial-gradient(ellipse 3px 4px at 80% 60%, #7fb8a4 98%, transparent),
                        radial-gradient(ellipse 3px 5px at 50% 40%, #93c9b4 98%, transparent), radial-gradient(ellipse 5px 2px at 50% 100%, #6aa690 98%, transparent);
                }
            `;
        default: // a leafy bush in a clay pot
            return css`
                &::before {
                    left: 2px;
                    width: 8px;
                    height: 7px;
                }
                &::after {
                    left: 0;
                    bottom: 6px;
                    width: 12px;
                    height: 11px;
                    background: radial-gradient(circle at 25% 60%, #4caf50 38%, transparent 41%), radial-gradient(circle at 75% 55%, #388e3c 38%, transparent 41%),
                        radial-gradient(circle at 50% 25%, #66bb6a 40%, transparent 43%);
                }
            `;
    }
};
export const Plant = styled.div<{ model: number; watered: number }>`
    position: absolute;
    bottom: 0;
    width: 14px;
    height: 17px;
    margin-left: -7px;
    pointer-events: none;
    z-index: 1;
    transform-origin: 50% 100%;
    ${props => (props.watered ? css`animation: ${perk} 1.8s ease-out;` : "")}
    &::before {
        content: "";
        position: absolute;
        bottom: 0;
        background: #c2603a;
        border-radius: 0 0 2px 2px;
    }
    &::after {
        content: "";
        position: absolute;
    }
    ${props => plantLook(props.model)}
    /* the drops of the watering can */
    i {
        position: absolute;
        left: 3px;
        top: -4px;
        width: 2px;
        height: 4px;
        border-radius: 50%;
        background: #6fb6e8;
        box-shadow: 4px 2px 0 #6fb6e8, 8px -1px 0 #6fb6e8;
        opacity: 0;
        animation: ${drops} 1.4s ease-in 2;
    }
`;

export const Figure: React.FC<{ color: string; kind?: "suit" | "engineer"; hat?: boolean; paint?: boolean; mop?: boolean; bucket?: number; pot?: number; can?: number; pours?: number; cap?: number; gear?: Gear; pursed?: boolean }> = ({ color, kind = "suit", hat, paint, mop, bucket, pot, can, pours, cap, gear, pursed }) => (
    <Dude kind={kind} style={{ display: "block" }}>
        <StickManStyled color={color}>
            <StickManHead>
                {hat ? <Hat /> : null}
                {pursed ? "😗" : "🙂"}
                {cap !== undefined ? <FlatCap tone={cap} /> : null}
                {gear ? <HeadGear gear={gear} /> : null}
                {paint ? <PaintKit /> : null}
                {mop ? <MopKit /> : null}
                {bucket !== undefined ? <BucketHand s={bucket} /> : null}
                {pot ? <PotKit s={pot} /> : null}
                {can ? <CanKit s={can} pours={pours} /> : null}
                {can && pours ? <WaterStream s={can} pours={pours} /> : null}
            </StickManHead>
        </StickManStyled>
        <s />
    </Dude>
);

/** the people of the scene that is going on in a lobby (the lamp, the window and the railing are drawn by the floor itself) */
export const LobbyScene: React.FC<{ scene: FloorScene["active"]; pursed?: boolean }> = ({ scene, pursed }) => {
    if (!scene) {
        return null;
    }
    const s = scene.dur || DUR[scene.id];
    const vars = { "--a": scene.at + "%", "--b": scene.to + "%" } as React.CSSProperties;
    switch (scene.id) {
        case "bulb":
            return (
                <>
                    <Walker key={scene.key} s={s} mode="bulb" style={{ ...vars, "--b": `calc(${scene.to}% - 15px)` } as React.CSSProperties}>
                        {/* the man in the bowler hat (the inspector) changes the bulb: the same dark suit as when he shuts the window */}
                        <Figure color="#2b2b30" gear="bowler" />
                    </Walker>
                    <Ladder s={s} style={{ left: `calc(${scene.to}% - 15px)` }} />
                </>
            );
        case "mopL":
        case "mopR":
            return (
                <>
                    <Walker
                        data-scene="cleaner"
                        key={scene.key}
                        s={s}
                        mode="mop"
                        style={{
                            "--a": scene.atPx !== undefined ? scene.atPx + "px" : scene.at + "%",
                            "--b": scene.to + "%",
                            // he leaves over the shaft block in full view: the left lobby ends where the right one begins, and the other way round
                            "--c": scene.id === "mopL" ? `calc(100% + ${scene.cross}px)` : `${-scene.cross}px`,
                            "--os": scene.id === "mopR" || scene.atPx !== undefined ? 1 : 0,
                            "--oe": 1
                        } as React.CSSProperties}
                    >
                        <Sweep s={s}>
                            <Figure color="#2f8f9d" cap={3} mop bucket={s} pursed={pursed} />
                        </Sweep>
                    </Walker>
                    <FloorBucket s={s} key={"b" + scene.key} style={{ left: "calc(" + scene.to + "% + 10px)" }} />
                </>
            );
        case "mopT":
            return (
                <Walker key={scene.key} s={2.5} mode="across" style={{ "--a": "100%", "--b": STAIR_X + stairW() + 3 + "px", "--os": 1 } as React.CSSProperties}>
                    <Figure color="#2f8f9d" cap={3} mop bucket={0} />
                </Walker>
            );
        case "plant":
            return (
                <Walker
                    data-scene="gardener"
                    key={scene.key}
                    s={s}
                    mode="garden"
                    stops={(scene.stops || [scene.to]).length}
                    style={{
                        ...vars,
                        ...(scene.atPx !== undefined ? { "--a": scene.atPx + "px" } : {}),
                        ...(scene.out ? { "--z": scene.out } : {}),
                        ...Object.assign({}, ...(scene.stops || [scene.to]).map((at, k) => ({ ["--b" + k]: `calc(${at}% - 12px)` })))
                    } as React.CSSProperties}
                >
                    <Figure color="#6a8f3a" gear="sun" can={s} pours={(scene.stops || [scene.to]).length} />
                </Walker>
            );
        case "window":
            return null; // the one who opens it is a guest of the queue: he walks as himself (Floor.tsx, StickManStyled)
        case "windowClose":
            return (
                <Walker key={scene.key} s={s} mode="errand" p1="40%" p2="62%" style={vars}>
                    {/* the man in the black bowler hat, in a dark suit, comes to shut it */}
                    <Figure color="#2b2b30" gear="bowler" />
                </Walker>
            );
        default:
            return null;
    }
};

/** the painter on the stairs and the red railing behind him */
export const StairScene: React.FC<{ scene: FloorScene["active"]; paintColor: string | null; wet: boolean; flip: boolean; Flight: React.ComponentType<any>; last: boolean }> = ({ scene, paintColor, wet, flip, Flight, last }) => {
    if (last) {
        return null;
    }
    const painting = !!scene && scene.id === "painter";
    const cleaning = !!scene && scene.id === "mopT";
    return (
        <>
            {cleaning ? (
                <Climber s={6} d={2.5} up={flip} key={"m" + scene!.key}>
                    <i>
                        <span style={{ position: "absolute", left: -2, bottom: 0 }}>
                            <Figure color="#2f8f9d" cap={3} mop bucket={0} />
                        </span>
                    </i>
                </Climber>
            ) : null}
            {wet ? <WetPaint>Wet paint</WetPaint> : null}
            {/* the coat that is there (it stays under the brush of the next one) */}
            {paintColor ? (
                <PaintRail done flip={flip} s={DUR.painter} key="done">
                    <Flight flip={flip} viewBox="0 0 100 100" preserveAspectRatio="none">
                        <line x1="0" y1="82" x2="100" y2="-4" stroke={paintColor} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                    </Flight>
                </PaintRail>
            ) : null}
            {painting ? (
                <PaintRail done={false} flip={flip} s={DUR.painter} key={scene!.key}>
                    <Flight flip={flip} viewBox="0 0 100 100" preserveAspectRatio="none">
                        <line x1="0" y1="82" x2="100" y2="-4" stroke={scene!.color || PAINT_COLORS[0]} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                    </Flight>
                </PaintRail>
            ) : null}
            {painting ? (
                <Climber s={DUR.painter} up={flip} key={"p" + scene!.key}>
                    <i>
                        <span style={{ position: "absolute", left: -2, bottom: 0 }}>
                            <Figure color="#f2f2f2" kind="engineer" paint gear="paper" />
                        </span>
                    </i>
                </Climber>
            ) : null}
        </>
    );
};
