import { maxCarsForScreen } from "../../screen";

export const TICK_MS = 250;
// the test lab is a development tool: it does not exist in a production build
export const IS_DEV = process.env.NODE_ENV === "development";
const MAX_CARS = 6;
export const carLimit = () => Math.min(MAX_CARS, maxCarsForScreen());

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);
