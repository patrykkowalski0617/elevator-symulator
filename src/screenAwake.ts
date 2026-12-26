import { useEffect } from "react";

// THE SCREEN STAYS ON. A phone dims and locks after half a minute without a touch, and this game is mostly watched. While the page is visible (a run, the
// pause, the menu) the browser is asked to keep the screen on (Screen Wake Lock; a browser without it simply does what it always did).
// After AWAKE_MS without a touch or a key nobody is watching any more (the player fell asleep): the screen may go off. The next touch asks again.

export const AWAKE_MS = 45 * 60 * 1000;

/** starts keeping the screen on; returns the function that stops it */
export const keepScreenAwake = (): (() => void) => {
    const api = (navigator as any).wakeLock; // (TypeScript 3.9 does not know it yet)
    if (!api || !api.request) {
        return () => undefined;
    }
    let lock: any = null;
    let asking = false;
    let stopped = false;
    let touched = Date.now();
    let timer = 0;
    const wanted = () => !stopped && document.visibilityState === "visible" && Date.now() - touched < AWAKE_MS;
    const drop = () => {
        const l = lock;
        lock = null;
        if (l) {
            l.release().catch(() => undefined);
        }
    };
    const ask = () => {
        if (lock || asking || !wanted()) {
            return;
        }
        asking = true;
        api.request("screen").then(
            (l: any) => {
                asking = false;
                lock = l;
                // the browser takes it away by itself when the tab is hidden
                l.addEventListener("release", () => {
                    if (lock === l) {
                        lock = null;
                    }
                });
                if (!wanted()) {
                    drop();
                }
            },
            () => {
                asking = false; // refused (a low battery, no touch yet): the next touch asks again
            }
        );
    };
    const arm = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(drop, AWAKE_MS);
    };
    const onTouch = () => {
        touched = Date.now();
        arm();
        ask();
    };
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("pointerdown", onTouch, true);
    window.addEventListener("keydown", onTouch, true);
    arm();
    ask();
    return () => {
        stopped = true;
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", ask);
        window.removeEventListener("pointerdown", onTouch, true);
        window.removeEventListener("keydown", onTouch, true);
        drop();
    };
};

export const useScreenAwake = () => useEffect(keepScreenAwake, []);
