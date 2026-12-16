import {
    createSim, step, spawn, spawnLatecomer, spawnSpecial, breakDown, startAlarm, poke, patienceLeft,
    resize, prioritize, isDown, callEngineer, Sim, Kind
} from "../simulation/engine";
import { OLD_LEVELS as LEVELS } from "./fixtures";
import {
    newGame, applyEvent, checkEnd, newArrival, perksFor, priceOf, UPGRADES, crowdAt, hourAt,
    netPerSecond, DIFFICULTIES, Difficulty, GameState
} from "./game";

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

const REST = ["car", "doors", "coffee", "music", "sensor", "maintenance", "parking", "vipkey", "indicator", "speed", "express"];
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
    // a human: the mixed style, but with only so many actions a minute and a slower hand
    { name: "human", buy: true, order: full(MIXED), cheer: true, engineerMs: 6000, send: true, apm: 10 }
];

export interface Result {
    level: string;
    diff: string;
    profile: string;
    seed: number;
    status: string; // won, lost, shop (the whole shop bought), cap (time ran out)
    t: number;
    sat: number;
    minSat: number;
    delivered: number;
    goal: number;
    stars: number;
    spent: number;
    shopPct: number;
    fullAt: number;
    gaveUp: number;
    // attention: how often the player has something to decide (see DESIGN_LONG_GAME.md)
    opsEarly: number; // per minute, first two minutes
    opsMid: number; // per minute, minutes two to five
    opsLate: number; // per minute, after minute five
    maxGap: number; // the longest stretch (s) without a new thing to do, after the first minute
    overload: number; // % of the time with more than three open things to do at once
}

const SHOP_TOTAL = UPGRADES.reduce((n, u) => n + u.prices.reduce((a, b) => a + b, 0), 0);
export const CAP_S = 1500;

export const play = (levelIndex: number, diff: Difficulty, profile: Profile, seed: number, maxT = 0): Result => {
    const level = LEVELS[levelIndex];
    const rnd = seeded(seed * 7919 + levelIndex * 131 + 17);
    const sim: Sim = createSim(level.floors, level.cars);
    sim.patienceScale = level.patienceScale * DIFFICULTIES[diff].patience;
    sim.collect = true;
    const g: GameState = newGame(level, diff);
    sim.perks = perksFor(g.bought);
    const queue = profile.order.slice();
    const TICK = 250;
    let spent = 0;
    let minSat = 100;
    let lastCheer = -9999;
    let alarmDone = false;
    let lastAlarm = -9999;
    let wasAlarm = false;
    let downSince = -1;
    const prev: string[] = [];
    const limit = (maxT || level.durationS || CAP_S) * 1000;
    // attention probe: the moments when something new to decide appears
    const ops: number[] = [];
    const lowSeen = new Set<number>();
    const crowded: boolean[] = [];
    let affordableSince = -1;
    let brokenSeen = false;
    let openTicks = 0;
    let overTicks = 0;
    let fullAt = -1;
    let status = "";
    const shopDone = () => UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);

    for (let ms = 0; ms < limit && g.status === "playing"; ms += TICK) {
        for (let k = 0; k < TICK; k += 50) {
            step(sim, 50);
        }
        const t = sim.time / 1000;
        sim.clockH = hourAt(level, t);
        sim.log.splice(0).forEach(e => applyEvent(g, e));
        const perTick = ((crowdAt(level, t) * DIFFICULTIES[diff].crowd) / 60000) * TICK;
        if (t < 0.6 || rnd() < perTick) {
            const a = newArrival(level, rnd, t);
            spawn(sim, a.from, a.to, a.count);
        }
        if (level.vipEveryS && t > 12 && rnd() < TICK / (level.vipEveryS * 1000)) {
            const a = newArrival(level, rnd);
            spawn(sim, a.from, a.to, 1, true);
        }
        g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length) * TICK) / 1000);
        sim.cars.forEach((c, i) => {
            if (c.phase === "open" && prev[i] !== "open" && t > 6 && rnd() < 0.28) {
                spawnLatecomer(sim, rnd);
            }
            prev[i] = c.phase;
        });
        if (levelIndex >= 1 && rnd() < TICK / 38000) {
            const kinds: Kind[] = levelIndex >= 2 ? ["wheelchair", "stroller", "cart"] : ["wheelchair", "stroller"];
            spawnSpecial(sim, kinds[Math.floor(rnd() * kinds.length)], rnd);
        }
        if (levelIndex >= 2 && rnd() < TICK / 70000) {
            spawnSpecial(sim, "kid", rnd);
        }
        if (levelIndex >= 2 && !sim.cars.some(c => c.oos) && rnd() < TICK / (75000 * (1 + 0.5 * (g.bought.maintenance || 0)))) {
            breakDown(sim);
        }
        if (levelIndex >= 4 && !alarmDone && sim.alarmMs <= 0 && t > 60 && t - lastAlarm > 240 && rnd() < TICK / 220000) {
            startAlarm(sim);
            lastAlarm = t;
            alarmDone = level.durationS > 0;
        }
        if (wasAlarm && sim.alarmMs <= 0) {
            g.coins += 20;
        }
        wasAlarm = sim.alarmMs > 0;

        // the player
        if (profile.buy) {
            while (queue.length) {
                const up = UPGRADES.find(u => u.id === queue[0])!;
                const price = priceOf(g, up, sim.cars.length, 6);
                if (price === null) {
                    queue.shift();
                    continue;
                }
                if (g.coins >= price) {
                    g.coins -= price;
                    spent += price;
                    g.bought[up.id] = (g.bought[up.id] || 0) + 1;
                    sim.perks = perksFor(g.bought);
                    if (up.id === "car") {
                        resize(sim, level.floors, sim.cars.length + 1);
                    }
                    queue.shift();
                    continue;
                }
                break;
            }
        }
        if (profile.engineerMs !== null) {
            const down = sim.cars.find(c => isDown(sim, c) && !c.called);
            if (down) {
                if (downSince < 0) {
                    downSince = ms;
                }
                if (ms - downSince >= profile.engineerMs) {
                    callEngineer(sim, down.id);
                    downSince = -1;
                }
            } else {
                downSince = -1;
            }
        }
        if (profile.cheer && ms - lastCheer > 1200) {
            const p = sim.passengers
                .filter(q => q.state === "waiting" && q.arriveMs <= 0 && patienceLeft(q, sim) < 0.3 && q.cheers < 2)
                .sort((a, b) => patienceLeft(a, sim) - patienceLeft(b, sim))[0];
            if (p) {
                poke(sim, p.id, "click");
                lastCheer = ms;
            }
        }
        if (profile.send && !sim.priority && sim.priorityCd <= 0 && sim.alarmMs <= 0) {
            const count: number[] = new Array(level.floors).fill(0);
            sim.passengers.forEach(p => {
                if (p.state === "waiting" && p.arriveMs <= 0) {
                    count[p.from]++;
                }
            });
            const worst = count.reduce((b, n, f) => (n > count[b] ? f : b), 0);
            if (count[worst] >= 4) {
                prioritize(sim, worst);
            }
        }
        // the things to decide, counted when they appear
        const cheapest = UPGRADES.map(u => priceOf(g, u, sim.cars.length, 6)).filter(p => p !== null).sort((a, b) => (a as number) - (b as number))[0];
        const canBuy = cheapest !== undefined && g.coins >= (cheapest as number);
        if (canBuy && affordableSince < 0) {
            ops.push(t);
        }
        affordableSince = canBuy ? t : -1;
        let open = canBuy ? 1 : 0;
        sim.passengers.forEach(p => {
            if (p.state === "waiting" && p.arriveMs <= 0 && p.cheers < 2 && patienceLeft(p, sim) < 0.3) {
                open++;
                if (!lowSeen.has(p.id)) {
                    lowSeen.add(p.id);
                    ops.push(t);
                }
            }
        });
        const broken = sim.cars.some(c => isDown(sim, c) && !c.called);
        if (broken) {
            open++;
            if (!brokenSeen) {
                ops.push(t);
            }
        }
        brokenSeen = broken;
        const cnt: number[] = new Array(level.floors).fill(0);
        sim.passengers.forEach(p => {
            if (p.state === "waiting" && p.arriveMs <= 0) {
                cnt[p.from]++;
            }
        });
        cnt.forEach((n, f) => {
            if (n >= 4) {
                open++;
                if (!crowded[f]) {
                    ops.push(t);
                }
            }
            crowded[f] = n >= 4;
        });
        openTicks++;
        if (open > 3) {
            overTicks++;
        }
        minSat = Math.min(minSat, g.satisfaction);
        checkEnd(g, level, t);
        // the game does not stop when the shop is empty: only note when it happened
        if (!level.durationS && fullAt < 0 && profile.buy && shopDone()) {
            fullAt = t;
        }
    }
    if (!status) {
        status = g.status === "playing" ? "cap" : g.status;
    }
    // the endless tower counts as won when the whole shop was bought before the end
    if (!level.durationS && fullAt >= 0) {
        status = "shop";
    }
    const inRange = (a: number, b: number) => ops.filter(x => x >= a && x < b).length / Math.max(1 / 60, (Math.min(b, sim.time / 1000) - a) / 60);
    let maxGap = 0;
    let last = 60;
    ops.filter(x => x >= 60).forEach(x => {
        maxGap = Math.max(maxGap, x - last);
        last = x;
    });
    maxGap = Math.max(maxGap, sim.time / 1000 - last);
    return {
        level: level.id,
        diff,
        profile: profile.name,
        seed,
        status,
        t: Math.round(sim.time / 1000),
        sat: Math.round(g.satisfaction),
        minSat: Math.round(minSat),
        delivered: g.delivered,
        goal: level.goal,
        stars: g.stars,
        spent,
        shopPct: Math.round((100 * spent) / SHOP_TOTAL),
        fullAt: Math.round(fullAt),
        gaveUp: g.gaveUp,
        opsEarly: Math.round(inRange(0, 120) * 10) / 10,
        opsMid: Math.round(inRange(120, 300) * 10) / 10,
        opsLate: Math.round(inRange(300, 1e9) * 10) / 10,
        maxGap: Math.round(maxGap),
        overload: Math.round((100 * overTicks) / Math.max(1, openTicks))
    };
};
