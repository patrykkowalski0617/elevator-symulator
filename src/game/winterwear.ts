import { useEffect, useState } from "react";

// Is it cold enough for hats and scarves right now? The weather (BuildingWeather) says so with setCold; the people ask with useCold.
let cold = false;
const listeners = new Set<(c: boolean) => void>();

export const setCold = (c: boolean) => {
    if (c !== cold) {
        cold = c;
        listeners.forEach(f => f(c));
    }
};
export const isColdNow = (): boolean => cold;

export const useCold = (): boolean => {
    const [c, setC] = useState(cold);
    useEffect(() => {
        listeners.add(setC);
        setC(cold);
        return () => {
            listeners.delete(setC);
        };
    }, []);
    return c;
};
