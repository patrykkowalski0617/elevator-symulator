import {
    createSim, step, spawn, spawnLatecomer, spawnSpecial, breakDown, startAlarm, poke, patienceLeft,
    resize, prioritize, isDown, callEngineer, Sim, Kind
} from "../simulation/engine";
import { LEVELS } from "./levels";
import { newGame, applyEvent, newArrival, perksFor, priceOf, UPGRADES, hourAt, netPerSecond, DIFFICULTIES, Difficulty, GameState } from "./game";
import { ERA_S, ERAS, OPENING_S, RUN_S, eraAt, eraIndexAt, levelAt, crowdLong } from "./director";
import { seeded, Profile } from "./study";

// The one long game, played by a bot (see DESIGN_LONG_GAME.md and BALANCE_STUDY.md).

export interface LongResult {
    diff: string;
    profile: string;
    seed: number;
    status: string; // won (the whole run and the whole shop), lost, cap
    t: number;
    fullAt: number; // when the last thing of the shop was bought, -1 = never
    minSat: number;
    shopPct: number;
    ops: number[]; // new things to decide per minute, for every era
    maxGap: number; // the longest stretch (s) without a new thing to do, after the first minute
    gapAt: number; // when that stretch began
    overload: number; // % of the time with more than three open things at once
    flow: number; // % of the time with satisfaction between 40 and 85
}

export const LONG_CAP_S = 2400;

export const playLong = (diff: Difficulty, profile: Profile, seed: number): LongResult => {
    const rnd = seeded(seed * 7919 + 4242);
    const first = levelAt(0);
    const sim: Sim = createSim(first.floors, 1);
    sim.patienceScale = LEVELS[LEVELS.length - 1].patienceScale * DIFFICULTIES[diff].patience;
    sim.collect = true;
    const g: GameState = newGame(LEVELS[LEVELS.length - 1], diff);
    sim.perks = perksFor(g.bought);
    const queue = profile.order.slice();
    const TICK = 250;
    let spent = 0;
    let minSat = 100;
    let lastCheer = -9999;
    let lastAlarm = -9999;
    let wasAlarm = false;
    let downSince = -1;
    let era = 0;
    let fullAt = -1;
    const prev: string[] = [];
    const ops: number[] = [];
    const lowSeen = new Set<number>();
    const crowded: boolean[] = [];
    let brokenSeen = false;
    let affordable = false;
    let ticks = 0;
    let overTicks = 0;
    let flowTicks = 0;
    let status = "cap";
    const shopDone = () => UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);

    for (let ms = 0; ms < LONG_CAP_S * 1000; ms += TICK) {
        for (let k = 0; k < TICK; k += 50) {
            step(sim, 50);
        }
        const t = sim.time / 1000;
        const level = levelAt(t);
        const e = eraAt(t);
        if (eraIndexAt(t) !== era) {
            era = eraIndexAt(t);
            resize(sim, level.floors, sim.cars.length);
        }
        sim.clockH = hourAt(level, t);
        sim.log.splice(0).forEach(ev => applyEvent(g, ev));
        const perTick = ((crowdLong(t) * DIFFICULTIES[diff].crowd) / 60000) * TICK;
        if (t < 0.6 || rnd() < perTick) {
            const a = newArrival(level, rnd, t);
            spawn(sim, a.from, a.to, a.count);
        }
        const calm = t < OPENING_S;
        if (!calm && e.vip && rnd() < TICK / (e.vip * 1000)) {
            const a = newArrival(level, rnd);
            spawn(sim, a.from, a.to, 1, true);
        }
        g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length) * TICK) / 1000);
        sim.cars.forEach((c, i) => {
            if (!calm && c.phase === "open" && prev[i] !== "open" && rnd() < 0.28) {
                spawnLatecomer(sim, rnd);
            }
            prev[i] = c.phase;
        });
        if (!calm && rnd() < TICK / 38000) {
            const kinds: Kind[] = e.specials;
            spawnSpecial(sim, kinds[Math.floor(rnd() * kinds.length)], rnd);
        }
        if (!calm && e.kids && rnd() < TICK / 70000) {
            spawnSpecial(sim, "kid", rnd);
        }
        if (!calm && e.breakdowns && !sim.cars.some(c => c.oos) && rnd() < TICK / (75000 * (1 + 0.5 * (g.bought.maintenance || 0)))) {
            breakDown(sim);
        }
        if (e.alarms && sim.alarmMs <= 0 && t - lastAlarm > 240 && rnd() < TICK / 220000) {
            startAlarm(sim);
            lastAlarm = t;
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
        const count: number[] = new Array(level.floors).fill(0);
        sim.passengers.forEach(p => {
            if (p.state === "waiting" && p.arriveMs <= 0) {
                count[p.from]++;
            }
        });
        if (profile.send && !sim.priority && sim.priorityCd <= 0 && sim.alarmMs <= 0) {
            const worst = count.reduce((b, n, f) => (n > count[b] ? f : b), 0);
            if (count[worst] >= 4) {
                prioritize(sim, worst);
            }
        }

        // the attention probe: new things to decide
        const cheapest = UPGRADES.map(u => priceOf(g, u, sim.cars.length, 6)).filter(p => p !== null).sort((a, b) => (a as number) - (b as number))[0];
        const canBuy = cheapest !== undefined && g.coins >= (cheapest as number);
        if (canBuy && !affordable) {
            ops.push(t);
        }
        affordable = canBuy;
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
        count.forEach((n, f) => {
            if (n >= 4) {
                open++;
                if (!crowded[f]) {
                    ops.push(t);
                }
            }
            crowded[f] = n >= 4;
        });
        ticks++;
        if (open > 3) {
            overTicks++;
        }
        if (g.satisfaction >= 40 && g.satisfaction <= 85) {
            flowTicks++;
        }
        minSat = Math.min(minSat, g.satisfaction);

        if (fullAt < 0 && profile.buy && shopDone()) {
            fullAt = t;
        }
        if (g.satisfaction <= 0) {
            status = "lost";
            break;
        }
        if (t >= RUN_S && fullAt >= 0) {
            status = "won";
            break;
        }
    }
    const end = sim.time / 1000;
    const perEra = ERAS.map((_, i) => {
        const a = i * ERA_S;
        const b = Math.min(end, a + ERA_S);
        return b <= a ? 0 : Math.round((10 * ops.filter(x => x >= a && x < b).length) / ((b - a) / 60)) / 10;
    });
    let maxGap = 0;
    let gapAt = 0;
    let last = 60;
    ops.filter(x => x >= 60).forEach(x => {
        if (x - last > maxGap) {
            maxGap = x - last;
            gapAt = last;
        }
        last = x;
    });
    if (end - last > maxGap) {
        maxGap = end - last;
        gapAt = last;
    }
    return {
        diff,
        profile: profile.name,
        seed,
        status,
        t: Math.round(end),
        fullAt: Math.round(fullAt),
        minSat: Math.round(minSat),
        shopPct: Math.round((100 * spent) / UPGRADES.reduce((n, u) => n + u.prices.reduce((x, y) => x + y, 0), 0)),
        ops: perEra,
        maxGap: Math.round(maxGap),
        gapAt: Math.round(gapAt),
        overload: Math.round((100 * overTicks) / Math.max(1, ticks)),
        flow: Math.round((100 * flowTicks) / Math.max(1, ticks))
    };
};
