import { SimEvent, Perks, HOLD_MS, HOLD_COOLDOWN_MS, PRIORITY_CD_MS } from "../simulation/engine";
import { ENDLESS_S_PER_H as CLOCK_S_PER_H } from "./clock";
import { Level } from "./levels";
import { modsOf } from "./runplan";
import { flowAt, hourAt as clockHourAt, isLateNight } from "./clock";
import { t, tn } from "../i18n";

export type Difficulty = "easy" | "normal" | "hard";

export const DIFFICULTIES: {
    [d in Difficulty]: {
        name: string;
        blurb: string;
        crowd: number; // more or fewer people
        patience: number; // how long they wait
        loss: number; // how much a fed-up guest hurts satisfaction
        warmth?: number; // how much a good delivery warms the tenants (1 when missing): the bar of satisfaction is the main lever of the difficulty
        coins: number; // what a delivery pays
    };
} = {
    easy: { name: "Easy", blurb: "For explorers. Few guests, hard to lose. Sit back, spot the funny scenes and fill your catalog.", crowd: 0.75, patience: 1.25, loss: 0.75, coins: 1.25 },
    normal: { name: "Normal", blurb: "The real thing! Rush hours, breakdowns and a tower that keeps growing. You can lose, but you can always play the day again.", crowd: 1, patience: 1, loss: 1, coins: 1 },
    hard: { name: "Hard", blurb: "For elevator heroes. Almost twice the crowd of Easy, and shorter tempers. Do not blink!", crowd: 1.3, patience: 0.8, loss: 1.3, coins: 0.85 }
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
    gaveTimes?: number[]; // when the latest ones gave up (ms of the run): a crowd giving up at once is forgiven a little
    vipDelivered: number;
    vipLost: number;
    waitTotalMs: number;
    bought: { [upgradeId: string]: number };
    picks: string[]; // the perks chosen at the new floors
    stars: number; // the stars of the week so far: the sum of the stars of the days (week.ts)
    days?: number[]; // the stars of every day closed by its night (0 = Monday)
    sense?: { loss: number; warmth: number }; // the sensitivity of the bar right now (director.ts senseAt): the game quietly bends it to the circumstances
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

/**
 * How fast the bar of satisfaction recovers: a good delivery warms the tenants by this much of what it used to (the harm of a
 * failure is never scaled). A bar that recovers too fast sits at the top for the whole run and there is no drama.
 */
export const satTune = { gain: 1, burst: 0.3, dim: 1 }; // tuned with the bots (BALANCE_STUDY.md): the bar must be able to fall, and a wave of give-ups must not end the game in one blow
/** a good delivery warms a content tenant less than a cross one (satisfaction near the top is hard to raise): the bar settles where the gains and the losses meet */
const warm = (x: number, sat: number, warmth = 1): number => (x > 0 ? x * satTune.gain * warmth * (1 - (satTune.dim * sat) / 100) : x);

export const applyEvent = (g: GameState, e: SimEvent): Feedback | null => {
    if (g.status !== "playing") {
        return null;
    }
    const d = DIFFICULTIES[g.diff || "normal"];
    const mods = modsOf(g.picks || []);
    const loss = d.loss * mods.loss * (g.sense ? g.sense.loss : 1);
    const warmth = (d.warmth === undefined ? 1 : d.warmth) * (g.sense ? g.sense.warmth : 1);
    const pay = d.coins * mods.pay * (g.levelId === "endless" ? ENDLESS_PAY : 1);
    if (e.kind === "delivered") {
        const waited = e.waitedMs / 1000;
        g.delivered++;
        g.waitTotalMs += e.waitedMs;
        g.satisfaction = clamp(g.satisfaction + warm(waited < 15 ? 2.5 : waited < 35 ? 1.5 : waited < 60 ? 0.5 : -0.5, g.satisfaction, warmth));
        g.coins += Math.round((4 + (waited < 20 ? 3 : 0)) * pay);
        g.score += 10 + Math.max(0, 40 - Math.round(waited));
        if (e.vip) {
            g.vipDelivered++;
            // a VIP counts the whole trip: waiting plus riding
            const total = (e.waitedMs + e.rideMs) / 1000;
            if (total > 75) {
                g.satisfaction = clamp(g.satisfaction - 4 * loss);
                return { text: "The VIP arrived far too late. The owner noticed.", tone: "bad" };
            }
            const quick = total < 40;
            g.satisfaction = clamp(g.satisfaction + warm(quick ? 4 : 1, g.satisfaction, warmth));
            const prize = Math.round((quick ? 25 : 10) * pay);
            g.coins += prize;
            g.score += quick ? 150 : 60;
            return {
                text: quick
                    ? tn(prize, "VIP delivered in style! +{0} coin", "VIP delivered in style! +{0} coins", prize)
                    : tn(prize, "VIP delivered. Late, but fine. +{0} coin", "VIP delivered. Late, but fine. +{0} coins", prize),
                tone: "vip"
            };
        }
        return null;
    }
    if (e.kind === "callout") {
        // the engineer who just comes charges once for the visit
        const fee = Math.min(CALLOUT_FEE, Math.floor(g.coins));
        g.coins -= fee;
        return { text: tn(fee, "The engineer's visit: {0} coin. A maintenance contract covers it.", "The engineer's visit: {0} coins. A maintenance contract covers it.", fee), tone: "bad" };
    }
    if (e.kind === "complaint") {
        // somebody who cannot take the stairs has waited far too long
        g.satisfaction = clamp(g.satisfaction - 7 * loss);
        g.score = Math.max(0, g.score - 15);
        return { text: "Somebody on wheels waited far too long. A complaint!", tone: "bad" };
    }
    if (e.stunt) {
        // the jumper of a little surprise did it for fun: no harm done, nothing lost
        return null;
    }
    g.gaveUp++;
    // walking one or two floors is no disaster; a long climb is
    const far = e.floors <= 1 ? 0.4 : e.floors === 2 ? 0.6 : e.floors <= 4 ? 0.85 : 1;
    g.satisfaction = clamp(g.satisfaction - (e.angry ? 9 : 6) * loss * far);
    g.score = Math.max(0, g.score - 20);
    if (e.vip) {
        g.vipLost++;
        g.satisfaction = clamp(g.satisfaction - 8 * loss);
        return { text: "A VIP took the stairs! The owner is not happy.", tone: "bad" };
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
        g.why = "The tenants have had enough. They are moving out, all of them.";
    }
};

// ---- the shop ----------------------------------------------------------

export interface Upgrade {
    id: string;
    name: string;
    levels: string[]; // what each level adds: the shop shows only the next one
    prices: number[]; // price of each level
    /** a running cost: what the level costs EVERY minute from the day it is bought (it replaces the fee of the level before) */
    fee?: number[];
    /** a person on the payroll (salary) or a service you pay for (subscription) */
    feeKind?: "salary" | "subscription";
}

/** what one visit of the engineer costs when there is no maintenance contract (paid once, per visit) */
export const CALLOUT_FEE = 10;

export const FEE_WORD = { salary: "Salary", subscription: "Subscription" };

/** a day of the clock on the wall (the game's own time: ten real seconds are an hour) lasts this many real minutes; money is told per day, never per real minute */
export const DAY_MIN = (CLOCK_S_PER_H * 24) / 60;
/** coins a day for a cost given per real minute (rounded: 4.2 a minute is 17 a day) */
export const perDay = (perMin: number): number => Math.round(perMin * DAY_MIN);

/** coins a minute that everything bought costs: the salaries of the people and the subscriptions of the services */
export const feeOf = (bought: { [id: string]: number }, floors: number = FEE_BASE_FLOORS): number =>
    feeScale(floors) *
    UPGRADES.reduce((sum, up) => {
        const have = Math.min(bought[up.id] || 0, up.fee ? up.fee.length : 0);
        return sum + (up.fee && have > 0 ? up.fee[have - 1] : 0);
    }, 0);

/** the taller the tower, the more the salaries and subscriptions cost (the user: "a bigger charge for the subscriptions on the higher levels"): +18% for every floor above five (the electricity of the cars too) */
export const FEE_BASE_FLOORS = 5;
export const FEE_PER_FLOOR = 0.18;
export const feeScale = (floors: number): number => 1 + FEE_PER_FLOOR * Math.max(0, floors - FEE_BASE_FLOORS);

/** the text of the shop: what the next level brings (a finished item shows what its last level did) */
export const nextText = (up: Upgrade, have: number): string => up.levels[Math.min(have, up.levels.length - 1)];

export const UPGRADES: Upgrade[] = [
    { id: "car", name: "Extra car", levels: ["One more elevator, a lot less waiting! Every car eats 17 coins of electricity a day.", "One more elevator, a lot less waiting! Every car eats 17 coins of electricity a day.", "One more elevator, a lot less waiting! Every car eats 17 coins of electricity a day."], prices: [110, 210, 360] },
    { id: "doors", name: "Faster door operators", levels: ["Hop in, hop out: people get in and out 20% faster.", "Hop in, hop out: people get in and out 20% faster.", "Hop in, hop out: people get in and out 20% faster."], prices: [60, 100, 150] },
    { id: "coffee", name: "Lobby seating & coffee", levels: ["A bench and a coffee machine in the lobby. Grumpy people have a coffee and calm down, and everybody waits 15% longer.", "Coffee on every third floor, and everybody waits another 15% longer.", "Coffee on every floor, and everybody waits another 15% longer."], prices: [50, 90, 150] },
    { id: "music", name: "Elevator music", levels: ["La la laaa: missed cars and teasing bother people 25% less.", "La la laaa: missed cars and teasing bother people 25% less."], prices: [30, 55] },
    { id: "sensor", name: "Polite riders", levels: ["Riders hold the door for whoever is still walking up to the car. How nice!"], prices: [55] },
    { id: "maintenance", name: "Maintenance contract", levels: ["The engineer moves in: he arrives in 4 seconds instead of 14, his visits are free (instead of 10 coins each), and cars break down less often.", "He repairs in 6 seconds instead of 10, and cars break down even less often."], prices: [70, 120], feeKind: "subscription", fee: [2, 3] },
    { id: "parking", name: "Group control", levels: ["Clever cars! With nothing to do, they park where they will be needed next: upstairs in the morning, in the lobby when people come home."], prices: [80] },
    { id: "vipkey", name: "VIP service key", levels: ["VIPs are picked up first, and a VIP riding alone goes non-stop. Fancy!"], prices: [90] },
    // one upgrade in four steps: the express car, faster, then a second express car (it needs a third car), faster too
    { id: "express", name: "Express car", levels: ["Your last car skips floors: it stops only in the lobby and on the floors you pick (the upper half to begin with). Needs 2+ cars (3+ with the service elevator).", "Whoosh! The express car goes 50% faster.", "A second express car with stops of its own (the lower half to begin with). Needs 3+ cars (4+ with the service elevator).", "Whoosh! The second express car goes 50% faster too."], prices: [120, 160, 190, 300] },
    { id: "service", name: "Service elevator", levels: ["One car gets a yellow band. Wheelchairs, strollers and sofas ride only in it, so they never fill up the others. It takes everybody else too. Needs 3+ cars (4+ with two express cars), and one ordinary car must stay."], prices: [130] },
    { id: "indicator", name: "Hall indicators", levels: ["Arrows over the doors: people wait more calmly when a car is on its way.", "Floor numbers over the doors: where is the car now?", "Arrival times over the doors: how many seconds to go?"], prices: [40, 80, 140] },
    { id: "speed", name: "High-speed drives", levels: ["Zoom! Every car speeds up and brakes a quarter faster.", "Zoom! Every car speeds up and brakes a quarter faster.", "Zoom! Every car speeds up and brakes a quarter faster.", "Zoom! Every car speeds up and brakes a quarter faster."], prices: [150, 260, 450, 750] },
    { id: "engineer", name: "Remote monitoring", levels: ["A broken car drops off its riders and calls the engineer by itself."], prices: [90], feeKind: "subscription", fee: [2] },
    { id: "dispatcher", name: "Dispatcher", levels: ["Sends a car by itself to somebody who is about to give up, whenever your Send a car is ready."], prices: [140], feeKind: "salary", fee: [3] },
    { id: "concierge", name: "Concierge", levels: ["A very polite man in a suit takes the stairs to whoever needs a kind word most (VIPs first) and cheers up two people at every stop.", "He walks almost twice as fast, cheers up four people at every stop and puts on an elegant hat."], prices: [110, 190], feeKind: "salary", fee: [2, 4] }
];

export const perksFor = (bought: GameState["bought"], picks: string[] = []): Perks => {
    const n = (id: string) => bought[id] || 0;
    const m = modsOf(picks);
    return {
        boardScale: Math.pow(0.8, n("doors")) * m.boardScale,
        patience: Math.pow(1.15, n("coffee")) * m.patience,
        calm: Math.pow(0.75, n("music")) * m.calm,
        holdMs: HOLD_MS,
        holdCooldownMs: HOLD_COOLDOWN_MS,
        prioCdMs: PRIORITY_CD_MS * m.prioCd,
        sensor: n("sensor") > 0,
        indicator: n("indicator"),
        coffee: n("coffee"),
        parking: n("parking") > 0,
        vipKey: n("vipkey") > 0,
        maintenance: n("maintenance"),
        // levels 1-2 are the first express car, levels 3-4 the second one
        express: Math.min(2, n("express")),
        express2: Math.max(0, n("express") - 2),
        service: n("service"),
        speed: n("speed")
    };
};

// ---- running costs -----------------------------------------------------

/**
 * coins per second: rent from happy tenants minus the electricity of the cars and the salaries and subscriptions of what was bought.
 * Safeguard: the electricity never takes more than 70% of the rent, so the balance can never sink for good: with unhappy tenants
 * the income is small, but it is never negative, and a player with many cars and low satisfaction is not stuck at zero.
 */
export const RENT_PER_S = 0.3;
export const ELECTRICITY_PER_CAR_S = 0.07;
export const ELECTRICITY_SHARE_MAX = 0.7;
export const netPerSecond = (g: GameState, cars: number, floors: number = FEE_BASE_FLOORS): number => {
    const rent = RENT_PER_S * (g.satisfaction / 100);
    // the electricity is capped (see above); the salaries and subscriptions are a choice of the player and are always paid in full:
    // the balance may go down (the coins stop at zero), and then he knows what he has signed up for
    return rent - Math.min(ELECTRICITY_PER_CAR_S * feeScale(floors) * cars, ELECTRICITY_SHARE_MAX * rent) - feeOf(g.bought, floors) / 60;
};

/**
 * The cars the next level of the express car or the service elevator needs. Every car with a job of its own (the first express car, the
 * second one, the service elevator) is taken out of the ordinary ones, and at least ONE ordinary car must be left: so the more of them you
 * have, the more cars the next one needs. (Two for the first express car, three for the second one and for the service elevator, one more for
 * every other job already done.)
 */
export const carsNeeded = (bought: { [id: string]: number }, id: string): number => {
    const ex = bought.express || 0;
    const service = (bought.service || 0) > 0 ? 1 : 0;
    // the express lines that stand now (level 3 of the express is the second one)
    const lines = ex >= 3 ? 2 : ex >= 1 ? 1 : 0;
    if (id === "express") {
        return (ex < 2 ? 1 : 2) + service + 1;
    }
    return Math.max(3, lines + 2);
};

/** price of the next level of an upgrade, or null when maxed out (or no room for another car) */
/**
 * THE PRICES GROW WITH THE TOWER. Everything costs more in a taller building (a longer shaft, more doors, more lobbies to fit out), as the income
 * grows with it (more tenants, more rides). The user: "a lot of money left and an empty shop in the later stages". The list price is for the tower
 * of the first stage (FEE_BASE_FLOORS floors); every floor more adds PRICE_PER_FLOOR of it. Rounded to 5 coins.
 */
export const PRICE_PER_FLOOR = 0.08;
export const priceScale = (floors: number): number => 1 + PRICE_PER_FLOOR * Math.max(0, floors - FEE_BASE_FLOORS);
export const scaledPrice = (list: number, floors: number): number => Math.round((list * priceScale(floors)) / 5) * 5;
export const priceOf = (
    g: GameState,
    up: Upgrade,
    carsNow: number,
    maxCars: number,
    floors: number = FEE_BASE_FLOORS
): number | null => {
    const have = g.bought[up.id] || 0;
    if (have >= up.prices.length) {
        return null;
    }
    if (up.id === "car" && carsNow >= maxCars) {
        return null;
    }
    if ((up.id === "express" || up.id === "service") && carsNow < carsNeeded(g.bought, up.id)) {
        return null;
    }
    return scaledPrice(up.prices[have], floors);
};

// ---- arrivals ----------------------------------------------------------

const randomInt = (rnd: () => number, min: number, max: number) =>
    Math.floor(rnd() * (max - min + 1)) + min;

// ---- the day: see clock.ts ---------------------------------------------
export { DAY_START_H, ENDLESS_S_PER_H, MORNING_RUSH, EVENING_RUSH, hourAt, rushAt, isNight, isDark, isHushed, isLateNight, flowAt } from "./clock";

// Most arrivals are one person; a rush hour raises how OFTEN somebody comes, not how many come at once (people who are a group by
// nature - a family, a tour, a party - are made elsewhere). The user: "in the rush hours a whole crowd drops in at once; too many".
export const SINGLE_SHARE = 0.85;
/** how much more often a person comes now that the groups are smaller (the mean group was 1.6, it is 1.15 now; singles are harder for the cars to serve than groups, so the rate was calibrated by the bots) */
export const ARRIVAL_RATE = 1.15;
/** a residential building: nearly every ride starts or ends in the lobby; this share is the visits between two upper floors (the user: it is odd when somebody rides from the 4th to the 3rd) */
export const INTERFLOOR_SHARE = 0.08;

/** a new group of people: where they stand and where they want to go */
export const newArrival = (level: Level, rnd: () => number, timeS = 0) => {
    const floors = level.floors;
    const flow = flowAt(timeS);
    // late at night most people come home (up from the lobby); a few still go out
    const late = isLateNight(clockHourAt(timeS));
    const lobbyUp = flow === "evening" ? 0.7 : flow === "morning" ? 0.03 : late ? 0.8 : level.lobbyUp;
    const lobbyDown = flow === "morning" ? 0.7 : flow === "evening" ? 0.05 : late ? 0.15 : level.lobbyDown;
    let from: number;
    let to: number;
    if (floors > 2 && rnd() < INTERFLOOR_SHARE) {
        // somebody visits a neighbour: the only kind of ride between two upper floors (a residential building)
        from = randomInt(rnd, 1, floors - 1);
        to = randomInt(rnd, 1, floors - 1);
        if (to === from) {
            to = from === floors - 1 ? 1 : from + 1;
        }
    } else if (rnd() < lobbyUp / Math.max(0.01, lobbyUp + lobbyDown)) {
        from = 0;
        to = randomInt(rnd, 1, floors - 1);
    } else {
        from = randomInt(rnd, 1, floors - 1);
        to = 0;
    }
    return { from, to, count: rnd() < SINGLE_SHARE ? 1 : 2 };
};
