import React, { useContext, useEffect, useRef, useState } from "react";
import { forTouch } from "../../screen";
import BuildingContextProvider, { BuildingContext } from "../../context/BuildingContext";
import ShaftContextProvider, { GameApiContext } from "../../context/ShaftContext";
import { BuildingView } from "../building/Building";
import { perksFor } from "../../game/game";
import { Demo } from "../../game/demos";
import { Btn, Small } from "./GameStyled";

// The real building, small: the same components, the same engine. The scenario
// (see game/demos.ts) only puts people and events into it.

const FLOOR_PX = 84;
// a phone has little room: the scene is lower, so that the cards stay in view
const floorPx = () => (window.innerWidth <= 820 ? 56 : FLOOR_PX);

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
    const { setGameIsOn, setNumberOfFloors, setNnmberOfCars, setBought, setPaused } = useContext(BuildingContext);
    const api = useContext(GameApiContext);
    const started = useRef(false);

    useEffect(() => {
        const bought = demo.bought || {};
        setGameIsOn(true);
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
        demo.setup(sim, st);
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
            if (demo.tick) {
                demo.tick(s, ms, st);
            }
            // the moment to decide: everything stops until it is done
            if (demo.ready && !st.doneSent && !st.stopped && demo.ready(s, st, ms)) {
                st.stopped = true;
                setPaused(true);
                onPause(true);
            }
        }, 250);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [run]);

    return <BuildingView demo={demo.floors * floorPx() + 12} />;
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
            <div style={{ position: "relative" }}>
            <BuildingContextProvider>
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
                                      top: 4 + row * ((demo.floors * floorPx() + 4) / demo.floors),
                                      height: (demo.floors * floorPx() + 4) / demo.floors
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
                        margin: "6px 0 2px",
                        padding: "5px 8px",
                        borderRadius: 6,
                        fontWeight: 700,
                        background: done ? "rgba(92,196,122,0.2)" : "rgba(255,179,71,0.18)",
                        color: done ? "#8fe3a8" : "#ffb347"
                    }}
                >
                    {done
                        ? "✓ Done. That is all there is to it."
                        : `${stopped ? "⏸ Stopped. " : ""}👉 ${forTouch(demo.task)}${stopped ? " The scene goes on when you do." : ""}`}
                </div>
            ) : null}
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                <Small style={{ flex: 1 }}>👁 {forTouch(demo.look)}</Small>
                <Btn small onClick={() => setRun(r => r + 1)}>
                    ↻ Again
                </Btn>
            </div>
        </div>
    );
};

export default DemoStage;
