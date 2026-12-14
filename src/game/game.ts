import { SimEvent, Perks, HOLD_MS, HOLD_COOLDOWN_MS } from "../simulation/engine";
import { Level } from "./levels";

export type Status = "playing" | "won" | "lost";

export interface GameState {
    levelId: string;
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

export const newGame = (level: Level): GameState => ({
    levelId: level.id,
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
export const applyEvent = (g: GameState, e: SimEvent): Feedback | null => {
    if (g.status !== "playing") {
        return null;
    }
    if (e.kind === "delivered") {
        const waited = e.waitedMs / 1000;
        g.delivered++;
        g.waitTotalMs += e.waitedMs;
        g.satisfaction = clamp(
            g.satisfaction +
                (waited < 15 ? 2.5 : waited < 35 ? 1.5 : waited < 60 ? 0.5 : -0.5)
        );
        g.coins += 4 + (waited < 20 ? 3 : 0);
        g.score += 10 + Math.max(0, 40 - Math.round(waited));
        if (e.vip) {
            g.vipDelivered++;
            const quick = waited < 30;
            g.satisfaction = clamp(g.satisfaction + 4);
            g.coins += quick ? 25 : 10;
            g.score += quick ? 150 : 60;
            return {
                text: quick
                    ? "VIP delivered in style! +25 coins"
                    : "VIP delivered. Late, but fine. +10 coins",
                tone: "vip"
            };
        }
        return null;
    }
    g.gaveUp++;
    g.satisfaction = clamp(g.satisfaction - (e.angry ? 9 : 6));
    g.score = Math.max(0, g.score - 20);
    if (e.vip) {
        g.vipLost++;
        g.satisfaction = clamp(g.satisfaction - 8);
        return { text: "A VIP took the stairs! The boss is not happy.", tone: "bad" };
    }
    return {
        text: e.angry
            ? "Somebody stormed off to the stairs!"
            : "Somebody gave up and took the stairs.",
        tone: "bad"
    };
};

export const starsOf = (g: GameState, level: Level): number => {
    if (g.delivered < level.goal) {
        return 0;
    }
    let s = 1;
    if (g.satisfaction >= 55) {
        s++;
    }
    if (g.satisfaction >= 75 && g.delivered >= Math.ceil(level.goal * 1.2)) {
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
            g.why = `Only ${g.delivered} of ${level.goal} people were delivered.`;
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
    { id: "car", name: "Extra car", desc: "Another lift joins the building.", prices: [70, 130, 200] },
    { id: "doors", name: "Wide doors", desc: "People get in and out faster.", prices: [40, 70, 100] },
    { id: "coffee", name: "Coffee machine", desc: "Everybody waits longer.", prices: [50, 80, 110] },
    { id: "music", name: "Calming music", desc: "Missed cars and teasing annoy people less.", prices: [45, 75] },
    { id: "holder", name: "Door holder", desc: "Your Hold doors lasts 2 s longer and recharges 2 s faster.", prices: [40, 70] }
];

export const perksFor = (bought: GameState["bought"]): Perks => {
    const n = (id: string) => bought[id] || 0;
    return {
        boardScale: Math.pow(0.8, n("doors")),
        patience: Math.pow(1.15, n("coffee")),
        calm: Math.pow(0.75, n("music")),
        holdMs: HOLD_MS + 2000 * n("holder"),
        holdCooldownMs: HOLD_COOLDOWN_MS - 2000 * n("holder")
    };
};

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
    return up.prices[have];
};

// ---- arrivals ----------------------------------------------------------

const randomInt = (rnd: () => number, min: number, max: number) =>
    Math.floor(rnd() * (max - min + 1)) + min;

/** groups per minute at this moment (rushes make it busier) */
export const crowdAt = (level: Level, timeS: number): number => {
    let rate = level.crowd + (level.rampPerMin || 0) * (timeS / 60);
    level.surges.forEach(s => {
        if (timeS >= s.atS && timeS < s.atS + s.lenS) {
            rate *= s.mult;
        }
    });
    return rate;
};

export const surgeAt = (level: Level, timeS: number) =>
    level.surges.find(s => timeS >= s.atS && timeS < s.atS + s.lenS) || null;

/** a new group of people: where they stand and where they want to go */
export const newArrival = (level: Level, rnd: () => number) => {
    const floors = level.floors;
    let from = randomInt(rnd, 0, floors - 1);
    let to = randomInt(rnd, 0, floors - 1);
    const r = rnd();
    if (r < level.lobbyUp) {
        from = 0;
    } else if (r < level.lobbyUp + level.lobbyDown) {
        to = 0;
    }
    if (to === from) {
        to = (from + randomInt(rnd, 1, floors - 1)) % floors;
    }
    return { from, to, count: rnd() < 0.6 ? 1 : randomInt(rnd, 2, 3) };
};
