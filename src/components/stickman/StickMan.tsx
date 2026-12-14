import React, { useContext } from "react";
import { BuildingContext, ShaftContext } from "../../context";
import { floorColor } from "../../style_mixin";
import {
    Container,
    StickManStyled,
    StickManHead,
    FloorInfo,
    MoodBubble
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
    leaving: "🙄"
};

// extra symbol floating next to the head
const EXTRAS: { [mood: string]: string } = {
    chatting: "💬",
    furious: "💢",
    hopeful: "👀",
    sleepy: "💤"
};

type StickManProps = {
    data: {
        id?: number;
        mood?: string;
        side?: string;
        lifeState: string;
        destination: number;
        carId: number | null;
        placeInCar: number | null;
    };
    index: number;
};

const StickMan = ({ data, index }: StickManProps) => {
    const { numberOfFloors, carWidth } = useContext(BuildingContext);
    const numberOfCars = useContext(ShaftContext).sim.cars.length;
    const {
        lifeState,
        destination,
        carId,
        placeInCar,
        mood,
        id,
        side
    } = data;
    const color = floorColor({ numberOfFloors, floorNumber: destination });

    return (
        <Container
            index={index}
            lifeState={lifeState}
            carWidth={carWidth}
            carId={carId}
            placeInCar={placeInCar}
            carsToRight={numberOfCars - (carId === null ? 0 : carId)}
            mood={mood}
            side={side || "left"}
            seed={(id !== undefined ? id : index) % 9}
        >
            {mood && EXTRAS[mood] ? <MoodBubble>{EXTRAS[mood]}</MoodBubble> : null}
            <FloorInfo>{destination}</FloorInfo>
            <StickManStyled color={color}>
                <StickManHead>{FACES[mood || "calm"] || FACES.calm}</StickManHead>
            </StickManStyled>
        </Container>
    );
};

export default StickMan;
