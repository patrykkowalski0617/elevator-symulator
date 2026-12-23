import React, { useEffect, useRef, useState } from "react";
import { CHATS, JOKES, jokeLineMs } from "../../game/jokes";
import { speak } from "../../game/voice";
import { Small } from "./GameStyled";
import { Btn } from "../ui";
import { PlayIcon } from "./icons";
import { SP, T } from "./theme";

// The babble of the people: every press plays another conversation (a joke or a chat from the line) between two voices, one on each side.
const ALL = [...JOKES, ...CHATS];

export const VoiceDemo: React.FC = () => {
    const [shown, setShown] = useState<Array<{ who: number; text: string }>>([]);
    const timers = useRef<number[]>([]);
    const last = useRef(-1);
    const stop = () => {
        timers.current.forEach(t => window.clearTimeout(t));
        timers.current = [];
    };
    useEffect(() => stop, []);
    const next = () => {
        stop();
        let i = Math.floor(Math.random() * ALL.length);
        if (i === last.current) {
            i = (i + 1) % ALL.length;
        }
        last.current = i;
        const lines = ALL[i];
        // two different people: their numbers decide their voices
        const a = Math.floor(Math.random() * 40);
        const ids = [a, a + 1 + Math.floor(Math.random() * 7)];
        setShown([]);
        let at = 0;
        lines.forEach((text, k) => {
            const who = k % 2;
            timers.current.push(
                window.setTimeout(() => {
                    setShown(s => [...s, { who, text }]);
                    speak(text, { id: ids[who], mood: "talking", side: who ? "right" : "left", priority: true });
                }, at)
            );
            at += jokeLineMs(text);
        });
        // a joke ends with laughter
        if (i < JOKES.length) {
            timers.current.push(
                window.setTimeout(() => {
                    setShown(s => [...s, { who: 2, text: "Hahaha!" }]);
                    speak("Hahaha!", { id: ids[1], mood: "laughing", side: "right", priority: true });
                }, at)
            );
        }
    };
    return (
        <div>
            <Btn small onClick={next}>
                <PlayIcon /> Another conversation
            </Btn>
            <div style={{ marginTop: SP[2], minHeight: 60, maxWidth: 360 }}>
                {shown.map((s, k) => (
                    <Small key={k} style={{ color: s.who === 2 ? T.good : T.muted, textAlign: s.who === 1 ? "right" : "left" }}>
                        {s.text}
                    </Small>
                ))}
            </div>
        </div>
    );
};
