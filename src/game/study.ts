import { UPGRADES } from "./game";

// A headless player that follows the rules of Game.tsx (arrivals, VIPs, special guests,
// breakdowns, alarms, rent, shop). The profiles differ in what the player bothers to do.

export const seeded = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
};

export interface Profile {
    name: string;
    buy: boolean;
    order: string[];
    cheer: boolean;
    engineerMs: number | null; // how long until a broken car gets its engineer called
    send: boolean;
    // the styles of play (long game)
    expressManage?: boolean; // keeps the stops of the express car where the demand is
    rushSend?: boolean; // sends a car to the lobby before the evening rush and up before the morning one
    cheerBelow?: number; // cheers up whoever has less patience than this (0.3 by default)
    apm?: number; // the most actions a minute a human can do (no limit by default)
}

const REST = ["car", "doors", "coffee", "music", "sensor", "maintenance", "parking", "vipkey", "indicator", "engineer", "concierge", "speed", "express", "express2", "service", "dispatcher"];
const full = (first: string[]) => {
    // the listed purchases first, then everything that is left, in rounds of one level each
    const left: { [k: string]: number } = {};
    UPGRADES.forEach(u => (left[u.id] = u.prices.length));
    const out: string[] = [];
    first.forEach(id => {
        if (left[id] > 0) {
            left[id]--;
            out.push(id);
        }
    });
    for (let round = 0; round < 5; round++) {
        REST.forEach(id => {
            if (left[id] > 0) {
                left[id]--;
                out.push(id);
            }
        });
    }
    return out;
};

const MIXED = ["car", "indicator", "coffee", "doors", "car", "music", "sensor", "coffee", "maintenance", "car", "doors", "parking", "indicator", "speed", "speed", "express"];
const LIFTS = ["car", "doors", "car", "coffee", "doors", "car", "speed", "doors", "indicator", "maintenance", "speed", "maintenance", "speed", "express"];
const LOBBY = ["coffee", "music", "indicator", "coffee", "music", "sensor", "indicator", "coffee", "indicator", "doors", "car", "maintenance"];

const EXPRESS = ["car", "coffee", "car", "express", "indicator", "doors", "express", "coffee", "speed", "maintenance", "car", "speed"];
const NOVICE = ["doors", "car", "express", "speed", "express", "music", "coffee", "sensor", "indicator"]; // the first buys of a real first-time player
const COMFORT = ["car", "coffee", "music", "indicator", "car", "coffee", "sensor", "music", "indicator", "coffee", "doors", "maintenance", "indicator"];

export const PROFILES: Profile[] = [
    { name: "passive", buy: false, order: [], cheer: false, engineerMs: null, send: false },
    { name: "casual", buy: true, order: full(MIXED), cheer: false, engineerMs: 9000, send: false },
    { name: "mixed", buy: true, order: full(MIXED), cheer: true, engineerMs: 3000, send: true },
    { name: "lifts", buy: true, order: full(LIFTS), cheer: true, engineerMs: 3000, send: true },
    { name: "lobby", buy: true, order: full(LOBBY), cheer: true, engineerMs: 3000, send: true },
    { name: "express", buy: true, order: full(EXPRESS), cheer: true, engineerMs: 3000, send: true, expressManage: true },
    { name: "rush", buy: true, order: full(MIXED), cheer: true, engineerMs: 3000, send: true, rushSend: true },
    { name: "comfort", buy: true, order: full(COMFORT), cheer: true, engineerMs: 3000, send: false, cheerBelow: 0.5, apm: 14 },
    // a first-time player (the real logs: 7-10 purchases in 8-10 minutes, express and speed bought early, the engineer called late, hardly ever sends a car)
    { name: "novice", buy: true, order: full(NOVICE), cheer: true, engineerMs: 12000, send: false, cheerBelow: 0.4, apm: 6 },
    // a human: the mixed style, but with only so many actions a minute and a slower hand
    { name: "human", buy: true, order: full(MIXED), cheer: true, engineerMs: 6000, send: true, apm: 10 }
];

