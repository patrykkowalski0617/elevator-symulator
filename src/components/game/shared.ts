import { maxCarsForScreen } from "../../screen";

export const TICK_MS = 250;
// the test lab is a development tool: it does not exist in a production build
export const IS_DEV = process.env.NODE_ENV === "development";
// four cars on every screen (a cabin holds four people too); on a phone the riders just stand closer together
const MAX_CARS = 4;
export const carLimit = () => Math.min(MAX_CARS, maxCarsForScreen());

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

// The lab is for development, but typing ROBERT (capital letters, any time) opens it in the production build too. It is remembered.
const LAB_KEY = "lift-lab-unlocked";
export const labWasUnlocked = (): boolean => {
    try {
        return IS_DEV || window.localStorage.getItem(LAB_KEY) === "1";
    } catch (e) {
        return IS_DEV;
    }
};
export const rememberLabUnlocked = () => {
    try {
        window.localStorage.setItem(LAB_KEY, "1");
    } catch (e) {
        // private mode: it stays for this visit only
    }
};
export const LAB_WORD = "ROBERT";
