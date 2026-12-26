import React, { useEffect, useRef, useState } from "react";
import { Mimic, enterMimic, leaveMimic, mimicKey, mimicOf, pauseMimic, showMimic } from "../../game/mimics";

/**
 * The face of a drawn person (game/mimics.ts decides what it shows). `carriedStyle`: he was drawn anew in the middle of this face (he stepped into the car), and
 * this many ms of it are behind him: the animation goes on from there.
 */
export const useMimic = (id: number | undefined, want: string | undefined, paused = false, demo = false): { mood: string | undefined; mimic: Mimic; carriedStyle: React.CSSProperties | undefined } => {
    const [, again] = useState(0);
    const now = performance.now();
    const key = id === undefined ? undefined : mimicKey(id, demo);
    const own = useRef<{ mimic: Mimic; turn: number; past: number } | null>(null);
    const first = !own.current;
    if (!own.current) {
        own.current = { mimic: mimicOf(key, want, now), turn: 0, past: 0 };
    }
    const mimic = own.current.mimic;
    pauseMimic(mimic, paused, now);
    const mood = showMimic(mimic, want, now);
    if (first) {
        const past = now - mimic.since;
        own.current.turn = mimic.turn;
        own.current.past = now < mimic.until && past > 30 ? past : 0;
    }
    useEffect(() => {
        enterMimic(mimic);
        return () => leaveMimic(key, mimic);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // the feeling has changed, but the face is not over yet: look again when it is
    useEffect(() => {
        if (mood === want || paused) {
            return undefined;
        }
        let timer = 0;
        const look = () => {
            const left = mimic.until - performance.now();
            if (left > 0) {
                timer = window.setTimeout(look, left + 5);
            } else {
                again(n => n + 1);
            }
        };
        look();
        return () => window.clearTimeout(timer);
    }, [mood, want, paused, mimic]);
    // (a yawn has its own way of going on: StickMan.tsx)
    const carried = own.current.turn === mimic.turn && mood !== "yawning" ? own.current.past : 0;
    return { mood, mimic, carriedStyle: carried ? { animationDelay: `${-Math.round(carried)}ms` } : undefined };
};
