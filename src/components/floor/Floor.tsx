import React, { useContext, useEffect, useRef, useState } from "react";
import { playAt } from "../../game/sound";
import {
    FloorStyled,
    FloorNumber,
    Flight,
    HallDisplay,
    HALL_DISPLAY_W,
    HoldSign,
    Decor,
    Speaker,
    AlarmFlash,
    AlarmGlow,
    NightShade,
    DayLight,
    HallLamp,
    SkyWindow,
    Utility,
    PriorityMark, ConciergeWalk, Dude } from "./FloorStyled";
import { useXmas, XmasTree } from "../xmas/Xmas";
import { Ladder, LobbyScene, Plant, Puddle, WetSign, StairScene, useFloorScene, DUR_WINDOW } from "./scenes";
import { LADDER_PX } from "../../game/bowler";
import { BuildingContext, CarCountContext, GameApiContext } from "../../context";
import { FuseBox } from "./FuseBox";
import { Happenings } from "./Happenings";
import { carW, socketSide } from "../../layout";
import { floorNumberColor } from "../../style_mixin";
import { coffeeAt } from "../../simulation/engine";
import StickManSet from "../stickman_set/StickManSet";
import { usePhone } from "../../screen";
import { WallWear, bulbOf, windowOf, windowVars, socketOf } from "./WallWear";
import { Burst, useRise, glowStamps, GLOW, GLOW_MS } from "./Burst";
import { StickManStyled, StickManHead, ConciergeHat, Socket, STAIR_X, stairW } from "../stickman/StickManStyled";
import { t } from "../../i18n";

// the concierge says hello the first time he waves, and then ever more rarely as time goes on: first every third wave, then every fourth...
// and at last (after 20 minutes of play) only every seventh (his wave is seen often, the word is not)
let conciergeWavesSince = 0; // waves since his last hello
let conciergeFirstWave = 0; // when (the clock of the page) he first waved
const helloEvery = (): number => Math.min(7, 3 + Math.floor((Date.now() - conciergeFirstWave) / 300000));

export type PersonItem = {
    id: number;
    side: "left" | "right";
    floor: number;
    frac?: number;
    vip?: boolean;
    kind?: string;
    patience?: number;
    cheers?: number;
    cheerReady?: boolean;
    bags?: boolean;
    paint?: boolean;
    parcel?: boolean;
    late?: boolean;
    noBalloon?: boolean;
    barking?: boolean;
    sneezeWind?: boolean;
    yawnNo?: number; // which recorded yawn (Bedtime)
    line?: string; // a joke told in line: what this person says now
    look?: string;
    mood: string;
    lifeState: string;
    destination: number;
    carId: number | null;
    placeInCar: number | null;
    row?: number;
    depth?: number;
    fromCar?: number; // the engineer who rode up in a free car: where he steps out (he walks from there to the broken one)
    errand?: { to: number; s: number }; // a guest of the queue goes to the window (percent of the lobby) and back to his place, in s seconds
    hand?: number; // holding hands with the other one of his party (SCENES_PLAN.md)
    pet?: string; // the lost cat: "cat" at the feet, "catarms" in the lady's arms
};

// everything one floor has to draw, built once per frame by FloorsStack
export type FloorView = {
    onFloor: PersonItem[];
    exiting: PersonItem[];
    onStairs: PersonItem[];
    lit: { up: boolean; down: boolean };
    // the hall display (when bought): where the nearest car is
    display: {
        level: number;
        up: boolean;
        down: boolean;
        floor: number;
        dir: "up" | "down" | null;
        eta: number | null;
    } | null;
    // fire alarm: red lamps
    alarm: boolean;
    // group control: the state of every car (m moving, p parked, x broken)
    leds: string[] | null;
    // the player has sent a car here
    prio: boolean;
    // the dispatcher has just sent a car (lobby only)
    lamp: boolean;
    // the concierge on the stairs of this floor: how far up he is, and whether he waves
    concierge: { frac: number; waving: boolean } | null;
};

type FloorProps = {
    floorNumber: number;
    numberOfFloors: number;
    floorColor: string;
    // the lobby left or right of the shafts; people use both
    side?: "left" | "right";
    view: FloorView;
    // the building has just grown and this floor is new: it lights up once
    fresh?: boolean; // a floor just built (it no longer flashes: the new floor comes down from the sky, FloorDrop)
};

const Floor = ({
    floorNumber,
    numberOfFloors,
    floorColor,
    side = "left",
    view
}: FloorProps) => {
    const { bought, isDemo } = useContext(BuildingContext);
    const numberOfCars = useContext(CarCountContext);
    const { prioritize } = useContext(GameApiContext);
    const phone = usePhone();
    // on a touch screen there is no right click: press and hold a floor
    const holdTimer = useRef<number | null>(null);
    const stopHold = () => {
        if (holdTimer.current !== null) {
            window.clearTimeout(holdTimer.current);
            holdTimer.current = null;
        }
    };
    const startHold = (e: React.TouchEvent) => {
        stopHold();
        // somebody who is being dragged is not a floor
        if ((e.target as HTMLElement).closest("[data-person]")) {
            return;
        }
        holdTimer.current = window.setTimeout(() => {
            holdTimer.current = null;
            if (prioritize(floorNumber) && navigator.vibrate) {
                navigator.vibrate(25);
            }
        }, 550);
    };
    const xmas = useXmas();
    const { onFloor, exiting, onStairs, display, alarm, leds, prio, lamp, concierge } = view;
    // the height of one floor in pixels, for the people who fall from the floor above (see the jump in StickManStyled)
    const floorRef = useRef<HTMLDivElement | null>(null);
    // the size of this lobby: what is drawn on its wall follows it (the more cars and floors, the less room each lobby has)
    const [dim, setDim] = useState({ w: 300, h: 93 });
    useEffect(() => {
        const el = floorRef.current;
        if (!el) {
            return;
        }
        const set = () => {
            el.style.setProperty("--fh", el.clientHeight + 4 + "px"); // the floor and the two borders
            setDim(d => (d.w === el.clientWidth && d.h === el.clientHeight ? d : { w: el.clientWidth, h: el.clientHeight }));
        };
        set();
        const RO = (window as any).ResizeObserver;
        if (!RO) {
            return;
        }
        const ro = new RO(set);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    // the little scenes of the building: a lamp, a window, the railing, an argument, shopping
    // windows by the room there is: two in a wide lobby, one in a narrow one (it only gets smaller, it never goes away); and never bigger than the floor and the lobby allow
    const roomy = dim.w >= 200;
    const narrow = dim.w < 150;
    // the socket goes to the lobby that has no windows (see socketSide in layout.ts)
    socketSide.left = !roomy;
    // the hall indicator (left lobby, top right corner) grows sideways with every level: the window next to it steps aside
    const indW = display ? HALL_DISPLAY_W[display.level] || 0 : 0;
    const winAt = side === "left" ? (roomy ? [32, Math.min(72, ((dim.w - 4 - indW - 6 - 13) / dim.w) * 100)] : []) : roomy ? [12, 54] : [38];
    // a window is as big as the floor lets it (it fits whole from 52 px up) and sits high on the wall, above the heads
    const winScale = Math.min(1, Math.max(0.45, (dim.h - 4) / 52), Math.max(0.45, (dim.w * 0.24) / 26));
    const winBottom = Math.round(Math.min(24, Math.max(10, dim.h - 4 - 30 * winScale - 6)));
    const socketScale = Math.min(1, Math.max(0.6, (dim.h - 4) / 70));
    // the lamp hangs exactly in the middle of the lobby, on both sides
    // (the hall indicator hangs lower than the lamp: they never meet, even on a narrow lobby)
    const lampAt = 50;
    const bulb = bulbOf(floorNumber, side);
    // who of the queue may open a window: an ordinary guest who stands in line (the same rule as the engine's: no one with a look of his own);
    // `at` is where he stands, in percent of the lobby (see waitForCarCass in StickManStyled)
    const waiters = onFloor
        .map((p, i) => {
            const off = Math.min(15 * i, dim.w * 0.5) + Math.min(i, 60) * 0.4;
            return { p, at: ((side === "right" ? 10 + off : dim.w - 24 - off) / Math.max(1, dim.w)) * 100 };
        })
        .filter(({ p }) => p.id !== undefined && p.lifeState === "wait-for-car" && p.patience !== undefined && p.kind === "person" && !p.vip && !p.look && !p.bags && !p.parcel && p.hand === undefined && !p.pet)
        .map(({ p, at }) => ({ id: p.id as number, at }));
    const scene = useFloorScene(floorNumber, side, winAt, lampAt, numberOfFloors, numberOfCars * carW() + 8, isDemo, waiters);
    // the guest who has gone to the window walks as himself (the same body and color); the others stand where they stood
    const guestAt = scene.active && scene.active.id === "window" && scene.active.guest !== undefined ? scene.active.guest : undefined;
    const people =
        guestAt === undefined
            ? onFloor
            : onFloor.map(p => (p.id === guestAt && p.lifeState === "wait-for-car" ? { ...p, errand: { to: scene.active!.to, s: DUR_WINDOW } } : p));
    // the lobby gets comfier with every coffee upgrade: seating and a coffee
    // corner on the ground floor first, then on more and more floors
    const coffee = bought.coffee || 0;
    const music = bought.music || 0;
    const comfy = coffeeAt(coffee, floorNumber);
    // a flash of light where something new has just appeared
    // the new concierge glows while he walks, on whichever floor he is: each floor takes the glow over from the time he appeared
    const conciergeRef = useRef<HTMLElement>(null);
    const conciergeHere = !!concierge;
    const conciergeWaves = !!(concierge && concierge.waving);
    useEffect(() => {
        if (conciergeWaves) {
            if (!conciergeFirstWave) {
                conciergeFirstWave = Date.now();
                conciergeWavesSince = helloEvery(); // the first wave always says it
            }
            if (conciergeWavesSince >= helloEvery()) {
                playAt("greet", side);
                conciergeWavesSince = 0;
            }
            conciergeWavesSince++;
        }
    }, [conciergeWaves]);
    useEffect(() => {
        const age = Date.now() - (glowStamps.concierge || 0);
        if (!conciergeHere || !conciergeRef.current || !conciergeRef.current.animate || age >= GLOW_MS) {
            return;
        }
        const a = conciergeRef.current.animate(GLOW, { duration: GLOW_MS, delay: -age, easing: "linear" });
        return () => a.cancel();
    }, [conciergeHere]);
    const comfyFlash = useRise(comfy ? coffee + 1 : 0);
    // the lobby corner: every thing flashes where it stands
    const maintenanceFlash = useRise(floorNumber === 0 ? bought.maintenance || 0 : 0);
    const vipkeyFlash = useRise(floorNumber === 0 ? bought.vipkey || 0 : 0);
    const parkingFlash = useRise(floorNumber === 0 ? bought.parking || 0 : 0);
    const musicFlash = useRise(music);
    const displayFlash = useRise(display ? display.level : 0);
    const sensorFlash = useRise(bought.sensor ? 1 : 0);
    const dispatcherFlash = useRise(bought.dispatcher || 0);
    const conciergeFlash = useRise(bought.concierge || 0);

    return (
        <FloorStyled
            ref={floorRef}
            numberOfFloors={numberOfFloors}
            floorColor="transparent"
            sendable
            style={
                isDemo
                    ? undefined
                    : ({
                          ["--lamp-k" as any]: bulb.k,
                          ["--lamp-rgb" as any]: bulb.rgb,
                          ["--lamp-hue" as any]: bulb.hue + "deg"
                      } as React.CSSProperties)
            }
            title={t("Right-click (on a phone: press and hold): send a car here")}
            onTouchStart={startHold}
            onTouchMove={stopHold}
            onTouchEnd={stopHold}
            onTouchCancel={stopHold}
            onContextMenu={(e: React.MouseEvent) => {
                // right click: send the nearest free car here
                e.preventDefault();
                prioritize(floorNumber);
            }}
        >
            {/* the number is stenciled first, so that cobwebs, stains and cracks of the wear layer lie over its digits */}
            {side === "right" ? (
                <FloorNumber
                    style={narrow ? ({ ["--floor-font" as any]: `${Math.round((dim.h - 4) * 0.2)}px` } as React.CSSProperties) : undefined}
                    numberOfFloors={numberOfFloors}
                    color={floorNumberColor({ numberOfFloors, floorNumber })}
                >
                    {floorNumber}
                </FloorNumber>
            ) : null}
            {isDemo ? null : <WallWear floor={floorNumber} side={side} width={dim.w} height={dim.h} windows={winAt} alarm={alarm} />}
            <NightShade side={side} data-alarm={alarm ? "" : undefined} data-dead={scene.lamp ? scene.lamp.key : undefined} data-relit={scene.relit ? "" : undefined} key={scene.lamp ? "n" + scene.lamp.key : "night"} />
            <DayLight windows={winAt} side={side} />
            {scene.lamp ? <DayLight windows={winAt} side={side} dead data-relit={scene.relit ? "" : undefined} key={"m" + scene.lamp.key} /> : null}
            <HallLamp at={lampAt} data-alarm={alarm ? "" : undefined} data-dead={scene.lamp ? scene.lamp.key : undefined} data-relit={scene.relit ? "" : undefined} key={scene.lamp ? scene.lamp.key : "lamp"} />
            {/* a phone has narrow lobbies: one window each */}
            {winAt.map((at, n) => (
                <SkyWindow key={n} at={at} data-open={scene.winOpen === n ? "" : undefined} style={{ ...windowVars(windowOf(floorNumber, side, n)), transform: `scale(${winScale})`, transformOrigin: "50% 100%", bottom: winBottom }} />
            ))}
            <LobbyScene scene={scene.active} />
            {scene.ladder && scene.lamp ? <Ladder style={{ left: `calc(${scene.lamp.at}% - ${LADDER_PX}px)` }} /> : null}
            {scene.puddleAt !== null ? <Puddle data-v={scene.puddleV} style={{ left: scene.puddleAt + "%" }} /> : null}
            {scene.signAt !== null ? <WetSign s={0} style={{ left: scene.signAt + "%" }} title={t("Wet floor")} /> : null}
            {scene.plants.map((pl, i) => (
                <Plant key={i + "-" + (scene.watered[i] || 0)} model={pl.model} watered={scene.watered[i] || 0} style={{ left: pl.at + "%" }} title={t("A plant")}>
                    {scene.watered[i] ? <i /> : null}
                </Plant>
            ))}
            {/* the drilling neighbor, the leak, the lost cat (SCENES_PLAN.md) */}
            <Happenings floor={floorNumber} side={side} width={dim.w} demo={!!isDemo} windows={winAt} winW={26 * winScale} />
            {/* the fuse box: high on the wall by the stairs; a power cut lasts until the player clicks it */}
            {floorNumber === 0 && side === "left" ? <FuseBox demo={!!isDemo} /> : null}
            {xmas && floorNumber === 0 && side === "left" ? <XmasTree style={{ left: STAIR_X + stairW() + 3 }} /> : null}
            {prio && side === "left" ? <PriorityMark title={t("A car is on its way, sent by you")}>★</PriorityMark> : null}
            {alarm ? (
                <>
                    <AlarmGlow />
                    {/* the lamp of the hall flashes red (there is no lamp of its own for the alarm) */}
                    <AlarmFlash at={lampAt} title={t("Fire alarm")} />
                </>
            ) : null}
            {side === (roomy ? "right" : "left") ? (
                <Socket title={t("Wall socket")} data-v={socketOf(floorNumber)} style={{ transform: `scale(${socketScale})`, transformOrigin: roomy ? "100% 100%" : "0% 100%" }} />
            ) : null}
            {side === "right" ? (
                <>

                    {comfy ? (
                        <Decor title={t("Lobby seating and coffee")}>
                            <span>
                                <b>
                                    <em />
                                </b>
                                <u />
                            </span>
                            <i />
                            {comfyFlash > 0 ? <Burst key={comfyFlash} /> : null}
                        </Decor>
                    ) : null}
                    {floorNumber === 0 && (bought.parking || bought.vipkey || bought.maintenance || bought.dispatcher) ? (
                        <Utility>
                            {bought.maintenance ? (
                                <b className={bought.maintenance > 1 ? "gold" : ""} title={t("Service closet: the engineer is on site")}>
                                    <u />
                                    {maintenanceFlash > 0 ? <Burst key={maintenanceFlash} /> : null}
                                </b>
                            ) : null}
                            {bought.dispatcher ? (
                                <kbd title={t("Dispatcher")} className={lamp ? "on" : ""}>
                                    <span>📟</span>
                                    {dispatcherFlash > 0 ? <Burst key={dispatcherFlash} /> : null}
                                </kbd>
                            ) : null}
                            {bought.vipkey ? (
                                <i title={t("VIP service key")}>{vipkeyFlash > 0 ? <Burst key={vipkeyFlash} /> : null}</i>
                            ) : null}
                            {bought.parking && leds ? (
                                <s title={t("Group control")}>
                                    {leds.map((l, n) => (
                                        <span key={n} className={l} />
                                    ))}
                                    {parkingFlash > 0 ? <Burst key={parkingFlash} /> : null}
                                </s>
                            ) : null}
                        </Utility>
                    ) : null}
                    {music > 0 ? (
                        <Speaker title={t("Elevator music")}>
                            <span>♪</span>
                            {music > 1 ? <span>♫</span> : null}
                            {musicFlash > 0 ? <Burst key={musicFlash} /> : null}
                        </Speaker>
                    ) : null}
                </>
            ) : (
                <>
                    {floorNumber < numberOfFloors - 1 ? (
                        <Flight
                            flip={floorNumber % 2 === 1}
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                        >
                            <path
                                d="M0 100 L14 100 L14 86 L29 86 L29 71 L43 71 L43 57 L57 57 L57 43 L71 43 L71 29 L86 29 L86 14 L100 14 L100 0"
                                fill="none"
                                stroke="rgba(0,0,0,0.26)"
                                strokeWidth="3"
                                vectorEffect="non-scaling-stroke"
                            />
                            <line
                                x1="0"
                                y1="82"
                                x2="100"
                                y2="-4"
                                stroke="rgba(255,255,255,0.1)"
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                            />
                        </Flight>
                    ) : null}
                    <StairScene scene={scene.active} paintColor={scene.paintColor} wet={scene.wet} flip={floorNumber % 2 === 1} Flight={Flight} last={floorNumber >= numberOfFloors - 1} />
                    {concierge ? (
                        <ConciergeWalk title={t("Concierge")}>
                            <i ref={conciergeRef} data-waving={concierge.waving} style={{ left: STAIR_X + stairW() * (floorNumber % 2 === 1 ? 1 - concierge.frac : concierge.frac) - 2, bottom: `${concierge.frac * 100}%` }}>
                                {concierge.waving ? <b>👋</b> : null}
                                {concierge.waving ? <u>{t("Hello!")}</u> : null}
                                <Dude kind="suit" style={{ position: "absolute", left: -3, bottom: 0 }}>
                                    <StickManStyled color="#2a2d36">
                                        <StickManHead>
                                            {bought.concierge > 1 ? <ConciergeHat /> : null}
                                            {concierge.waving ? "😄" : "🙂"}
                                        </StickManHead>
                                    </StickManStyled>
                                    <s />
                                </Dude>
                            </i>
                        </ConciergeWalk>
                    ) : null}
                    {bought.concierge && floorNumber === 0 && conciergeFlash > 0 ? (
                        <div style={{ position: "absolute", left: STAIR_X, bottom: 10, width: 0, height: 0, pointerEvents: "none" }}>
                            <Burst key={conciergeFlash} glow={false} mark="concierge" />
                        </div>
                    ) : null}
                    {display ? (
                        <HallDisplay title={t("Hall indicator")} style={{ width: indW }}>
                            {/* one row, growing to the left: arrival time | where the car is | the two lanterns */}
                            {display.level >= 3 ? <b>{display.eta !== null ? `${display.eta}s` : "--"}</b> : null}
                            {display.level >= 2 ? (
                                <b>
                                    {display.dir === "up" ? "▲" : display.dir === "down" ? "▼" : " "}
                                    {display.floor}
                                </b>
                            ) : null}
                            <u>
                                <s className={display.up ? "on" : ""} />
                                <s className={display.down ? "on dn" : "dn"} />
                            </u>
                            {displayFlash > 0 ? <Burst key={displayFlash} /> : null}
                        </HallDisplay>
                    ) : null}
                    {bought.sensor ? (
                        <HoldSign title={t("Please hold the door")} style={side === "left" && indW > 0 ? { right: 4 + indW + 4 } : undefined}>
                            ✋
                            {sensorFlash > 0 ? <Burst key={sensorFlash} /> : null}
                        </HoldSign>
                    ) : null}
                </>
            )}
            {/* the people come last: they stand in front of everything on the wall and on the floor by it (see layers.ts) */}
            <StickManSet
                data={people}
            />
            <StickManSet
                data={onStairs}
            />
            <StickManSet
                data={exiting}
            />
        </FloorStyled>
    );
};

export default React.memo(Floor);
