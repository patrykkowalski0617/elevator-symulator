import { SimEvent, Perks, HOLD_MS, HOLD_COOLDOWN_MS } from "../simulation/engine";
import { Level } from "./levels";

export type Difficulty = "easy" | "normal" | "hard";

export const DIFFICULTIES: {
    [d in Difficulty]: {
        name: string;
        blurb: string;
        crowd: number; // more or fewer people
        patience: number; // how long they wait
        loss: number; // how much a fed-up guest hurts satisfaction
        coins: number; // what a delivery pays
    };
} = {
    easy: { name: "Easy", blurb: "Fewer people, more patience, kinder losses, more coins.", crowd: 0.75, patience: 1.25, loss: 0.75, coins: 1.25 },
    normal: { name: "Normal", blurb: "The way it was meant to be.", crowd: 1, patience: 1, loss: 1, coins: 1 },
    hard: { name: "Hard", blurb: "A bigger crowd, less patience, harsher losses, fewer coins.", crowd: 1.3, patience: 0.8, loss: 1.3, coins: 0.85 }
};

export type Status = "playing" | "won" | "lost";

export interface GameState {
    levelId: string;
    diff: Difficulty;
    status: Status;
    why: string; // shown on the result screen
    satisfaction: number; // 0..100, the game ends at 0
    coins: number;
    score: number;
    delivered: number;
    gaveUp: number;
    vipDelivered: number;
    vipLost: number;
    waitTotalMs: number;
    bought: { [upgradeId: string]: number };
    stars: number;
}

export const START_SATISFACTION = 80;

export const newGame = (level: Level, diff: Difficulty = "normal"): GameState => ({
    levelId: level.id,
    diff,
    status: "playing",
    why: "",
    satisfaction: START_SATISFACTION,
    coins: 40,
    score: 0,
    delivered: 0,
    gaveUp: 0,
    vipDelivered: 0,
    vipLost: 0,
    waitTotalMs: 0,
    bought: {},
    stars: 0
});

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** a message for the news ticker about a big moment */
export interface Feedback {
    text: string;
    tone: "good" | "bad" | "vip";
}

/** score one thing that happened in the building; returns a message for big moments */
// The endless tower is a long game with the whole shop to buy on the way up:
// everything pays more there.
export let ENDLESS_PAY = 2.5;
// (the balance study changes it)
export const setEndlessPay = (n: number) => {
    ENDLESS_PAY = n;
};

export const applyEvent = (g: GameState, e: SimEvent): Feedback | null => {
    if (g.status !== "playing") {
        return null;
    }
    const d = DIFFICULTIES[g.diff || "normal"];
    const pay = d.coins * (g.levelId === "endless" ? ENDLESS_PAY : 1);
    if (e.kind === "delivered") {
        const waited = e.waitedMs / 1000;
        g.delivered++;
        g.waitTotalMs += e.waitedMs;
        g.satisfaction = clamp(
            g.satisfaction +
                (waited < 15 ? 2.5 : waited < 35 ? 1.5 : waited < 60 ? 0.5 : -0.5)
        );
        g.coins += Math.round((4 + (waited < 20 ? 3 : 0)) * pay);
        g.score += 10 + Math.max(0, 40 - Math.round(waited));
        if (e.vip) {
            g.vipDelivered++;
            // a VIP counts the whole trip: waiting plus riding
            const total = (e.waitedMs + e.rideMs) / 1000;
            if (total > 75) {
                g.satisfaction = clamp(g.satisfaction - 4 * d.loss);
                return { text: "The VIP arrived far too late. The boss noticed.", tone: "bad" };
            }
            const quick = total < 40;
            g.satisfaction = clamp(g.satisfaction + (quick ? 4 : 1));
            const prize = Math.round((quick ? 25 : 10) * pay);
            g.coins += prize;
            g.score += quick ? 150 : 60;
            return {
                text: quick
                    ? `VIP delivered in style! +${prize} coins`
                    : `VIP delivered. Late, but fine. +${prize} coins`,
                tone: "vip"
            };
        }
        return null;
    }
    if (e.kind === "complaint") {
        // somebody who cannot take the stairs has waited far too long
        g.satisfaction = clamp(g.satisfaction - 7 * d.loss);
        g.score = Math.max(0, g.score - 15);
        return { text: "A guest on wheels waited far too long. A complaint!", tone: "bad" };
    }
    g.gaveUp++;
    // walking one or two floors is no disaster; a long climb is
    const far = e.floors <= 1 ? 0.4 : e.floors === 2 ? 0.6 : e.floors <= 4 ? 0.85 : 1;
    g.satisfaction = clamp(g.satisfaction - (e.angry ? 9 : 6) * d.loss * far);
    g.score = Math.max(0, g.score - 20);
    if (e.vip) {
        g.vipLost++;
        g.satisfaction = clamp(g.satisfaction - 8 * d.loss);
        return { text: "A VIP took the stairs! The boss is not happy.", tone: "bad" };
    }
    return {
        text: e.angry
            ? "Somebody stormed off to the stairs!"
            : "Somebody gave up and took the stairs.",
        tone: "bad"
    };
};

// Two ways to do well, so that no single build wins by default: more lifts
// carry more people (the goal), calmer lobbies keep them happy (satisfaction).
// The day is won with a decent number of deliveries; the stars reward either
// a very happy house or a very busy one.
// (a smaller crowd on Easy means fewer people to carry)
export const minDelivered = (level: Level, diff: Difficulty = "normal") =>
    Math.ceil(level.goal * 0.55 * Math.min(1, DIFFICULTIES[diff].crowd));

export const starsOf = (g: GameState, level: Level): number => {
    if (g.delivered < minDelivered(level, g.diff)) {
        return 0;
    }
    let s = 1;
    if (g.satisfaction >= 55 || g.delivered >= level.goal) {
        s++;
    }
    if (g.satisfaction >= 70 && g.delivered >= level.goal) {
        s++;
    }
    return s;
};

/** check the end of the game; `timeS` is the seconds played in this level */
export const checkEnd = (g: GameState, level: Level, timeS: number) => {
    if (g.status !== "playing") {
        return;
    }
    if (g.satisfaction <= 0) {
        g.status = "lost";
        g.why = level.durationS
            ? "The guests are fed up. Satisfaction hit zero."
            : "The guests are fed up. Your tower is empty!";
        return;
    }
    if (level.durationS && timeS >= level.durationS) {
        g.stars = starsOf(g, level);
        if (g.stars > 0) {
            g.status = "won";
            g.why = "The day is over and the building is still standing.";
        } else {
            g.status = "lost";
            g.why = `Only ${g.delivered} people were delivered, at least ${minDelivered(level, g.diff)} were needed.`;
        }
    }
};

// ---- the shop ----------------------------------------------------------

export interface Upgrade {
    id: string;
    name: string;
    desc: string;
    prices: number[]; // price of each level
}

export const UPGRADES: Upgrade[] = [
    { id: "car", name: "Extra car", desc: "Another lift joins the building. Every car costs 4 coins a minute in electricity.", prices: [110, 200, 320] },
    { id: "doors", name: "Faster door operators", desc: "Doors and boarding are faster.", prices: [60, 100, 150] },
    { id: "coffee", name: "Lobby seating & coffee", desc: "Comfy lobby, and coffee corners: people losing patience grab a coffee and calm down.", prices: [50, 90, 150] },
    { id: "music", name: "Elevator music", desc: "Missed cars and teasing bother people less.", prices: [30, 55] },
    { id: "sensor", name: "Polite riders", desc: "Riders hold the door for people who are still walking up to the car.", prices: [55] },
    { id: "maintenance", name: "Maintenance contract", desc: "Breakdowns are shorter, and the engineers come sooner.", prices: [70, 120] },
    { id: "parking", name: "Group control", desc: "Idle cars wait spread over the building, the first one in the lobby.", prices: [80] },
    { id: "vipkey", name: "VIP service key", desc: "A car with a VIP inside runs non-stop, and waiting VIPs are served first.", prices: [90] },
    { id: "express", name: "Express car", desc: "The last car skips floors: it stops only in the lobby and on the floors you pick. Level 2 also makes it faster. Needs 2+ cars.", prices: [120, 160] },
    { id: "indicator", name: "Hall indicators", desc: "Arrows over the doors, then floor numbers, then arrival times: people wait calmer once a car is on its way.", prices: [40, 80, 140] },
    { id: "speed", name: "High-speed drives", desc: "Every car drives and brakes faster, a quarter more with each level.", prices: [150, 260, 420, 650] }
];

export const perksFor = (bought: GameState["bought"]): Perks => {
    const n = (id: string) => bought[id] || 0;
    return {
        boardScale: Math.pow(0.8, n("doors")),
        patience: Math.pow(1.15, n("coffee")),
        calm: Math.pow(0.75, n("music")),
        holdMs: HOLD_MS,
        holdCooldownMs: HOLD_COOLDOWN_MS,
        sensor: n("sensor") > 0,
        indicator: n("indicator"),
        coffee: n("coffee"),
        parking: n("parking") > 0,
        vipKey: n("vipkey") > 0,
        maintenance: n("maintenance"),
        express: n("express"),
        speed: n("speed")
    };
};

// ---- running costs -----------------------------------------------------

/** coins per second: rent from happy tenants minus the electricity of the cars */
export const netPerSecond = (g: GameState, cars: number): number =>
    0.3 * (g.satisfaction / 100) - 0.07 * cars;

/** price of the next level of an upgrade, or null when maxed out (or no room for another car) */
export const priceOf = (
    g: GameState,
    up: Upgrade,
    carsNow: number,
    maxCars: number
): number | null => {
    const have = g.bought[up.id] || 0;
    if (have >= up.prices.length) {
        return null;
    }
    if (up.id === "car" && carsNow >= maxCars) {
        return null;
    }
    if (up.id === "express" && carsNow < 2) {
        return null;
    }
    return up.prices[have];
};

// ---- arrivals ----------------------------------------------------------

const randomInt = (rnd: () => number, min: number, max: number) =>
    Math.floor(rnd() * (max - min + 1)) + min;

// ---- the day ------------------------------------------------------------
// A residential building. The day of a level runs from 4:00 to 20:00; the
// endless tower lives through a whole day in four minutes, again and again.
// People leave for work between 6 and 9 and come home between 15 and 18.
export const DAY_START_H = 4;
export const DAY_END_H = 20;
export const ENDLESS_S_PER_H = 10;
export const MORNING_RUSH: [number, number] = [6, 9];
export const EVENING_RUSH: [number, number] = [15, 18];
const RUSH_MULT = 1.8; // busier than usual in the rush hours...
const QUIET_MULT = 0.7; // ...and calmer in between

/** the hour of the day (0..24) this many seconds into a level */
export const hourAt = (level: Level, timeS: number): number =>
    level.durationS
        ? DAY_START_H + ((DAY_END_H - DAY_START_H) * Math.min(1, timeS / level.durationS))
        : (DAY_START_H + 1 + timeS / ENDLESS_S_PER_H) % 24;

export const rushAt = (hour: number): "morning" | "evening" | null =>
    hour >= MORNING_RUSH[0] && hour < MORNING_RUSH[1]
        ? "morning"
        : hour >= EVENING_RUSH[0] && hour < EVENING_RUSH[1]
        ? "evening"
        : null;

/** morning: everybody leaves for work, evening: everybody comes home */
export const flowAt = (level: Level, timeS: number): "morning" | "day" | "evening" =>
    rushAt(hourAt(level, timeS)) || "day";

/** groups per minute at this moment */
export const crowdAt = (level: Level, timeS: number): number => {
    const rate = level.crowd + (level.rampPerMin || 0) * (timeS / 60);
    return rate * (flowAt(level, timeS) === "day" ? QUIET_MULT : RUSH_MULT);
};

/** a new group of people: where they stand and where they want to go */
export const newArrival = (level: Level, rnd: () => number, timeS = 0) => {
    const floors = level.floors;
    const flow = flowAt(level, timeS);
    const lobbyUp = flow === "evening" ? 0.7 : flow === "morning" ? 0.03 : level.lobbyUp;
    const lobbyDown = flow === "morning" ? 0.7 : flow === "evening" ? 0.05 : level.lobbyDown;
    let from = randomInt(rnd, 0, floors - 1);
    let to = randomInt(rnd, 0, floors - 1);
    const r = rnd();
    if (r < lobbyUp) {
        from = 0;
    } else if (r < lobbyUp + lobbyDown) {
        to = 0;
    }
    if (to === from) {
        to = (from + randomInt(rnd, 1, floors - 1)) % floors;
    }
    return { from, to, count: rnd() < 0.6 ? 1 : randomInt(rnd, 2, 3) };
};
