import React, { useContext, useEffect } from "react";
import styled from "styled-components";
import { BuildingContext } from "../../context";
import { EGG_LINES, EggState, eggLine } from "../../game/easteregg";
import { loadClip, playClip } from "../../game/sound";

// the voice and the bubble of the easter egg: the recordings themselves are heard (never the game's voices), and the bubble is up as long as the line
// sounds and a moment longer. Drawn by the car of the scene, above it.
const url = (i: number) => (process.env.PUBLIC_URL || "") + `/sounds/easteregg/line${i + 1}.mp3`;

const Bubble = styled.div<{ who: number; tail: string }>`
    position: absolute;
    bottom: calc(100% - 8px);
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: 144px;
    padding: 4px 8px;
    border: 2px solid ${props => (props.who === 1 ? "#23262e" : "#6b7230")};
    border-radius: 8px;
    background: #fff;
    color: #222;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    pointer-events: none;
    /* the tail points down at the one who speaks: alone he stands in the middle of the car, then on the left and his neighbour on the right */
    &::after {
        content: "";
        position: absolute;
        top: 100%;
        left: ${props => props.tail};
        margin-left: -6px;
        border: 6px solid transparent;
        border-top-color: ${props => (props.who === 1 ? "#23262e" : "#6b7230")};
    }
`;

export const EggSpeech = ({ egg }: { egg: EggState }) => {
    const { paused } = useContext(BuildingContext);
    const line = eggLine(egg);
    useEffect(() => {
        EGG_LINES.forEach((_, i) => loadClip(url(i)));
    }, []);
    useEffect(() => {
        // (after a pause the line goes on from where the picture stands)
        if (line < 0 || paused || egg.ms >= EGG_LINES[line].ms) {
            return undefined;
        }
        return playClip(url(line), egg.ms / 1000);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [line, paused]);
    if (line < 0) {
        return null;
    }
    const { who, text } = EGG_LINES[line];
    return (
        <Bubble who={who} tail={line === 0 ? "50%" : who === 1 ? "30%" : "70%"} data-egg-bubble={line + 1}>
            {text}
        </Bubble>
    );
};
