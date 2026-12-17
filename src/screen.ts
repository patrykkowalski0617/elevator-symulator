import { useEffect, useState } from "react";

// The building is as wide as the screen allows, and every car takes 64 px:
// on a phone fewer cars fit next to the lobbies.
export const isPhone = () => window.innerWidth <= 820;
/** wide enough for the catalog side by side: the scene on the left, the cards on the right */
export const isWideCatalog = () => window.innerWidth >= 1000;

export const maxCarsForScreen = () => {
    return 4; // the same on every screen: four cars, on a phone the riders stand closer
};

const PHONE = "(max-width: 820px)";

/** true on a phone-sized screen: the UI is then a full-screen app */
export const usePhone = () => {
    const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
    useEffect(() => {
        const mq = window.matchMedia(PHONE);
        const on = () => setPhone(mq.matches);
        mq.addListener(on);
        return () => mq.removeListener(on);
    }, []);
    return phone;
};

const media = (q: string) => !!window.matchMedia && window.matchMedia(q).matches;
const touchPoints = () => (typeof navigator !== "undefined" && navigator.maxTouchPoints) || 0;
/** a touch screen: no mouse, no right click (a finger is the main pointer, or there is a touch screen and nothing can hover) */
export const isTouch = () => media("(pointer: coarse)") || (touchPoints() > 0 && media("(hover: none)"));
/** a mouse and a touch screen both (a laptop with a touch screen): the texts name both ways */
const isHybrid = () => !isTouch() && (media("(any-pointer: coarse)") || touchPoints() > 0);

/** the texts of the game talk about clicks: on a touch screen it is taps and a long press */
export const forTouch = (text: string): string =>
    isTouch()
        ? text
              .replace(/Right-click/g, "Press and hold")
              .replace(/right-click/g, "press and hold")
              .replace(/\bClicks\b/g, "Taps")
              .replace(/\bclicks\b/g, "taps")
              .replace(/\bClick\b/g, "Tap")
              .replace(/\bclick\b/g, "tap")
              .replace(/\bclicked\b/g, "tapped")
              .replace(/🖱/g, "👆")
        : isHybrid()
        ? text.replace(/Right-click/g, "Right-click (or press and hold)").replace(/right-click/g, "right-click (or press and hold)")
        : text;
