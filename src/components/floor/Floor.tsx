import React, { useContext } from "react";
import {
    FloorStyled,
    CarInfo,
    CarInfoItem,
    CreateBtn,
    FloorNumber,
    Flight,
    HallDisplay,
    HoldSign,
    Decor,
    Speaker,
    AlarmLamp,
    AlarmGlow,
    NightShade,
    HallLamp,
    SkyWindow,
    Utility,
    PriorityMark
} from "./FloorStyled";
import { ShaftActionsContext, BuildingContext, GameApiContext } from "../../context";
import { floorNumberColor } from "../../style_mixin";
import { coffeeAt } from "../../simulation/engine";
import WallClock from "../building/WallClock";
import StickManSet from "../stickman_set/StickManSet";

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
    mood: string;
    lifeState: string;
    destination: number;
    carId: number | null;
    placeInCar: number | null;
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
};

type FloorProps = {
    floorNumber: number;
    numberOfFloors: number;
    floorColor: string;
    // the lobby left or right of the shafts; people use both
    side?: "left" | "right";
    view: FloorView;
};

const Floor = ({
    floorNumber,
    numberOfFloors,
    floorColor,
    side = "left",
    view
}: FloorProps) => {
    const { spawnPassengers } = useContext(ShaftActionsContext);
    const { automationIsOn, gameIsOn, bought } = useContext(BuildingContext);
    const { prioritize } = useContext(GameApiContext);
    const { onFloor, exiting, onStairs, display, alarm, leds, prio } = view;
    // the lobby gets comfier with every coffee upgrade: seating and a coffee
    // corner on the ground floor first, then on more and more floors
    const coffee = gameIsOn ? bought.coffee || 0 : 0;
    const music = gameIsOn ? bought.music || 0 : 0;
    const comfy = coffeeAt(coffee, floorNumber);

    // the plus adds one person who wants to go to a random other floor
    const addPerson = () => {
        let destination = Math.floor(Math.random() * (numberOfFloors - 1));
        if (destination >= floorNumber) {
            destination++;
        }
        spawnPassengers({ floorNumber, destination, howMany: 1 });
    };

    return (
        <FloorStyled
            numberOfFloors={numberOfFloors}
            floorColor={floorColor}
            sendable={gameIsOn}
            title={gameIsOn ? "Right-click: send the nearest empty car here" : undefined}
            onContextMenu={
                gameIsOn
                    ? (e: React.MouseEvent) => {
                          // right click: send the nearest free car here
                          e.preventDefault();
                          prioritize(floorNumber);
                      }
                    : undefined
            }
        >
            <NightShade />
            <HallLamp at={side === "left" ? 52 : 33} />
            <SkyWindow at={side === "left" ? 32 : 12} />
            <SkyWindow at={side === "left" ? 72 : 54} />
            {gameIsOn && side === "right" && floorNumber === numberOfFloors - 1 ? <WallClock /> : null}
            {prio && side === "left" ? <PriorityMark title="A car is on its way, sent by you">★</PriorityMark> : null}
            {alarm ? (
                <>
                    <AlarmGlow />
                    <AlarmLamp side={side} title="Fire alarm" />
                </>
            ) : null}
            {side === "right" ? (
                <>
                    <FloorNumber
                        numberOfFloors={numberOfFloors}
                        color={floorNumberColor({ numberOfFloors, floorNumber })}
                    >
                        {floorNumber}
                    </FloorNumber>
                    {comfy ? (
                        <Decor title="Lobby seating and coffee">
                            <b />
                            <i />
                        </Decor>
                    ) : null}
                    {gameIsOn && floorNumber === 0 && (bought.parking || bought.vipkey || bought.maintenance) ? (
                        <Utility>
                            {bought.maintenance ? (
                                <b className={bought.maintenance > 1 ? "gold" : ""} title="Service closet: the engineer is on site">
                                    <u />
                                </b>
                            ) : null}
                            {bought.vipkey ? <i title="VIP service key" /> : null}
                            {bought.parking && leds ? (
                                <s title="Group control">
                                    {leds.map((l, n) => (
                                        <span key={n} className={l} />
                                    ))}
                                </s>
                            ) : null}
                        </Utility>
                    ) : null}
                    {music > 0 ? (
                        <Speaker title="Elevator music">
                            <span>♪</span>
                            {music > 1 ? <span>♫</span> : null}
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
                    {!automationIsOn && !gameIsOn ? (
                        <CarInfo>
                            <CarInfoItem>
                                <CreateBtn onClick={addPerson}>+</CreateBtn>
                            </CarInfoItem>
                        </CarInfo>
                    ) : null}
                    {gameIsOn && display ? (
                        <HallDisplay title="Hall indicator">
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
                            {display.level >= 3 ? (
                                <b>{display.eta !== null ? `${display.eta}s` : " "}</b>
                            ) : null}
                        </HallDisplay>
                    ) : null}
                    {gameIsOn && bought.sensor ? (
                        <HoldSign title="Please hold the door">✋</HoldSign>
                    ) : null}
                </>
            )}
            <StickManSet
                data={onFloor}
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
