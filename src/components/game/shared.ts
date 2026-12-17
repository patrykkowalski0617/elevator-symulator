import { maxCarsForScreen } from "../../screen";

export const TICK_MS = 250;
// the test lab is a development tool: it does not exist in a production build
export const IS_DEV = process.env.NODE_ENV === "development";
// four cars on every screen (a cabin holds four people too); on a phone the riders just stand closer together
const MAX_CARS = 4;
export const carLimit = () => Math.min(MAX_CARS, maxCarsForScreen());

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

