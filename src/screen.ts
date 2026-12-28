import { useEffect, useState } from "react";
import { getLang, LANGUAGES } from "./i18n";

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

/** the texts of the game talk about clicks: on a touch screen it is taps and a long press (each language has its own words for it) */
export const forTouch = (text: string): string => LANGUAGES[getLang()].forPointer(text, isTouch() ? "touch" : isHybrid() ? "hybrid" : "mouse");
