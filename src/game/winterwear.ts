import { useEffect, useState } from "react";

// What the weather asks people to wear and carry right now. BuildingWeather says it with setWear (a few steps, not every tick), the people ask with useWear / useCold.
// cold: hats and scarves (Winter.tsx). rain: an umbrella. snow: snow on the head and the shoulders. sun: sunglasses (Carry.tsx).
export interface Wear {
    cold: boolean;
    rain: boolean;
    snow: boolean;
    sun: boolean;
}
const NONE: Wear = { cold: false, rain: false, snow: false, sun: false };
let wear: Wear = NONE;
const listeners = new Set<(w: Wear) => void>();

export const setWear = (patch: Partial<Wear>) => {
    const next = { ...wear, ...patch };
    if (next.cold !== wear.cold || next.rain !== wear.rain || next.snow !== wear.snow || next.sun !== wear.sun) {
        wear = next;
        listeners.forEach(f => f(next));
    }
};
export const setCold = (c: boolean) => setWear({ cold: c });
export const isColdNow = (): boolean => wear.cold;

export const useWear = (): Wear => {
    const [w, setW] = useState(wear);
    useEffect(() => {
        listeners.add(setW);
        setW(wear);
        return () => {
            listeners.delete(setW);
        };
    }, []);
    return w;
};
export const useCold = (): boolean => useWear().cold;
