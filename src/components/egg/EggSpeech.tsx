import React, { useContext, useEffect } from "react";
import styled from "styled-components";
import { BuildingContext } from "../../context";
import { EggMan, EggState, WIERTLA_CLIPS, WINDA_LINES, eggSaying } from "../../game/easteregg";
import { EGG_COLOR } from "./EggLook";
import { loadClip, playClip } from "../../game/sound";

// the voice and the bubble of the easter egg: the recordings themselves are heard (never the game's voices), and the bubble is up as long as the line
// sounds and a moment longer. Drawn by the car of the scene, above it.
const url = (clip: string) => (process.env.PUBLIC_URL || "") + `/sounds/easteregg/${clip}.mp3`;

const Bubble = styled.div<{ who: EggMan; tail: string }>`
    position: absolute;
    bottom: calc(100% - 8px);
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: 144px;
    padding: 4px 8px;
    border: 2px solid ${props => EGG_COLOR[props.who]};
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
        border-top-color: ${props => EGG_COLOR[props.who]};
    }
    /* a thought: a cloud, in italics, with small puffs going down to the head instead of the tail */
    &[data-thought] {
        bottom: calc(100% + 4px);
        max-width: 168px;
        padding: 8px 12px;
        border-radius: 24px;
        background: #eef2f8;
        font-style: italic;
        font-weight: 500;
    }
    &[data-thought]::after {
        width: 12px;
        height: 12px;
        margin: 4px 0 0 -8px;
        border: 2px solid ${props => EGG_COLOR[props.who]};
        border-radius: 50%;
        background: #eef2f8;
    }
    &[data-thought]::before {
        content: "";
        position: absolute;
        top: 100%;
        left: ${props => props.tail};
        width: 8px;
        height: 8px;
        margin: 24px 0 0 -8px;
        border: 2px solid ${props => EGG_COLOR[props.who]};
        border-radius: 50%;
        background: #eef2f8;
    }
`;

export const EggSpeech = ({ egg }: { egg: EggState }) => {
    const { paused } = useContext(BuildingContext);
    const saying = eggSaying(egg);
    const clip = saying ? saying.clip : "";
    useEffect(() => {
        (egg.scene === "winda" ? WINDA_LINES : WIERTLA_CLIPS).forEach(c => loadClip(url(c.clip)));
    }, [egg.scene]);
    useEffect(() => {
        // one recording is played through, whatever bubbles it goes with (after a pause it goes on from where the picture stands)
        if (!saying || paused) {
            return undefined;
        }
        return playClip(url(saying.clip), saying.ms / 1000);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clip, paused]);
    if (!saying) {
        return null;
    }
    const { who, text, thought } = saying.line;
    // (alone in the car Adaś stands in the middle of it)
    const tail = egg.stage === "line1" ? "50%" : who === 1 ? "30%" : "70%";
    return (
        <Bubble who={who} tail={tail} data-egg-bubble={saying.index + 1} data-thought={thought ? "" : undefined}>
            {text}
        </Bubble>
    );
};
