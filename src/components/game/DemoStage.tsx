import React, { useContext, useEffect, useRef, useState } from "react";
import { forTouch, isWideCatalog } from "../../screen";
import BuildingContextProvider, { BuildingContext } from "../../context/BuildingContext";
import ShaftContextProvider, { GameApiContext } from "../../context/ShaftContext";
import { BuildingView } from "../building/Building";
import { perksFor } from "../../game/game";
import { Demo } from "../../game/demos";
import { Sim, restorePower } from "../../simulation/engine";
import { stopDrill } from "../../game/curiosities";
import { KNOCK_EVENT } from "../floor/Happenings";
import { FUSE_EVENT } from "../floor/FuseBox";
import AmbientLife from "./AmbientLife";
import { SimClock } from "./Clock";
import { useSoundDirector } from "./useSoundDirector";
import { Small } from "./GameStyled";
import { Btn } from "../ui";

// The real building, small: the same components, the same engine. The scenario
// (see game/demos.ts) only puts people and events into it.

const FLOOR_PX = 64;
// the scene sticks to the top of the catalog while the cards scroll under it, so it may take only a small part of the screen:
// about a quarter of it on a computer (with the title, the tabs and the line under it the sticky part stays under half), a little
// less on a phone; the more floors, the lower they are
const floorPx = (floors: number) => {
    const phone = window.innerWidth <= 820;
    // side by side (wide catalog) the scene has the whole height of the window to itself
    const share = phone ? 0.22 : isWideCatalog() ? 0.5 : 0.25;
    return Math.max(28, Math.min(phone ? 56 : FLOOR_PX, Math.floor((window.innerHeight * share) / floors)));
};

// Everybody in a scene does only what the scene is about: the phone and the railing jump (random habits of the game) are taken away,
// the surprise that needs them (the phone, the jumper) asks for them itself afterwards.
const plain = (sim: Sim, keepJumper: boolean) =>
    sim.passengers.forEach(p => {
        if (p.phoneAt >= 6000) {
            p.phoneAt = -1;
        }
        if (!keepJumper) {
            p.hopper = false;
        }
    });

const Scene = ({
    demo,
    run,
    onDone,
    onPause
}: {
    demo: Demo;
    run: number;
    onDone: () => void;
    onPause: (paused: boolean) => void;
}) => {
    const { numberOfFloors, setNumberOfFloors, setNnmberOfCars, setBought, setPaused } = useContext(BuildingContext);
    const api = useContext(GameApiContext);
    const started = useRef(false);
    // the scene is heard like the game: the smelly guest, the sneeze, the dog, the kid...
    const heard = useRef({ delivered: 0, bought: {} } as any);
    useSoundDirector(true, heard, true);

    useEffect(() => {
        const bought = demo.bought || {};
        setPaused(false);
        setNumberOfFloors(demo.floors);
        setNnmberOfCars(demo.cars);
        setBought(bought);
        api.resetSim({
            floors: demo.floors,
            cars: demo.cars,
            patienceScale: 1,
            perks: perksFor(bought),
            collect: false
        });
        const st: { [k: string]: any } = {};
        const sim = api.getSim();
        // the building as in the game: windows with the sky and the hall lamps are drawn only with a clock (midday, unless the scene sets
        // its own hour)
        sim.clockH = 12;
        demo.setup(sim, st);
        plain(sim, !!demo.jumper);
        started.current = true;
        let ms = 0;
        const id = window.setInterval(() => {
            const s = api.getSim();
            // done: the scene goes on (or, if it had stopped, starts again)
            if (demo.done && !st.doneSent && demo.done(s, st)) {
                st.doneSent = true;
                onDone();
                if (st.stopped) {
                    st.stopped = false;
                    setPaused(false);
                    onPause(false);
                }
            }
            if (st.stopped) {
                return; // waiting for the player: time stands still
            }
            ms += 250;
            // the building grows (the tower grows demo): two more floors on top, and somebody who lives there
            if (demo.grow && ms >= demo.grow.atS * 1000 && !st.grown) {
                st.grown = true;
                setNumberOfFloors(demo.grow.to);
            }
            if (demo.addCarAtS !== undefined && ms >= demo.addCarAtS * 1000 && !st.carAdded) {
                st.carAdded = true;
                setNnmberOfCars(demo.cars + 1);
            }
            if (demo.tick) {
                demo.tick(s, ms, st);
            }
            plain(s, !!demo.jumper);
            // the moment to decide: everything stops until it is done
            if (demo.ready && !st.doneSent && !st.stopped && demo.ready(s, st, ms)) {
                st.stopped = true;
                setPaused(true);
                onPause(true);
            }
        }, 250);
        // the fuse box of the small building is clicked: the breaker of this scene goes back in (the game's goes in Game.tsx)
        const onFuse = (e: Event) => {
            if (((e as CustomEvent).detail || {}).demo) {
                restorePower(api.getSim());
            }
        };
        window.addEventListener(FUSE_EVENT, onFuse);
        // the shaking wall of the small building is knocked on: the neighbor of this scene stops drilling (the game's stops in useHeartbeat)
        const onKnock = (e: Event) => {
            if (((e as CustomEvent).detail || {}).demo) {
                stopDrill(api.getSim());
                st.knocked = true;
            }
        };
        window.addEventListener(KNOCK_EVENT, onKnock);
        return () => {
            window.clearInterval(id);
            window.removeEventListener(FUSE_EVENT, onFuse);
            window.removeEventListener(KNOCK_EVENT, onKnock);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [run]);

    return (
        <>
            {demo.clock ? (
                <div style={{ position: "absolute", top: 6, left: 6, zIndex: 5, pointerEvents: "none" }}>
                    <SimClock />
                </div>
            ) : null}
            <BuildingView demo={numberOfFloors * floorPx(demo.grow ? demo.grow.to : demo.floors) + 12} />
        </>
    );
};

/** plays the scenario in a small building, and starts it over every now and then */
const DemoStage = ({ demo }: { demo: Demo | undefined }) => {
    const [run, setRun] = useState(0);
    const [done, setDone] = useState(false);
    const [stopped, setStopped] = useState(false);
    useEffect(() => {
        setDone(false);
        setStopped(false);
    }, [run, demo]);
    useEffect(() => {
        if (!demo) {
            return;
        }
        const id = window.setInterval(() => setRun(r => r + 1), (demo.lengthS || 40) * 1000);
        return () => window.clearInterval(id);
    }, [demo]);

    if (!demo) {
        return (
            <Small style={{ margin: "8px 0" }}>
                There is nothing to watch for this one: it is a number or a rule rather than a scene.
            </Small>
        );
    }
    return (
        <div style={{ margin: "8px 0" }}>
            <div style={{ position: "relative", overflow: demo.sky ? "hidden" : undefined }}>
            {demo.sky ? <AmbientLife box active isNight={() => false} /> : null}
            <BuildingContextProvider floors={demo.floors} cars={demo.cars} demo>
                <ShaftContextProvider demo>
                    <Scene key={run} demo={demo} run={run} onDone={() => setDone(true)} onPause={setStopped} />
                </ShaftContextProvider>
            </BuildingContextProvider>
            {stopped && !done && demo.hint ? (
                <div
                    style={{
                        position: "absolute",
                        pointerEvents: "none",
                        border: "2px dashed #ffd27a",
                        borderRadius: 6,
                        boxShadow: "0 0 14px 2px rgba(255,210,122,0.7)",
                        animation: "demoHint 0.7s ease-in-out infinite alternate",
                        color: "#ffd27a",
                        font: "700 12px Arial, sans-serif",
                        textAlign: "center",
                        ...(demo.hint.shaft
                            ? { left: `calc(50% - ${demo.cars * 22}px)`, width: demo.cars * 44, top: 4, bottom: 4 }
                            : (() => {
                                  const row = demo.floors - 1 - (demo.hint.floor || 0);
                                  return {
                                      left: 4,
                                      right: 4,
                                      top: 4 + row * ((demo.floors * floorPx(demo.floors) + 4) / demo.floors),
                                      height: (demo.floors * floorPx(demo.floors) + 4) / demo.floors
                                  };
                              })())
                    }}
                >
                    <span style={{ background: "rgba(0,0,0,0.7)", padding: "2px 6px", borderRadius: 4, position: "absolute", top: 4, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }}>
                        {forTouch(demo.hint.text)}
                    </span>
                </div>
            ) : null}
            </div>
            {demo.task ? (
                <div
                    style={{
                        margin: "4px 0 2px",
                        padding: "3px 8px",
                        fontSize: 12,
                        lineHeight: 1.35,
                        borderRadius: 6,
                        fontWeight: 700,
                        background: done ? "rgba(92,196,122,0.2)" : "rgba(255,179,71,0.18)",
                        color: done ? "#8fe3a8" : "#ffb347",
                        // the ask pulses until it is done: this is where the player is expected to act
                        animation: done ? undefined : "taskPulse 1s ease-in-out infinite"
                    }}
                >
                    {done
                        ? "✓ Done. That is all there is to it."
                        : `${stopped ? "⏸ Stopped. " : ""}👉 ${forTouch(demo.task)}${stopped ? " The scene goes on when you do." : ""}`}
                </div>
            ) : null}
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                {/* on a phone the line under the scene waits while the player is asked to do something: the scene must not eat the screen */}
                {window.innerWidth <= 820 && demo.task && !done ? <span style={{ flex: 1 }} /> : <Small style={{ flex: 1 }}>👁 {forTouch(demo.look)}</Small>}
                <Btn small onClick={() => setRun(r => r + 1)}>
                    ↻ Again
                </Btn>
            </div>
        </div>
    );
};

export default DemoStage;
