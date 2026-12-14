import React, { useContext, useEffect, useRef, useState } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import { floorColor } from "../../style_mixin";
import {
    Container,
    StickManStyled,
    StickManHead,
    FloorInfo,
    MoodBubble,
    Say,
    Walk
} from "./StickManStyled";

// what the head looks like for each mood
const FACES: { [mood: string]: string } = {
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
        lifeState: string;
        destination: number;
        carId: number | null;
        placeInCar: number | null;
    };
    index: number;
};

const StickMan = ({ data, index }: StickManProps) => {
    const { numberOfFloors, carWidth } = useContext(BuildingContext);
    const { sim, pokePassenger } = useContext(ShaftContext);
    const numberOfCars = sim.cars.length;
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
        floor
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
            onFloor={floor}
            side={side || "left"}
            seed={(id !== undefined ? id : index) % 9}
        >
            {mood && SAYS[mood] ? <Say>{SAYS[mood]}</Say> : null}
            {mood && EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
            <Walk
                walking={cameFromOutside || lifeState === "give-up"}
                climbing={lifeState === "stairs"}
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

export default StickMan;
