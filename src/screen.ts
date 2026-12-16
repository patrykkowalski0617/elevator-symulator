import { useEffect, useState } from "react";

// The building is as wide as the screen allows, and every car takes 64 px:
// on a phone fewer cars fit next to the lobbies.
export const isPhone = () => window.innerWidth <= 820;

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

/** a touch screen: no mouse, no right click */
export const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/** the texts of the game talk about clicks: on a touch screen it is taps and a long press */
export const forTouch = (text: string): string =>
    isTouch()
        ? text
              .replace(/Right-click/g, "Press and hold")
              .replace(/right-click/g, "press and hold")
              .replace(/\bClick\b/g, "Tap")
              .replace(/\bclick\b/g, "tap")
              .replace(/🖱/g, "👆")
        : text;
