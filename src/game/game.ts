import { SimEvent, Perks, HOLD_MS, HOLD_COOLDOWN_MS, PRIORITY_CD_MS } from "../simulation/engine";
import { Level } from "./levels";
import { modsOf } from "./runplan";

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
    picks: string[]; // the perks chosen at the new floors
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
    picks: [],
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
    const mods = modsOf(g.picks || []);
    const loss = d.loss * mods.loss;
    const pay = d.coins * mods.pay * (g.levelId === "endless" ? ENDLESS_PAY : 1);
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
                g.satisfaction = clamp(g.satisfaction - 4 * loss);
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
        g.satisfaction = clamp(g.satisfaction - 7 * loss);
        g.score = Math.max(0, g.score - 15);
        return { text: "A guest on wheels waited far too long. A complaint!", tone: "bad" };
    }
    g.gaveUp++;
    // walking one or two floors is no disaster; a long climb is
    const far = e.floors <= 1 ? 0.4 : e.floors === 2 ? 0.6 : e.floors <= 4 ? 0.85 : 1;
    g.satisfaction = clamp(g.satisfaction - (e.angry ? 9 : 6) * loss * far);
    g.score = Math.max(0, g.score - 20);
    if (e.vip) {
        g.vipLost++;
        g.satisfaction = clamp(g.satisfaction - 8 * loss);
        return { text: "A VIP took the stairs! The boss is not happy.", tone: "bad" };
    }
    return {
        text: e.angry
            ? "Somebody stormed off to the stairs!"
            : "Somebody gave up and took the stairs.",
        tone: "bad"
    };
};

/** the game is lost when the guests are fed up (the day itself is won in Game.tsx, at its end) */
export const checkEnd = (g: GameState) => {
    if (g.status !== "playing") {
        return;
    }
    if (g.satisfaction <= 0) {
        g.status = "lost";
        g.why = "The guests are fed up. Your tower is empty!";
    }
};

// ---- the shop ----------------------------------------------------------

export interface Upgrade {
    id: string;
    name: string;
    levels: string[]; // what each level adds: the shop shows only the next one
    prices: number[]; // price of each level
}

/** the text of the shop: what the next level brings (a finished item shows what its last level did) */
export const nextText = (up: Upgrade, have: number): string => up.levels[Math.min(have, up.levels.length - 1)];

export const UPGRADES: Upgrade[] = [
    { id: "car", name: "Extra car", levels: ["Another lift joins the building. Every car costs 4 coins a minute in electricity.","Another lift joins the building. Every car costs 4 coins a minute in electricity.","Another lift joins the building. Every car costs 4 coins a minute in electricity."], prices: [110, 200, 320] },
    { id: "doors", name: "Faster door operators", levels: ["Doors and boarding get 20% faster.","Doors and boarding get 20% faster.","Doors and boarding get 20% faster."], prices: [60, 100, 150] },
    { id: "coffee", name: "Lobby seating & coffee", levels: ["A comfy lobby with seating and a coffee corner: people losing patience grab a coffee and calm down, and everybody waits 15% longer.","Coffee corners on more floors, and everybody waits another 15% longer.","Coffee corners on even more floors, and everybody waits another 15% longer."], prices: [50, 90, 150] },
    { id: "music", name: "Elevator music", levels: ["Missed cars and teasing bother people 25% less.","Missed cars and teasing bother people 25% less."], prices: [30, 55] },
    { id: "sensor", name: "Polite riders", levels: ["Riders hold the door for people who are still walking up to the car."], prices: [55] },
    { id: "maintenance", name: "Maintenance contract", levels: ["The engineer is on site: he arrives in 4 seconds instead of 14, and breakdowns come less often.","The engineer repairs faster (6 seconds instead of 10), and breakdowns come even less often."], prices: [70, 120] },
    { id: "parking", name: "Group control", levels: ["Idle cars wait spread over the building, the first one in the lobby."], prices: [80] },
    { id: "vipkey", name: "VIP service key", levels: ["A car with a VIP inside runs non-stop, and waiting VIPs are served first."], prices: [90] },
    { id: "express", name: "Express car", levels: ["The last car skips floors: it stops only in the lobby and on the floors you pick (the upper half to begin with). Needs 2+ cars.","The express car drives 50% faster."], prices: [120, 160] },
    { id: "express2", name: "Second express car", levels: ["Another car skips floors, with stops of its own (the lower half to begin with). Needs the express car at level 2 and 3+ cars.","The second express car drives 50% faster."], prices: [170, 240] },
    { id: "service", name: "Service lift", levels: ["One car becomes the service lift (yellow band): wheelchairs, prams and trolleys ride only in it, so the other cars are never blocked by them. It carries ordinary guests too. Needs 3+ cars."], prices: [130] },
    { id: "indicator", name: "Hall indicators", levels: ["Arrows over the doors: people wait calmer once a car is on its way.","Floor numbers over the doors: where the car is now.","Arrival times over the doors: how long until the car comes."], prices: [40, 80, 140] },
    { id: "speed", name: "High-speed drives", levels: ["Every car drives and brakes a quarter faster.","Every car drives and brakes a quarter faster.","Every car drives and brakes a quarter faster.","Every car drives and brakes a quarter faster."], prices: [150, 260, 420, 650] },
    { id: "engineer", name: "Engineer on duty", levels: ["A broken car calls its engineer by itself, the moment it has delivered its riders."], prices: [90] },
    { id: "dispatcher", name: "Dispatcher", levels: ["Sends a car by itself to a floor where somebody is about to give up, whenever your own skill is ready."], prices: [140] },
    { id: "concierge", name: "Concierge", levels: ["A concierge in a suit picks the floor where the most guests need a kind word, walks the stairs there, cheers up two of them and goes on to the next floor.","He walks almost twice as fast and cheers up four guests at every stop."], prices: [110, 190] }
];

export const perksFor = (bought: GameState["bought"], picks: string[] = []): Perks => {
    const n = (id: string) => bought[id] || 0;
    const m = modsOf(picks);
    return {
        boardScale: Math.pow(0.8, n("doors")) * m.boardScale,
        patience: Math.pow(1.15, n("coffee")) * m.patience,
        calm: Math.pow(0.75, n("music")) * m.calm,
        holdMs: HOLD_MS * m.hold,
        holdCooldownMs: HOLD_COOLDOWN_MS,
        prioCdMs: PRIORITY_CD_MS * m.prioCd,
        sensor: n("sensor") > 0,
        indicator: n("indicator"),
        coffee: n("coffee"),
        parking: n("parking") > 0,
        vipKey: n("vipkey") > 0,
        maintenance: n("maintenance"),
        express: n("express"),
        express2: n("express2"),
        service: n("service"),
        speed: n("speed")
    };
};

// ---- running costs -----------------------------------------------------

/**
 * coins per second: rent from happy tenants minus the electricity of the cars.
 * Safeguard: the electricity never takes more than 70% of the rent, so the balance can never sink for good: with unhappy tenants
 * the income is small, but it is never negative, and a player with many cars and low satisfaction is not stuck at zero.
 */
export const RENT_PER_S = 0.3;
export const ELECTRICITY_PER_CAR_S = 0.07;
export const ELECTRICITY_SHARE_MAX = 0.7;
export const netPerSecond = (g: GameState, cars: number): number => {
    const rent = RENT_PER_S * (g.satisfaction / 100);
    return rent - Math.min(ELECTRICITY_PER_CAR_S * cars, ELECTRICITY_SHARE_MAX * rent);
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
    if (up.id === "express" && carsNow < 2) {
        return null;
    }
    if (up.id === "service" && carsNow < 3) {
        return null;
    }
    if (up.id === "express2" && (carsNow < 3 || (g.bought.express || 0) < 2)) {
        return null;
    }
    return up.prices[have];
};

// ---- arrivals ----------------------------------------------------------

const randomInt = (rnd: () => number, min: number, max: number) =>
    Math.floor(rnd() * (max - min + 1)) + min;

// ---- the day ------------------------------------------------------------
// A residential building that lives through a whole day in four minutes, again
// and again (the clock starts at 5:00). People leave for work between 6 and 9 and come home between 15 and 18.
export const DAY_START_H = 4;
export const ENDLESS_S_PER_H = 10;
export const MORNING_RUSH: [number, number] = [6, 9];
export const EVENING_RUSH: [number, number] = [15, 18];
/** the hour of the day (0..24) this many seconds into the game */
export const hourAt = (timeS: number): number => (DAY_START_H + 1 + timeS / ENDLESS_S_PER_H) % 24;

export const rushAt = (hour: number): "morning" | "evening" | null =>
    hour >= MORNING_RUSH[0] && hour < MORNING_RUSH[1]
        ? "morning"
        : hour >= EVENING_RUSH[0] && hour < EVENING_RUSH[1]
        ? "evening"
        : null;

/** the dead of the night: from 1:00 to 5:00 hardly anybody uses the lift */
export const isNight = (hour: number): boolean => hour >= 1 && hour < 5;

/** morning: everybody leaves for work, evening: everybody comes home */
export const flowAt = (timeS: number): "morning" | "day" | "evening" => rushAt(hourAt(timeS)) || "day";

/** a new group of people: where they stand and where they want to go */
export const newArrival = (level: Level, rnd: () => number, timeS = 0) => {
    const floors = level.floors;
    const flow = flowAt(timeS);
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
