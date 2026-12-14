import { useEffect, useState } from "react";

// The building is as wide as the screen allows, and every car takes 64 px:
// on a phone fewer cars fit next to the lobbies.
export const isPhone = () => window.innerWidth <= 820;

export const maxCarsForScreen = () => {
    const w = window.innerWidth;
    return w < 480 ? 3 : 6;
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
