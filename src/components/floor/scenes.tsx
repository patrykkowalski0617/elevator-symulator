import React, { useEffect, useRef, useState } from "react";
import styled, { css } from "styled-components";
import { keyframes } from "../../style_mixin/keyframes";
import { LiveFrame, useLiveFrames } from "../../style_mixin/liveFrames";
import { Dude } from "./FloorStyled";
import { PlantSpot, plantsIn } from "../../game/plants";
import { GardenPlan } from "../../game/gardener";
import { MOP_FLOORS } from "../../game/cleaner";
import { BowlerJob, BowlerWhat } from "../../game/bowler";
import { isSoundFrozen, isWhistlerSounding, keepWhistler, panOf, playAt, setWhistlerPan, soundLength, stopWhistler } from "../../game/sound";
import { StickManStyled, StickManHead, Hat, PaintKit, FlatCap, HeadGear, Gear } from "../stickman/StickManStyled";
import { lookFor } from "../../game/variety";
import { BUILDING, PERSON } from "../../layers";
import { ART, bucketArt, mopArt, svgBox } from "../../style_mixin/art";
import { t } from "../../i18n";

// SMALL SCENES IN THE BUILDING. A few of the little surprises (game/curiosities.ts) happen in the building itself: a lamp burns out
// and somebody changes it, somebody opens a window (and somebody else closes it a minute later), somebody paints the stair railing
// red, two people argue, somebody walks through with shopping. They are only for the eyes: they change nothing in the simulation.
// The game (or the test lab) sends the event, the floor that is meant plays it.

export const SCENE_EVENT = "lift-scene";
/** the gardener has just watered the plant of this lobby: { floor, side, demo } */
export const WATERED_EVENT = "lift-plant-watered";
export type SceneId = "bulb" | "window" | "painter" | "mop" | "plant";
export const SCENE_IDS: SceneId[] = ["bulb", "window", "painter", "mop", "plant"];
export interface SceneCall {
    id: SceneId;
    floor: number;
    side: "left" | "right";
    chain?: boolean; // the painter / the cleaner has just come from the floor or the lobby before
    step?: "L" | "R" | "T"; // the cleaner: mops the left lobby, then the right one, then goes up the stairs
    from?: number; // the cleaner: the first of the floors he mops (default: this floor)
    via?: "lift" | "stairs"; // the cleaner: how he has just got up to the first of them
    end?: number; // the cleaner: the last of the floors he mops (default: MOP_FLOORS floors from `from`, or the top)
    kit?: "paint" | "mop"; // what the one who comes down in the elevator carries
    color?: string; // the painter: the color of this job (the first flight draws it, the next ones get it)
    force?: boolean; // the test lab: play it again even if it has been played on this floor
    demo?: boolean; // meant for the small building of the catalog (the game ignores it; and the catalog ignores what is not marked)
}
export const PAINTER_DONE_EVENT = "lift-painter-done";
/** The man in the bowler hat is one man with one round (components/floor/Bowler.tsx): a lobby gives him a job ... */
export const BOWLER_JOB_EVENT = "lift-bowler-job"; // { kind, floor, side, at, demo }
/** ... and hears what he has done there */
export const BOWLER_AT_EVENT = "lift-bowler-at";
export type BowlerReport = BowlerJob & { demo: boolean; what: BowlerWhat | "away" };
export const RUN_RESET_EVENT = "lift-run-reset";
/** a new run: nobody of the staff is left in the building, the windows are shut and the lamps whole */
export const resetStaff = () => window.dispatchEvent(new CustomEvent(RUN_RESET_EVENT));
/** The cleaner is one man drawn over the whole building (components/floor/Cleaner.tsx): every lobby that he works in tells him where to go next */
export const CLEANER_STEP_EVENT = "lift-cleaner-step";
export interface CleanerStep {
    demo: boolean;
    floor: number;
    step: "L" | "R" | "T"; // the left lobby, the right lobby, the stairs up from the left lobby
    spot: number; // where he mops (percent of the lobby)
    dur: number; // seconds
    last: boolean; // the last lobby of his job: from here he goes to the elevator
    via?: "lift" | "stairs";
}
/** The painter is one man too (components/floor/Painter.tsx): every flight that he paints tells him to climb it */
export const PAINTER_STEP_EVENT = "lift-painter-step";
export interface PainterStep {
    demo: boolean;
    floor: number; // the foot of the flight
    dur: number; // seconds
    last: boolean; // the last flight: at its top he goes to the elevator
}
export const PAINTER_LIPS_EVENT = "lift-painter-lips";
/** the fire alarm sent him out while he mopped upstairs: he comes back through the street and rides up again (Game.tsx) */
export const CLEANER_CALL_EVENT = "lift-cleaner-call"; // { floor, end }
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
/** `demo`: a scene of the catalog's small buildings. It never waits for the freeze (the catalog freezes the game while it is open, and its
 *  buildings go on playing: their CSS is not paused, so their timers must not be either) */
export const sceneAfter = (fn: () => void, s: number, demo = false): SceneTimer => {
    const t: SceneTimer = { fn, left: s * 1000, at: 0, h: 0 };
    if (demo) {
        arm(t);
        return t;
    }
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
/** how many seconds a timer has still to run */
export const sceneLeft = (t: SceneTimer, demo = false): number => (sceneFrozen && !demo ? t.left : Math.max(0, t.left - (Date.now() - t.at))) / 1000;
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
const DUR: { [id: string]: number } = { window: 9, painter: 6.5, mopL: 9, mopR: 9, mopT: 10 }; // mopT: 4 s across the hall to the stairs, 6 s up the flight
// the wet patch of the mop comes in seven shapes; most of the patches of a building have its main shape (game/variety.ts)
export const PUDDLES = 7;
const nextPuddle = (): number => lookFor("puddle", Math.random());
const WET_PAINT_S = 45; // how long the sign stays after the last stroke
/** how long the guest is away from the queue (the whole walk: to the window, a look at the sky, back) */
export const DUR_WINDOW = DUR.window;
const WINDOW_OPEN_S: [number, number] = [70, 120]; // how long a window stays open before somebody closes it
const SASH_S = 1.6; // the sash slides down for this long
const DARK_S = 9.5; // the lamp dies, and only after a long dark wait does somebody set out to change it

export interface FloorScene {
    active: { id: string; key: number; at: number; to: number; atPx?: number; cross: number; color?: string; guest?: number } | null;
    winOpen: number | null; // the window that is open now (0 or 1)
    paintColor: string | null; // the color of the railing of this flight (null: bare)
    signAt: number | null; // the "wet floor" sign of the cleaner (percent of the lobby)
    puddleV: number; // which of the seven shapes of the wet patch
    puddleAt: number | null; // the wet patch he leaves where he mopped (percent of the lobby): it goes together with the sign
    wet: boolean; // the sign "Wet paint" is up (while the painter works and for a while after)
    plants: PlantSpot[]; // the plants of this lobby (they stand there all run)
    watered: number[]; // for every plant: counts up every time the gardener has just watered it
    ladder: boolean; // the ladder stands under the lamp
    relit: boolean; // the lamp that died has its new bulb
    lamp: { key: number; at: number; fixed?: boolean } | null; // the lamp has died (at: where it hangs); it is not a scene of its own: others work here meanwhile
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
    const [ladder, setLadder] = useState(false);
    const [relit, setRelit] = useState(false);
    const [lamp, setLampState] = useState<FloorScene["lamp"]>(null);
    const lampRef = useRef<FloorScene["lamp"]>(null);
    const setLamp = (l: FloorScene["lamp"]) => {
        lampRef.current = l;
        setLampState(l);
    };
    const busy = useRef(false);
    const resumeRef = useRef<(() => void) | null>(null); // how the scene that is going on is begun again after a fire alarm
    const alarmOn = useRef(false);
    const deferred = useRef<(() => void)[]>([]);
    const open = useRef<number | null>(null);
    const timers = useRef<SceneTimer[]>([]);
    const key = useRef(0);
    const later = (fn: () => void, s: number) => timers.current.push(sceneAfter(fn, s, inDemo));
    const stateRef = useRef<{ windows: number[]; waiters: Waiter[] }>({ windows, waiters });
    stateRef.current = { windows, waiters };
    // the height of the building now (it grows between the stages: a floor that was the top one when it was built is not the top for ever)
    const floorsRef = useRef(floors);
    floorsRef.current = floors;

    useEffect(() => {
        const go = (id: string, at: number, to: number, atPx?: number, color?: string, guest?: number) => {
            busy.current = true;
            setActive({ id, key: ++key.current, at, to, atPx, cross: crossPx, color, guest });
            later(() => {
                busy.current = false;
                resumeRef.current = null;
                setActive(null);
            }, DUR[id]);
        };
        const onScene = (e: Event) => {
            const c = (e as CustomEvent).detail as SceneCall;
            if (!c || c.floor !== floorNumber || c.side !== side || !!c.demo !== inDemo) {
                return;
            }
            if (c.id === "bulb") {
                // the lamp dies and stays dead until the man in the bowler hat has been (however long his round takes him)
                if (lampRef.current || alarmOn.current) {
                    return;
                }
                playAt("bulb", side); // (a recorded sample: nothing without it)
                setRelit(false);
                setLamp({ key: ++key.current, at: lampAt });
                later(() => giveJob("bulb", lampAt), DARK_S);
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
                go("window", 4, w[idx], undefined, undefined, guest.id);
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
                // he himself is drawn over the whole building (Painter.tsx)
                window.dispatchEvent(
                    new CustomEvent<PainterStep>(PAINTER_STEP_EVENT, { detail: { demo: inDemo, floor: floorNumber, dur: DUR.painter, last: floorNumber + 2 >= floorsRef.current } })
                );
                setWet(true);
                later(() => setWet(false), DUR.painter + WET_PAINT_S);
                later(() => setPaintColor(color), DUR.painter - 0.3);
                // he whistles all the time he is in the building, like the cleaner (the whole tune, a short pause, again; his ride down too)
                whistleFor(DUR.painter, panOf("left") * 0.6);
                // on to the next flight; after the last one he walks to the elevator and rides down
                later(() => {
                    if (floorNumber + 2 < floorsRef.current) {
                        playScene({ demo: inDemo, id: "painter", floor: floorNumber + 1, side: "left", chain: true, color });
                    } else {
                        if (!inDemo) {
                            coat = color; // the whole building has this color now: floors built later get it too
                        }
                        window.dispatchEvent(new CustomEvent(PAINTER_DONE_EVENT, { detail: { floor: floorNumber + 1 } }));
                    }
                }, DUR.painter);
            } else if (c.id === "mop") {
                // The cleaner mops three floors next to each other (any three: curiosities.ts sceneTarget), both lobbies: the left one (he comes in from
                // outside, or up the stairs), then the right one (across the hall), then he takes the stairs to the next floor. His bucket stands next
                // to him while he mops. He mops MOP_FLOORS floors next to each other (from .. end); to the first of them, when it is upstairs, he
                // rides in the elevator (game/cleaner.ts) and this is called when he is there.
                const from = c.from ?? floorNumber;
                const end = c.end ?? Math.min(floorsRef.current - 1, from + MOP_FLOORS - 1);
                const step = c.step || "L";
                const spot = 30 + Math.random() * 26;
                const top = floorNumber >= Math.min(end, floorsRef.current - 1);
                const job = { from, end };
                // after a fire alarm: upstairs he has to get to his floor again (he whistles as long as he mops: Cleaner.tsx)
                if (!inDemo && floorNumber > 0) {
                    resumeRef.current = () => window.dispatchEvent(new CustomEvent(CLEANER_CALL_EVENT, { detail: { floor: floorNumber, end } }));
                }
                // he himself is drawn over the whole building (Cleaner.tsx): this lobby tells him where to walk now
                const toCleaner = (detail: CleanerStep) => window.dispatchEvent(new CustomEvent(CLEANER_STEP_EVENT, { detail }));
                if (step === "T") {
                    go("mopT", 100, 0);
                    toCleaner({ demo: inDemo, floor: floorNumber, step, spot, dur: DUR.mopT, last: false });
                    later(() => playScene({ demo: inDemo, id: "mop", step: "L", floor: floorNumber + 1, side: "left", chain: true, ...job }), DUR.mopT);
                } else {
                    go(step === "L" ? "mopL" : "mopR", step === "L" ? 3 : 0, spot);
                    const dur = step === "L" ? DUR.mopL : DUR.mopR;
                    toCleaner({ demo: inDemo, floor: floorNumber, step, spot, dur, last: step === "R" && top, via: c.via });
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
                            playScene({ demo: inDemo, id: "mop", step: "R", floor: floorNumber, side: "right", chain: true, ...job });
                        } else if (!top) {
                            playScene({ demo: inDemo, id: "mop", step: "T", floor: floorNumber, side: "left", chain: true, ...job });
                        } else {
                            // the last lobby: he rides down in the elevator like everybody else
                            window.dispatchEvent(new CustomEvent(PAINTER_DONE_EVENT, { detail: { floor: floorNumber, kit: "mop" } }));
                        }
                    }, dur);
                }
            }
        };
        // The painter whistles all the time he is in the building (game/sound.ts: the whole tune from start to end, a
        // short pause, the tune again; useSoundDirector keeps it going on the ride down). A step of the scene keeps him in for its length,
        // and his lips are pursed while the tune sounds. The fire alarm stops it (onAlarm).
        const whistleFor = (stepDur: number, pan: number) => {
            if (!inDemo) {
                setWhistlerPan(pan);
            }
            const t0 = Date.now();
            const lips = (on: boolean) => {
                if ((Date.now() - t0) / 1000 > stepDur - 0.2) {
                    return; // the next step takes over
                }
                if (!inDemo) {
                    keepWhistler(4);
                }
                // (in the catalog the game's sound stands: the lips keep the rhythm of a tune there, 6 s of it, 3 s of rest)
                const sounding = inDemo ? (Date.now() / 1000) % 9 < 6 : isWhistlerSounding() && !isSoundFrozen();
                setPursed(on && sounding);
                later(() => lips(!on), on ? 0.2 + Math.random() * 0.35 : 0.15 + Math.random() * 0.25);
            };
            lips(true);
        };
        const giveJob = (kind: BowlerJob["kind"], at: number) =>
            window.dispatchEvent(new CustomEvent(BOWLER_JOB_EVENT, { detail: { kind, floor: floorNumber, side, at, demo: inDemo } }));
        // the one who shuts it is the man in the bowler hat: it goes on his round
        const close = (idx: number) => {
            if (open.current === idx) {
                giveJob("window", stateRef.current.windows[idx] ?? 50);
            }
        };
        const onBowler = (e: Event) => {
            const d = (e as CustomEvent).detail as BowlerReport;
            if (!d || d.floor !== floorNumber || d.side !== side || !!d.demo !== inDemo) {
                return;
            }
            if (d.kind === "window") {
                if (d.what === "shut" && open.current !== null) {
                    open.current = null;
                    setWinOpen(null);
                    // the recording ends when the sash has shut
                    later(() => playAt("windowClose", side), Math.max(0, SASH_S - soundLength("windowClose")));
                }
                return;
            }
            if (d.what === "relit") {
                setRelit(true);
                if (lampRef.current) {
                    lampRef.current = { ...lampRef.current, fixed: true };
                }
                return;
            }
            setLadder(d.what === "ladder");
            if (d.what === "done") {
                setRelit(false);
                setLamp(null);
            }
        };
        const onReset = () => {
            if (inDemo) {
                return;
            }
            timers.current.forEach(sceneCancel);
            timers.current = [];
            deferred.current = [];
            busy.current = false;
            alarmOn.current = false;
            resumeRef.current = null;
            open.current = null;
            setActive(null);
            setWinOpen(null);
            setLadder(false);
            setRelit(false);
            setLamp(null);
            setSignAt(null);
            setPuddleAt(null);
            setWet(false);
            setPursed(false);
        };
        // the fire alarm: whoever is at work here (the cleaner, the painter, the man at the window) goes down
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
            // (a lamp that has just died may lose its timer with the rest: it asks for him again after the alarm)
            if (lampRef.current && !lampRef.current.fixed) {
                deferred.current.push(() => giveJob("bulb", lampAt));
            }
            timers.current.forEach(sceneCancel);
            timers.current = [];
            busy.current = false;
            resumeRef.current = null;
            setActive(null);
            setPursed(false);
            if (id === "painter") {
                stopWhistler(0.2);
            }
            const kit = id === "painter" ? "paint" : id.startsWith("mop") ? "mop" : "plain";
            window.dispatchEvent(new CustomEvent("lift-worker-evac", { detail: { floor: floorNumber, kit } }));
            if (id === "window") {
                open.current = null; // the window he was opening stays shut: he opens it again later
                setWinOpen(null);
            } else if (wasOpen !== null) {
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
        window.addEventListener(BOWLER_AT_EVENT, onBowler);
        window.addEventListener(RUN_RESET_EVENT, onReset);
        // the gardener walks the whole building as one man (components/floor/Gardener.tsx); the plant he has just watered perks up
        const onWatered = (e: Event) => {
            const d = (e as CustomEvent).detail;
            if (d && d.floor === floorNumber && d.side === side && !!d.demo === inDemo) {
                setWatered(w => [(w[0] || 0) + 1]);
            }
        };
        window.addEventListener(WATERED_EVENT, onWatered);
        return () => {
            window.removeEventListener(WATERED_EVENT, onWatered);
            window.removeEventListener("lift-alarm-start", onAlarm);
            window.removeEventListener("lift-alarm-over", onOver);
            window.removeEventListener(SCENE_EVENT, onScene);
            window.removeEventListener(BOWLER_AT_EVENT, onBowler);
            window.removeEventListener(RUN_RESET_EVENT, onReset);
            timers.current.forEach(sceneCancel);
            timers.current = [];
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [floorNumber, side]);
    return { active, winOpen, paintColor, plants, watered, wet, signAt, puddleAt, puddleV, ladder, relit, lamp, pursed };
};

// ---- the pieces --------------------------------------------------------------------------------------------------------------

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
// ---- the gardener: the can and the water follow the clock of his walk (see game/gardener.ts) ----
// they are played with element.animate (style_mixin/liveFrames): a walk of his is new every time, and a new @keyframes rule would jerk the picture
const gp = (t: number, plan: GardenPlan) => Number(((t / plan.total) * 100).toFixed(3)) / 100;
const gardenCans = new Map<string, LiveFrame[]>();
/** the can: in his hand all the way, tilted (to pour) from 0.4 s to 3.6 s at every plant */
const gardenCan = (plan: GardenPlan): LiveFrame[] => {
    let f = gardenCans.get(plan.key);
    if (!f) {
        f = [{ offset: 0, opacity: "1", transform: "rotate(0)" }];
        plan.pours.forEach(pour => {
            f!.push(
                { offset: gp(pour.t + 0.4, plan), transform: "rotate(0)" },
                { offset: gp(pour.t + 0.8, plan), transform: "rotate(40deg)" },
                { offset: gp(pour.t + 3.2, plan), transform: "rotate(40deg)" },
                { offset: gp(pour.t + 3.6, plan), transform: "rotate(0)" }
            );
        });
        f.push({ offset: 1, opacity: "1", transform: "rotate(0)" });
        gardenCans.set(plan.key, f);
    }
    return f;
};
const gardenWaters = new Map<string, LiveFrame[]>();
/** the water: runs only while the can is tilted (from 0.8 s to 3.2 s at every plant) */
const gardenWater = (plan: GardenPlan): LiveFrame[] => {
    let f = gardenWaters.get(plan.key);
    if (!f) {
        f = [{ offset: 0, opacity: "0" }];
        plan.pours.forEach(pour => {
            f!.push(
                { offset: gp(pour.t + 0.75, plan), opacity: "0" },
                { offset: gp(pour.t + 0.85, plan), opacity: "1" },
                { offset: gp(pour.t + 3.15, plan), opacity: "1" },
                { offset: gp(pour.t + 3.25, plan), opacity: "0" }
            );
        });
        f.push({ offset: 1, opacity: "0" });
        gardenWaters.set(plan.key, f);
    }
    return f;
};
const streamFlow = keyframes`
    from { background-position: 0 0; }
    to { background-position: 0 8px; }
`;
const sweep = keyframes`
    from { transform: rotate(-22deg); }
    to { transform: rotate(22deg); }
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
// the red follows the painter: the edge of the paint is where his brush is (the flight leans one way on even floors, the other on odd ones)
const revealRight = keyframes`
    from { clip-path: inset(0 calc(100% - 11px) 0 0); }
    to { clip-path: inset(0 calc(100% - 51px) 0 0); }
`;
const revealLeft = keyframes`
    from { clip-path: inset(0 0 0 43px); }
    to { clip-path: inset(0 0 0 3px); }
`;

// the ladder under the lamp: it is there while the lamp is being changed
export const Ladder = styled.div`
    position: absolute;
    bottom: 0;
    top: 0;
    width: 12px;
    margin-left: -6px;
    border-left: 2px solid #b08a4a;
    border-right: 2px solid #b08a4a;
    background: repeating-linear-gradient(transparent 0 5px, #b08a4a 5px 7px);
    transform: skewX(-6deg);
    animation: ${unhide} 0.3s linear both;
    pointer-events: none;
    z-index: ${BUILDING.inFront};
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

// ---- what one floor draws ---------------------------------------------------------------------------------------------------

// what the cleaner, the gardener hold: a mop (it sweeps), a pot, a watering can
export const MopKit = styled.i`
    position: absolute;
    left: 5px;
    /* the pole is held at the hand, below the chin: it must not cover the face (the head ends at 12 px) */
    top: 15px;
    ${svgBox(-7, 0, 14, 22, mopArt(0, 0, 21.5))}
    transform-origin: 50% 0;
    animation: ${sweep} 0.7s ease-in-out infinite alternate;
    pointer-events: none;
`;
// the cleaner's bucket: in his hand while he walks (s = 0: always), on the floor next to him while he mops
export const BucketHand = styled.i<{ s: number }>`
    position: absolute;
    left: -5.4px;
    top: 21.5px;
    ${svgBox(-0.4, -3.5, 8.8, 11.9, bucketArt(0, 0, "#6fb6e8"))}
    pointer-events: none;
    ${props => (props.s ? css`animation: ${bucketHand} ${props.s}s linear both;` : "")}
`;
export const FloorBucket = styled.div<{ s: number }>`
    position: absolute;
    bottom: 0;
    ${svgBox(-0.5, -0.4, 9, 8.8, bucketArt(0, 0, "#6fb6e8", false))}
    opacity: 0;
    animation: ${bucketFloor} ${props => props.s}s linear both;
    pointer-events: none;
    z-index: ${BUILDING.inFront};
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
export const CanKit = styled(Kit)`
    /* tilted by 40 degrees, the spout ends where the water (WaterBox) starts */
    left: 2px;
    top: 19px;
    ${svgBox(-3, -3, 16, 10, ART.can)}
    opacity: 0;
    transform-origin: 6.6px 7px;
    animation: ${canHold} ${props => props.s}s ease-in-out both;
`;
/** the water from the spout of the can onto the plant: a bright stream that runs down (stripes that move), with a splash at its foot; it runs only while the can is tilted */
const WaterBox = styled.i`
    position: absolute;
    left: 15px;
    top: 28px;
    width: 3px;
    height: 8px;
    opacity: 0;
    pointer-events: none;
    z-index: ${PERSON.effect};
    border-radius: 1px;
    background: repeating-linear-gradient(#bfe9ff 0 3px, #3fa7e8 3px 5px);
    box-shadow: 0 0 3px 1px rgba(111, 200, 255, 0.85);
    /* the clock of the pouring is played on it by WaterStream (element.animate); the stripes run here */
    animation: ${streamFlow} 0.2s linear infinite;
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
/** the gardener's can: tilted at every plant, on the clock of his walk */
const PlanCan: React.FC<{ s: number; plan: GardenPlan }> = ({ s, plan }) => {
    const ref = useRef<HTMLElement>(null);
    useLiveFrames(ref, gardenCan(plan), s, "ease-in-out");
    return <CanKit ref={ref} s={s} style={{ animation: "none" }} />;
};
export const WaterStream: React.FC<{ s: number; plan: GardenPlan }> = ({ s, plan }) => {
    const ref = useRef<HTMLElement>(null);
    useLiveFrames(ref, gardenWater(plan), s);
    return <WaterBox ref={ref} />;
};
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
    z-index: ${BUILDING.onFloor};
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
    ${svgBox(0, 0, 12, 15, ART.wetFloor)}
    margin-left: -6px;
    pointer-events: none;
    z-index: ${BUILDING.inFront};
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
    z-index: ${BUILDING.inFront};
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
    z-index: ${BUILDING.onFloor};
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

export const Figure: React.FC<{ color: string; kind?: "suit" | "engineer"; hat?: boolean; paint?: boolean; mop?: boolean; bucket?: number; pot?: number; can?: number; plan?: GardenPlan; cap?: number; gear?: Gear; pursed?: boolean; step?: number }> = ({ color, kind = "suit", hat, paint, mop, bucket, pot, can, plan, cap, gear, pursed, step }) => (
    <Dude kind={kind} style={{ display: "block" }}>
        <StickManStyled color={color}>
            <StickManHead>
                {hat ? <Hat /> : null}
                {pursed ? "😗" : "🙂"}
                {cap !== undefined ? <FlatCap tone={cap} /> : null}
                {gear ? <HeadGear gear={gear} /> : null}
                {paint ? <PaintKit /> : null}
                {mop ? <MopKit /> : null}
                {bucket !== undefined ? <BucketHand key={step} s={bucket} /> : null}
                {pot ? <PotKit s={pot} /> : null}
                {can ? plan ? <PlanCan s={can} plan={plan} /> : <CanKit s={can} /> : null}
                {can && plan ? <WaterStream s={can} plan={plan} /> : null}
            </StickManHead>
        </StickManStyled>
        <s />
    </Dude>
);

/** what a scene puts into its lobby (the lamp, the window and the railing are drawn by the floor itself; the people who walk the building are drawn over it) */
export const LobbyScene: React.FC<{ scene: FloorScene["active"] }> = ({ scene }) => {
    if (!scene) {
        return null;
    }
    const s = DUR[scene.id];
    switch (scene.id) {
        case "mopL":
        case "mopR":
            // the cleaner himself walks over the whole building (Cleaner.tsx): the lobby has only his bucket while it stands on its floor
            return <FloorBucket s={s} key={"b" + scene.key} style={{ left: "calc(" + scene.to + "% + 10px)" }} />;
        case "mopT":
            return null; // he crosses the hall and climbs the stairs as himself (Cleaner.tsx)
        case "window":
            return null; // the one who opens it is a guest of the queue: he walks as himself (Floor.tsx, StickManStyled)
        default:
            return null;
    }
};

/** the red railing behind the painter, and the sign (he himself is drawn over the building: Painter.tsx) */
export const StairScene: React.FC<{ scene: FloorScene["active"]; paintColor: string | null; wet: boolean; flip: boolean; Flight: React.ComponentType<any>; last: boolean }> = ({ scene, paintColor, wet, flip, Flight, last }) => {
    if (last) {
        return null;
    }
    const painting = !!scene && scene.id === "painter";
    return (
        <>
            {wet ? <WetPaint>{t("Wet paint")}</WetPaint> : null}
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
        </>
    );
};
