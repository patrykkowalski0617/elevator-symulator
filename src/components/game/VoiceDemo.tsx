import React, { useEffect, useRef, useState } from "react";
import { CHATS, JOKES, jokeLineMs } from "../../game/jokes";
import { Voice, speak as speakNew } from "../../game/voice";
import { speak as speakOld } from "../../game/voiceOld";
import { Small } from "./GameStyled";
import { Btn, Segmented } from "../ui";
import { PlayIcon } from "./icons";
import { SP, T } from "./theme";

// The babble of the people: every press plays another conversation (a joke or a chat from the line) between two voices, one on each side.
// "Again" plays the same one, so that the old babble and the new one (English said sound by sound) can be compared on the same words.
const ALL = [...JOKES, ...CHATS];

export const VoiceDemo: React.FC = () => {
    const [shown, setShown] = useState<Array<{ who: number; text: string }>>([]);
    const timers = useRef<number[]>([]);
    const last = useRef(-1);
    const ids = useRef([0, 1]);
    const [which, setWhich] = useState<"new" | "old">("new");
    const said = useRef(which);
    said.current = which;
    const speak = (text: string, v: Voice) => (said.current === "old" ? speakOld : speakNew)(text, v);
    const stop = () => {
        timers.current.forEach(t => window.clearTimeout(t));
        timers.current = [];
    };
    useEffect(() => stop, []);
    const next = (again = false) => {
        stop();
        let i = last.current;
        if (!again || i < 0) {
            i = Math.floor(Math.random() * ALL.length);
            if (i === last.current) {
                i = (i + 1) % ALL.length;
            }
            // two different people: their numbers decide their voices
            const a = Math.floor(Math.random() * 40);
            ids.current = [a, a + 1 + Math.floor(Math.random() * 7)];
        }
        last.current = i;
        const lines = ALL[i];
        const who2 = ids.current;
        setShown([]);
        let at = 0;
        lines.forEach((text, k) => {
            const who = k % 2;
            timers.current.push(
                window.setTimeout(() => {
                    setShown(s => [...s, { who, text }]);
                    speak(text, { id: who2[who], mood: "talking", side: who ? "right" : "left", priority: true });
                }, at)
            );
            at += jokeLineMs(text);
        });
        // a joke ends with laughter
        if (i < JOKES.length) {
            timers.current.push(
                window.setTimeout(() => {
                    setShown(s => [...s, { who: 2, text: "Hahaha!" }]);
                    speak("Hahaha!", { id: who2[1], mood: "laughing", side: "right", priority: true });
                }, at)
            );
        }
    };
    return (
        <div>
            <Segmented style={{ maxWidth: 220, marginBottom: SP[2] }}>
                {(["new", "old"] as const).map(w => (
                    <button key={w} className={which === w ? "on" : ""} onClick={() => setWhich(w)}>
                        {w === "new" ? "New voice" : "Old voice"}
                    </button>
                ))}
            </Segmented>
            <div style={{ display: "flex", gap: SP[2] }}>
                <Btn small onClick={() => next()}>
                    <PlayIcon /> Another conversation
                </Btn>
                <Btn small onClick={() => next(true)} disabled={last.current < 0}>
                    Again
                </Btn>
            </div>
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
