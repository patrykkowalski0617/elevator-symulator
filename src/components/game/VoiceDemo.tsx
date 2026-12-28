import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { CHATS, JOKES, jokeLineMs } from "../../game/jokes";
import { Voice, speak as speakNew } from "../../game/voice";
import { speak as speakOld } from "../../game/voiceOld";
import { Small } from "./GameStyled";
import { Btn, Segmented } from "../ui";
import { PlayIcon } from "./icons";
import { FS, R, SP, T } from "./theme";
import { t } from "../../i18n";

// The babble of the people: every press plays another conversation (a joke or a chat from the line) between two voices, one on each side.
// "Again" plays the same one, so that the two voices can be compared on the same words: "Pixienglish" (English said sound by sound, voice.ts)
// and "Squeakish" (all-cartoon squeaks, voiceOld.ts). The player sees only these names, never "old" or "new".
const ALL = [...JOKES, ...CHATS];

/** what the player is told about each voice */
export const ABOUT = {
    new: "The voice of the game: the words of the bubble said the way English sounds, by a little cartoon mouth.",
    old: "Pure cartoon squeaks: no English in it at all."
};

// the box of the demo: the choice and the buttons on one row, the conversation below, as speech bubbles from the left and the right
const Card = styled.div`
    max-width: 560px;
    margin-top: ${SP[3]}px;
    padding: ${SP[3]}px;
    background: ${T.steel};
    border: 1px solid ${T.line};
    border-radius: ${R.lg}px;
`;
const Controls = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${SP[2]}px;
`;
const Talk = styled.div`
    display: flex;
    flex-direction: column;
    gap: ${SP[1] + 2}px;
    min-height: 132px;
    margin-top: ${SP[3]}px;
    padding-top: ${SP[3]}px;
    border-top: 1px solid ${T.line};
`;
const Bubble = styled.div<{ $right: boolean; $laugh: boolean }>`
    align-self: ${p => (p.$right || p.$laugh ? "flex-end" : "flex-start")};
    max-width: 78%;
    padding: ${SP[1]}px ${SP[2] + 2}px;
    border-radius: ${R.md}px;
    border-bottom-left-radius: ${p => (p.$right || p.$laugh ? R.md : 3)}px;
    border-bottom-right-radius: ${p => (p.$right || p.$laugh ? 3 : R.md)}px;
    background: ${p => (p.$right || p.$laugh ? T.plateHi : T.plate)};
    color: ${p => (p.$laugh ? T.good : T.text)};
    font-size: ${FS.md}px;
    line-height: 1.4;
`;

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
        <Card>
            <Controls>
                <Segmented style={{ width: 240 }}>
                    {(["new", "old"] as const).map(w => (
                        <button key={w} className={which === w ? "on" : ""} onClick={() => setWhich(w)}>
                            {t(w === "new" ? "Pixienglish" : "Squeakish")}
                        </button>
                    ))}
                </Segmented>
                <Btn small onClick={() => next()}>
                    <PlayIcon /> {t("Another conversation")}
                </Btn>
                <Btn small onClick={() => next(true)} disabled={last.current < 0}>
                    {t("Again")}
                </Btn>
            </Controls>
            <Small style={{ marginTop: SP[2], color: T.dim }}>{t(ABOUT[which])}</Small>
            <Talk>
                {shown.length ? (
                    shown.map((s, k) => (
                        <Bubble key={k} $right={s.who === 1} $laugh={s.who === 2}>
                            {t(s.text)}
                        </Bubble>
                    ))
                ) : (
                    <Small style={{ color: T.dim, margin: "auto", textAlign: "center" }}>{t("Press “Another conversation” to listen.")}</Small>
                )}
            </Talk>
        </Card>
    );
};
