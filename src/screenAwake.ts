import { useEffect } from "react";

// THE SCREEN STAYS ON WHILE THE GAME IS PLAYED. A phone dims and locks after half a minute without a touch, and this game is mostly watched. The run itself
// decides how long: while the building lives the browser is asked to keep the screen on (Screen Wake Lock; a browser without it simply does what it always
// did). There is no timer. In the menu, the pause, the shop of a phone, the night screen, a choice and the result the phone goes dark as usual.

/** starts keeping the screen on; returns the function that stops it */
export const keepScreenAwake = (): (() => void) => {
    const api = (navigator as any).wakeLock; // (TypeScript 3.9 does not know it yet)
    if (!api || !api.request) {
        return () => undefined;
    }
    let lock: any = null;
    let asking = false;
    let stopped = false;
    const wanted = () => !stopped && document.visibilityState === "visible";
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
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("pointerdown", ask, true);
    window.addEventListener("keydown", ask, true);
    ask();
    return () => {
        stopped = true;
        document.removeEventListener("visibilitychange", ask);
        window.removeEventListener("pointerdown", ask, true);
        window.removeEventListener("keydown", ask, true);
        drop();
    };
};

/** keeps the screen on for as long as `on` is true (the run is being played) */
export const useScreenAwake = (on: boolean) => useEffect(() => (on ? keepScreenAwake() : undefined), [on]);
