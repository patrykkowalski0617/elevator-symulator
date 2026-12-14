import React, { useContext, useEffect, useRef, useState } from "react";
import {
    BuildingContext,
    ShaftActionsContext,
    CarCountContext
} from "../../context";
import { floorColor } from "../../style_mixin";
import {
    Container,
    StickManStyled,
    StickManHead,
    FloorInfo,
    MoodBubble,
    Say,
    Crown,
    Walk,
    STAIR_X,
    STAIR_W
} from "./StickManStyled";

// what the head looks like for each mood
export const FACES: { [mood: string]: string } = {
    calm: "🙂",
    bored: "😐",
    impatient: "😒",
    annoyed: "😠",
    angry: "🤬",
    hopeful: "😃",
    chatting: "😀",
    disappointed: "😞",
    frustrated: "😤",
    furious: "😡",
    happy: "😄",
    relieved: "😌",
    squeezed: "😬",
    sleepy: "😴",
    tired: "😓",
    quitting: "😮\u200d💨",
    stormoff: "🤬",
    leaving: "🙄",
    lifted: "😲",
    surprised: "😮",
    curious: "🤔",
    playful: "😜",
    flattered: "🥰",
    amused: "😆",
    confused: "😕",
    unamused: "😑",
    eyeroll: "🙄",
    irritated: "😒",
    dizzy: "😵"
};

// extra symbol floating next to the head
const EXTRAS: { [mood: string]: string } = {
    chatting: "💬",
    furious: "💢",
    hopeful: "👀",
    sleepy: "💤",
    surprised: "❗",
    curious: "❓",
    playful: "✨",
    flattered: "💕",
    confused: "❓",
    dizzy: "💫",
    angry: "💢",
    quitting: "💨",
    stormoff: "💢",
    tired: "💦"
};

// words said out loud: giving up gets its own, unmistakable line
const SAYS: { [mood: string]: string } = {
    quitting: "Schody!",
    stormoff: "Taking the stairs!"
};

type StickManProps = {
    data: {
        id?: number;
        mood?: string;
        side?: string;
        frac?: number;
        floor?: number;
        vip?: boolean;
        lifeState: string;
        destination: number;
        carId: number | null;
        placeInCar: number | null;
    };
    index: number;
};

// position on a flight of stairs: set inline, it changes every frame and
// must not mint a new CSS class each time
const stairsPlace = (frac: number, flip: boolean): React.CSSProperties => {
    const t = flip ? 1 - frac : frac;
    return {
        left: STAIR_X + STAIR_W * t,
        bottom: `${frac * 100}%`,
        transition: "none"
    };
};

const StickMan = ({ data, index }: StickManProps) => {
    const { numberOfFloors, carWidth } = useContext(BuildingContext);
    const { pokePassenger } = useContext(ShaftActionsContext);
    const numberOfCars = useContext(CarCountContext);
    // press = poke, press and drag / hold = pick up a little
    const press = useRef<{
        x: number;
        y: number;
        lifted: boolean;
        timer: number;
    } | null>(null);
    const {
        lifeState,
        destination,
        carId,
        placeInCar,
        mood,
        id,
        side,
        frac,
        floor,
        vip
    } = data;
    const color = floorColor({ numberOfFloors, floorNumber: destination });

    // somebody who shows up on a floor walks in from the edge of the building
    const cameFromOutside = useRef(lifeState === "wait-for-car").current;
    const [arrived, setArrived] = useState(!cameFromOutside);
    useEffect(() => {
        if (arrived) {
            return;
        }
        let second = 0;
        const first = requestAnimationFrame(() => {
            second = requestAnimationFrame(() => setArrived(true));
        });
        return () => {
            cancelAnimationFrame(first);
            cancelAnimationFrame(second);
        };
    }, [arrived]);

    const lift = () => {
        if (press.current && !press.current.lifted && id !== undefined) {
            press.current.lifted = true;
            pokePassenger(id, "lift");
        }
    };
    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (id === undefined || lifeState === "exiting") {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = {
            x: e.clientX,
            y: e.clientY,
            lifted: false,
            timer: window.setTimeout(lift, 260)
        };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const start = press.current;
        if (
            start &&
            !start.lifted &&
            Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4
        ) {
            lift();
        }
    };
    const onPointerEnd = () => {
        const start = press.current;
        press.current = null;
        if (!start || id === undefined) {
            return;
        }
        window.clearTimeout(start.timer);
        pokePassenger(id, start.lifted ? "drop" : "click");
    };

    return (
        <Container
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            index={index}
            lifeState={lifeState}
            carWidth={carWidth}
            carId={carId}
            placeInCar={placeInCar}
            carsToRight={numberOfCars - (carId === null ? 0 : carId)}
            mood={mood}
            arriving={!arrived}
            frac={frac}
            flip={floor !== undefined && floor % 2 === 1}
            atFloor={floor}
            style={
                lifeState === "stairs"
                    ? stairsPlace(frac || 0, floor !== undefined && floor % 2 === 1)
                    : undefined
            }
            side={side || "left"}
            seed={(id !== undefined ? id : index) % 9}
        >
            {mood && SAYS[mood] ? <Say>{SAYS[mood]}</Say> : null}
            {mood && EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
            {vip ? <Crown>👑</Crown> : null}
            <Walk
                walking={cameFromOutside || lifeState === "give-up"}
                climbing={lifeState === "stairs" || lifeState.indexOf("exiting") === 0}
            >
                <FloorInfo>{destination}</FloorInfo>
                <StickManStyled color={color}>
                    <StickManHead>
                        {FACES[mood || "calm"] || FACES.calm}
                    </StickManHead>
                </StickManStyled>
            </Walk>
        </Container>
    );
};

const sameProps = (a: StickManProps, b: StickManProps) =>
    a.index === b.index &&
    (Object.keys(a.data) as (keyof StickManProps["data"])[]).every(
        k => a.data[k] === b.data[k]
    ) &&
    Object.keys(a.data).length === Object.keys(b.data).length;

export default React.memo(StickMan, sameProps);
