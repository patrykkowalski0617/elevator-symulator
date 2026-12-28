import {
    createSim, step, spawn, spawnLatecomer, spawnSpecial, startAlarm, poke, patienceLeft,
    resize, moodOf, prioritize, isDown, callEngineer, expressCarId, expressDemand, expressStops, toggleExpressStop, restorePower, Sim
} from "../simulation/engine";
import { LEVELS } from "./levels";
import { newGame, applyEvent, perksFor, priceOf, scaledPrice, UPGRADES, hourAt, isNight, netPerSecond, DIFFICULTIES, Difficulty, GameState } from "./game";
import { isHushed, isDark, ENDLESS_S_PER_H, DAY_START_H, HUSH_FROM_H } from "./clock";

/** the number of the night a moment belongs to (a hush lasts over midnight: both halves are one night) */
const nightOf = (timeS: number): number => Math.floor((DAY_START_H + 1 + timeS / ENDLESS_S_PER_H + (24 - HUSH_FROM_H)) / 24);
import { buildingThroughput, refThroughput } from "./throughput";
import { WEEK_DAYS, dayIndexAt, dayStars, nightAt } from "./week";
import { newOverrun, stepOverrun } from "./overrun";
import { ERA_S, ERAS, RUN_S, eraIndexAt, growthAt, levelAt, latecomerChance, senseAt, SCRUTINY_S, planTick, deferGrowth, resetGrowth, nearGrowth } from "./director";
import { makeRunPlan, isUnlocked, isOpen } from "./runplan";
import { AttentionEvent, AttentionSummary, loadAt, makeNovelty, summarize } from "./attention";
import { runEvent, runBreakdown, runAutomatics, newAutoMemory, spawnTourGroup } from "./runevents";
import { seeded, Profile } from "./study";
import { POWER_ON_MS } from "./sound";
import { newPace, noted, paceLoad } from "./pacing";
import { SURPRISE_GAP, CAT_EPISODES, catPlayed, curiosityTune, isScene, newCuriosities } from "./curiosities";
import { Place, ShowMemory, keepRoomFree, launchHeadless, runShows } from "./showrunner";
import { ShowTally, bump, followTalks, newTally, tallyPossible } from "./showtally";
import { newSceneRoom } from "./sceneroom";
import { callCleaner, takeCleaner } from "./cleaner";

/** the bot resets the breaker this long after a power cut (a human's reaction, with the scroll down to the ground floor) */
export const POWER_REACT_MS = 6000;
/** the power comes back this long after a power cut: the bot's reaction, then the whole sound of the power coming back (the fuse box plays it
 * first and the power is on at its end, FuseBox.tsx) */
export const POWER_BACK_MS = POWER_REACT_MS + POWER_ON_MS;

// The one long game, played by a bot (see DESIGN_LONG_GAME.md and BALANCE_STUDY.md).

export interface LongResult {
    diff: string;
    profile: string;
    seed: number;
    status: string; // won (the whole run and the whole shop), lost, cap
    t: number;
    fullAt: number; // when the last thing of the shop was bought, -1 = never
    nightLeft: string[];
    econ: { bought: number[]; open: number[] }; // the coins spent in the shop every day, and the price of everything on the open shelves at the end of every day
    nights: number[]; // [nights of the run, nights the building was completely empty in]
    stars: number; // the stars of the week: the sum of the stars of the days closed by their night (week.ts)
    days: number[]; // the stars of every day closed by its night
    dayLost: number; // the day the run was lost on (-1: not lost)
    muRatio: number[]; // the throughput of the bot's building over the reference building (throughput.ts), at noon of every day
    scenes: number; // the scenes of the building that were drawn (curiosities of kind "scene")
    shows: ShowTally; // which surprise was possible, drawn and really seen (showtally.ts; node tools/shows.js)
    overrun: number; // 1 = the week ended with an overrun lobby
    minSat: number;
    shopPct: number;
    ops: number[]; // new things to decide per minute, for every era
    maxGap: number; // the longest stretch (s) without a new thing to do, after the first minute
    gapAt: number; // when that stretch began
    perEra: { sat: number; satMin: number; gaveUp: number; delivered: number; waitP50: number; waitP90: number; coins: number }[]; // what the era looked like: the bar, the losses, the waiting times, the coins at its end
    burst: { gaveUp10: number; drop20: number; before: number[] }; // the worst 10 s (people giving up), the worst fall of the bar in 20 s, and the bar over the last 40 s before the end
    zones: number[]; // % of the run with the bar green (>60), yellow (30-60) and red (<30)
    overload: number; // % of the time with more than three new things to decide within the last ten seconds
    flow: number; // % of the time with one to three new things to decide within the last ten seconds (busy, but manageable)
    picks: string[]; // the perks the bot took
    att: AttentionSummary; // the load on the attention of the player (see attention.ts)
    crowd: { mean: number[]; max: number[]; perFloor: number[]; stuck: number; byHour: number[] }; // people waiting in the lobbies: per era mean and peak, per floor mean, and % of the last era above 2 per floor
    trail: number[]; // satisfaction, those who gave up and deliveries at 2, 5 and 8 minutes
    helped: number; // what the automatic helpers did
    fun: { emptyPct: number; packedPct: number; swing: number; surprises: number; surGapMax: number; shopVisits: number; shopGapMax: number; firstShop: number; shopByEra: number[]; hiddenPct: number }; // the things the player meets: surprises, the longest quiet stretch, visits to the shop
    service: { vipOk: number; vipLost: number; complaints: number; downS: number; breakdowns: number }; // VIPs delivered and lost, complaints of people on wheels, seconds with a broken car, how many times a car broke
}

export const LONG_CAP_S = 2400;

/** the studies hang a watcher here (the faces of the people, tick by tick); the game itself never sets it */
export const studyHooks: { mood?: (id: number, mood: string, t: number) => void; curiosity?: (id: string, t: number, done: boolean) => void } = {};

export const playLong = (diff: Difficulty, profile: Profile, seed: number): LongResult => {
    const rnd = seeded(seed * 7919 + 4242);
    const first = levelAt(0);
    const sim: Sim = createSim(first.floors, 1);
    sim.patienceScale = LEVELS[LEVELS.length - 1].patienceScale * DIFFICULTIES[diff].patience;
    sim.collect = true;
    const g: GameState = newGame(LEVELS[LEVELS.length - 1], diff);
    let scrutinyUntil = 0;
    const plan0 = makeRunPlan(seed);
    const mem = newAutoMemory();
    let eventIdx = 0;
    let helped = 0;
    const trail: number[] = [];
    const eraStat = ERAS.map(() => ({ satSum: 0, satN: 0, satMin: 100, gaveUp: 0, waits: [] as number[], coins: 0 }));
    const eraNow = (x: number) => Math.min(ERAS.length - 1, Math.floor(x / ERA_S));
    const gaveAt: number[] = [];
    const satSec: number[] = [];
    const waitLog: { t: number; n: number; floors: number }[] = [];
    const forced = process.env.LONG_PICK;
    sim.perks = perksFor(g.bought, g.picks);
    const line = profile.order.slice();
    const TICK = 250;
    let spent = 0;
    let minSat = 100;
    let lastCheer = -9999;
    resetGrowth();
    let lastAlarm = -9999;
    let wasAlarm = false;
    let powerOutMs = 0; // how long the breaker has been out (the bot presses the fuse box after POWER_REACT_MS; the power is on at POWER_BACK_MS)
    let downSince = -1;
    let era = 0;
    let fullAt = -1;
    let stars = 0;
    const days: number[] = [];
    const muRatio: number[] = [];
    let dayLost = -1;
    let scenes = 0;
    let overrun = 0;
    const ov = newOverrun();
    const prev: string[] = [];
    const pace = newPace();
    const shows: ShowMemory = { cur: newCuriosities(), room: newSceneRoom(), workerUntil: 0, liftAt: -9999 };
    const tally = newTally();
    const ops: number[] = [];
    // every event of the run, with its weight for the attention of the player (attention.ts)
    const att: AttentionEvent[] = [];
    const loads: number[] = [];
    const loadsW: number[] = [];
    const loadsS: number[] = [];
    let aLo = 0;
    const unlockSeen = new Set<string>();
    const guestSeen = new Set<string>();
    const novelty = makeNovelty();
    const moodsSeen = new Set<string>();
    const ev = (kind: string, n = 1) => att.push({ t: sim.time / 1000, kind, n, k: novelty(kind, sim.time / 1000) });
    const lowSeen = new Set<number>();
    const crowded: boolean[] = [];
    let brokenSeen = false;
    let tokens = 3; // the actions a human can still do (the limit of actions a minute)
    const act = () => {
        if (!profile.apm) {
            return true;
        }
        if (tokens >= 1) {
            tokens--;
            return true;
        }
        return false;
    };
    const mismatch: boolean[] = [];
    let lastExpress = -99;
    let rushDone = "";
    let lo = 0; // the first of the recent new things to decide
    let affordable = false;
    let ticks = 0;
    let overTicks = 0;
    // DETECTABILITY: how much the invisible levers (the thermostat of the tension, the valve of the crowd, the kinder start) bend the game, a mean share by day
    const hid = { sum: 0, n: 0 };
    const nightsSeen = new Set<number>(); // the nights of the week and the ones the building was completely empty in
    const nightsEmpty = new Set<number>();
    const nightLeft: string[] = [];
    const econBought = [0, 0, 0, 0, 0, 0, 0];
    const econOpen = [0, 0, 0, 0, 0, 0, 0]; // who was still in the building at the end of a hush that was never empty (the diagnosis of the empty night)
    let hushWas = false;
    const funLog = { sur: [] as number[], shop: [] as number[] }; // seconds of the surprises, and of every purchase or pick of a perk
    const service = { vipOk: 0, vipLost: 0, complaints: 0, downS: 0, breakdowns: 0 };
    const wasDown = new Set<number>();
    const zoneTicks = [0, 0, 0];
    let flowTicks = 0;
    let status = "cap";
    const shopDone = () => UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);

    for (let ms = 0; ms < LONG_CAP_S * 1000; ms += TICK) {
        for (let k = 0; k < TICK; k += 50) {
            step(sim, 50);
        }
        const t = sim.time / 1000;
        const level = levelAt(t);
        if (profile.apm) {
            tokens = Math.min(3, tokens + (profile.apm * TICK) / 60000);
        }
        deferGrowth(t, sim.alarmMs > 0 || sim.regroupMs > 0 || sim.powerMs > 0 || sim.cars.some(c => c.oos) || sim.passengers.some(p => p.quarrelMs > 0 || p.jokeMs > 0), era);
        if (growthAt(t) !== era) {
            era = growthAt(t);
            resize(sim, level.floors, sim.cars.length);
            ev("growth");
            if (era >= 1) {
                // a pick of three at every new floor
                const offer = plan0.picks[era - 1];
                const take = forced && offer.includes(forced) ? forced : offer[Math.floor(rnd() * offer.length)];
                g.picks.push(take);
                sim.perks = perksFor(g.bought, g.picks);
                ops.push(t);
                ev("pick");
                funLog.shop.push(t);
            }
        }
        [120, 300, 480].forEach((at, i) => {
            if (t >= at && trail.length < (i + 1) * 3) {
                trail.push(Math.round(g.satisfaction), g.gaveUp, g.delivered);
            }
        });
        sim.clockH = hourAt(t);
        sim.log.splice(0).forEach(e => {
            applyEvent(g, e);
            if (e.kind === "delivered") {
                eraStat[eraNow(t)].waits.push(e.waitedMs / 1000);
            }
            if (e.kind === "gaveup") {
                eraStat[eraNow(t)].gaveUp++;
                gaveAt.push(t);
                service.vipLost += e.vip ? 1 : 0;
                ev(e.vip ? "vip_result" : "stairs");
            } else if (e.kind === "complaint") {
                service.complaints++;
                ev("complaint");
            } else if (e.kind === "delivered" && e.vip) {
                service.vipOk++;
                ev("vip_result");
            }
        });
        curiosityTune.gap = SURPRISE_GAP[diff] || SURPRISE_GAP.normal;
        g.sense = senseAt(t, scrutinyUntil);
        // the surprises and the scenes, by the very rules of the game (showrunner.ts)
        const show = {
            sim,
            mem: shows,
            t,
            tickMs: TICK,
            hour: hourAt(t),
            load: paceLoad(pace, t),
            sat: g.satisfaction,
            rnd,
            launch: (id: string, at?: Place) => launchHeadless(sim, id, callCleaner, at)
        };
        if (ms % 1000 === 0) {
            tallyPossible(tally, show);
        }
        const res = runShows(show);
        if (res.drawn) {
            bump(tally.drawn, res.drawn);
            if (isScene(res.drawn)) {
                scenes++;
            }
            if (studyHooks.curiosity) {
                studyHooks.curiosity(res.drawn, t, res.shown.length > 0);
            }
            ev("curiosity");
            funLog.sur.push(t);
            noted(pace, "curiosity", t);
        }
        res.shown.forEach(id => {
            bump(tally.shown, CAT_EPISODES.includes(id) ? "cat" : id);
            if (CAT_EPISODES.includes(id)) {
                catPlayed(id);
            }
            if (id === "inspector") {
                scrutinyUntil = t + SCRUTINY_S;
            }
        });
        if (res.gaveUp) {
            bump(tally.gaveUp, res.gaveUp);
        }
        takeCleaner(sim); // (the cleaner has arrived upstairs: in the game he starts to mop now)
        followTalks(tally, sim);
        const hushNow = isHushed(hourAt(t));
        if (t > 120 && hushWas && !hushNow && !nightsEmpty.has(nightOf(t - 1))) {
            nightLeft.push("alarm" + (sim.alarmMs > 0) + " oos" + sim.cars.some(c => c.oos) + " h" + hourAt(t).toFixed(1) + " " + sim.passengers.map(p => p.kind + ":" + p.state + (p.viaStairs ? ":stairs" : "") + ":" + p.from + ">" + p.to).join(","));
        }
        if (t > 120 && hushWas && !hushNow) {
            nightsSeen.add(nightOf(t - 1)); // a night counts when it is over (a game that ended in the middle of one does not)
        }
        hushWas = hushNow;
        if (t > 120 && isHushed(hourAt(t))) {
            const night = nightOf(t);
            if (sim.passengers.length === 0) {
                nightsEmpty.add(night);
            }
        }
        const plan = planTick(
            {
                t,
                tickMs: TICK,
                crowd: DIFFICULTIES[diff].crowd,
                sat: g.satisfaction,
                waiting: sim.passengers.filter(p => p.state === "waiting").length,
                people: sim.passengers.length,
                floorWaiting: sim.passengers.reduce((a: number[], p) => { if (p.state === "waiting") { a[p.from] = (a[p.from] || 0) + 1; } return a; }, []),
                mu: buildingThroughput(sim.cars.filter(c => !c.oos).length, sim.floors, sim.perks.speed || 0, sim.perks.boardScale, sim.perks.parking),
                broken: sim.cars.some(c => c.oos),
                alarmActive: sim.alarmMs > 0,
                lastAlarmAt: lastAlarm,
                maintenance: g.bought.maintenance || 0,
                plan: plan0,
                eventIdx,
                pace: process.env.LONG_NOPACE ? undefined : pace
            },
            rnd
        );
        if (plan.arrival && keepRoomFree(shows.room, sim, t, plan.arrival, rnd)) {
            spawn(sim, plan.arrival.from, plan.arrival.to, plan.arrival.count);
        }
        if (plan.vip) {
            spawn(sim, plan.vip.from, plan.vip.to, 1, true);
            ev("vip");
        }
        g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length, sim.floors) * TICK) / 1000);
        sim.cars.forEach((c, i) => {
            if (c.phase === "open" && prev[i] !== "open" && rnd() < latecomerChance(t)) {
                spawnLatecomer(sim, rnd);
            }
            prev[i] = c.phase;
        });
        if (plan.special) {
            spawnSpecial(sim, plan.special, rnd);
            ev(guestSeen.has(plan.special) ? "guest_special" : "guest_new");
            guestSeen.add(plan.special);
        }
        if (plan.kid) {
            spawnSpecial(sim, "kid", rnd);
            ev(guestSeen.has("kid") ? "kid" : "guest_new");
            guestSeen.add("kid");
        }
        if (plan.guest) {
            if (plan.guest === "elder") {
                spawnSpecial(sim, "elder", rnd);
            } else {
                spawnTourGroup(sim, rnd);
            }
            ev(guestSeen.has(plan.guest) ? "guest_special" : "guest_new");
            guestSeen.add(plan.guest);
        }
        if (plan.event) {
            eventIdx++;
            if (runEvent(sim, plan.event, rnd)) {
                ops.push(t);
                ev(plan.event);
            }
        }
        if (plan.breakdown) {
            const down = runBreakdown(sim);
            if (down > 0) {
                ev("breakdown");
            }
        }
        if (plan.alarm) {
            ev("alarm");
            startAlarm(sim);
            lastAlarm = t;
        }
        helped += runAutomatics(sim, g.bought, TICK, mem).length;
        if (wasAlarm && sim.alarmMs <= 0) {
            g.coins += 20;
            ev("allclear");
        }
        wasAlarm = sim.alarmMs > 0;
        // a power cut lasts until the player resets the breaker at the fuse box on the ground floor: the bot does it after a human's reaction and the scroll
        if (sim.powerHeld) {
            powerOutMs += TICK;
            if (powerOutMs >= POWER_BACK_MS) {
                restorePower(sim);
            }
        } else {
            powerOutMs = 0;
        }

        // the player
        if (profile.buy) {
            while (line.length) {
                // what is not on the shelf yet, or cannot be bought yet (it needs something else), is skipped for now
                let at = -1;
                let price: number | null = null;
                for (let i = 0; i < line.length; i++) {
                    const u = UPGRADES.find(x => x.id === line[i])!;
                    if (!isOpen(plan0, u, g.bought[u.id] || 0, t)) {
                        continue;
                    }
                    const p = priceOf(g, u, sim.cars.length, 6, sim.floors);
                    if (p === null) {
                        if ((g.bought[u.id] || 0) >= u.prices.length || (u.id === "car" && sim.cars.length >= 6)) {
                            line.splice(i, 1);
                            i--;
                        }
                        continue;
                    }
                    at = i;
                    price = p;
                    break;
                }
                if (at < 0 || price === null) {
                    break;
                }
                const up = UPGRADES.find(u => u.id === line[at])!;
                if (g.coins >= price && act()) {
                    g.coins -= price;
                    spent += price;
                    econBought[Math.min(WEEK_DAYS - 1, dayIndexAt(t))] += price;
                    g.bought[up.id] = (g.bought[up.id] || 0) + 1;
                    ev("purchase");
                    funLog.shop.push(t);
                    sim.perks = perksFor(g.bought, g.picks);
                    if (up.id === "car") {
                        resize(sim, level.floors, sim.cars.length + 1);
                    }
                    line.splice(at, 1);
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
                if (ms - downSince >= profile.engineerMs && act()) {
                    callEngineer(sim, down.id);
                    downSince = -1;
                }
            } else {
                downSince = -1;
            }
        }
        if (profile.cheer && ms - lastCheer > 1200) {
            const p = sim.passengers
                .filter(q => q.state === "waiting" && q.arriveMs <= 0 && patienceLeft(q, sim) < (profile.cheerBelow || 0.3) && q.cheers < 2)
                .sort((a, b) => patienceLeft(a, sim) - patienceLeft(b, sim))[0];
            if (p && act()) {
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
        waitLog.push({ t: sim.time / 1000, n: count.reduce((a, b) => a + b, 0), floors: level.floors });
        if (profile.send && !sim.priority && sim.priorityCd <= 0 && sim.alarmMs <= 0) {
            const worst = count.reduce((b, n, f) => (n > count[b] ? f : b), 0);
            if (count[worst] >= 4 && act()) {
                prioritize(sim, worst);
            }
        }
        // before the rush hours a car is already where the crowd will be
        if (profile.rushSend && !sim.priority && sim.priorityCd <= 0 && sim.alarmMs <= 0) {
            const day = Math.floor(t / 240);
            if (sim.clockH >= 14.6 && sim.clockH < 15 && rushDone !== day + "e" && act()) {
                rushDone = day + "e";
                prioritize(sim, 0);
            } else if (sim.clockH >= 5.6 && sim.clockH < 6 && rushDone !== day + "m" && act()) {
                rushDone = day + "m";
                prioritize(sim, level.floors - 1);
            }
        }
        // the stops of the express car follow the demand
        if (profile.expressManage && expressCarId(sim) >= 0 && t - lastExpress > 12) {
            lastExpress = t;
            [1, 2].forEach(line => {
                if (expressCarId(sim, line) < 0) {
                    return;
                }
                const demand = expressDemand(sim, line);
                let flips = 0;
                for (let f = 1; f < level.floors && flips < 3; f++) {
                    const stops = expressStops(sim, f, line);
                    if ((!stops && demand[f] >= 3) || (stops && demand[f] === 0)) {
                        if (act()) {
                            toggleExpressStop(sim, f, line);
                            flips++;
                        }
                    }
                }
            });
        }

        // the attention probe: new things to decide
        [1, 2].forEach(line => {
            if (expressCarId(sim, line) >= 0) {
                const dem = expressDemand(sim, line);
                for (let f = 1; f < level.floors; f++) {
                    const bad = (!expressStops(sim, f, line) && dem[f] >= 3) || (expressStops(sim, f, line) && dem[f] === 0);
                    if (bad && !mismatch[line * 100 + f]) {
                        ops.push(t);
                        ev("express_stops");
                    }
                    mismatch[line * 100 + f] = bad;
                }
            }
        });
        UPGRADES.forEach(u => {
            if (!unlockSeen.has(u.id) && plan0.unlock[u.id] > 0 && isUnlocked(plan0, u.id, t)) {
                unlockSeen.add(u.id);
                ev("unlock");
            }
        });
        const cheapest = UPGRADES.filter(u => isUnlocked(plan0, u.id, t)).map(u => priceOf(g, u, sim.cars.length, 6, sim.floors)).filter(p => p !== null).sort((a, b) => (a as number) - (b as number))[0];
        const canBuy = cheapest !== undefined && g.coins >= (cheapest as number);
        if (canBuy && !affordable) {
            ops.push(t);
            ev("afford");
        }
        affordable = canBuy;
        sim.passengers.forEach(p => {
            const m = moodOf(sim, p);
            if (studyHooks.mood) {
                studyHooks.mood(p.id, m, t);
            }
            if (!moodsSeen.has(m)) {
                moodsSeen.add(m);
                if (moodsSeen.size > 3) {
                    ev("new_face");
                }
            }
            if (p.state === "waiting" && p.arriveMs <= 0 && p.cheers < 2 && patienceLeft(p, sim) < 0.3) {
                if (!lowSeen.has(p.id) && (!g.bought.concierge || p.id % 2 === 0)) {
                    lowSeen.add(p.id);
                    ops.push(t);
                    ev("giveup_near");
                }
            }
        });
        sim.cars.forEach(c => {
            if (isDown(sim, c)) {
                service.downS += TICK / 1000;
                if (!wasDown.has(c.id)) {
                    wasDown.add(c.id);
                    service.breakdowns++;
                }
            } else {
                wasDown.delete(c.id);
            }
        });
        const broken = !g.bought.engineer && sim.cars.some(c => isDown(sim, c) && !c.called);
        if (broken) {
            if (!brokenSeen) {
                ops.push(t);
            }
        }
        brokenSeen = broken;
        count.forEach((n, f) => {
            if (n >= 4) {
                if (!crowded[f]) {
                    ops.push(t);
                    ev("crowd");
                }
            }
            crowded[f] = n >= 4;
        });
        ticks++;
        while (aLo < att.length && att[aLo].t < t - 40) {
            aLo++;
        }
        loads.push(loadAt(att, aLo, t));
        loadsW.push(loadAt(att, aLo, t, "world"));
        loadsS.push(loadAt(att, aLo, t, "survival"));
        while (lo < ops.length && ops[lo] < t - 10) {
            lo++;
        }
        const recent = ops.length - lo; // new things to decide within the last ten seconds
        if (recent > 3) {
            overTicks++;
        } else if (recent >= 1) {
            flowTicks++;
        }
        minSat = Math.min(minSat, g.satisfaction);
        if (satSec.length < Math.floor(t)) {
            satSec.push(g.satisfaction);
        }
        {
            const es = eraStat[eraNow(t)];
            es.satSum += g.satisfaction;
            es.satN++;
            es.satMin = Math.min(es.satMin, g.satisfaction);
            es.coins = g.coins;
            econOpen[Math.min(WEEK_DAYS - 1, dayIndexAt(t))] = UPGRADES.reduce((a, u) => (isOpen(plan0, u, g.bought[u.id] || 0, t) ? a + u.prices.slice(g.bought[u.id] || 0).reduce((x, y) => x + scaledPrice(y, sim.floors), 0) : a), 0);
        }
        zoneTicks[g.satisfaction > 60 ? 0 : g.satisfaction > 30 ? 1 : 2]++;

        if (fullAt < 0 && profile.buy && shopDone()) {
            fullAt = t;
        }
        if (g.satisfaction <= 0) {
            status = "lost";
            dayLost = dayIndexAt(t);
            break;
        }
        if (stepOverrun(ov, sim, t, diff).lost >= 0) {
            status = "lost";
            dayLost = dayIndexAt(t);
            overrun = 1;
            break;
        }
        // the night closes the day (week.ts): its stars; Sunday night wins the week
        const dNow = dayIndexAt(t);
        if (days.length === dNow && t >= nightAt(dNow)) {
            restorePower(sim); // (as in the game: the night closing resets the breaker, a new day never starts in the dark)
            days.push(dayStars(g.satisfaction));
            stars = days.reduce((a, b) => a + b, 0);
        }
        if (muRatio.length === dNow && hourAt(t) >= 12 && hourAt(t) < 13) {
            const own = buildingThroughput(sim.cars.length, sim.floors, sim.perks.speed || 0, sim.perks.boardScale, sim.perks.parking);
            muRatio.push(Math.round((100 * own) / refThroughput(dNow, sim.floors)) / 100);
        }
        if (t >= RUN_S || days.length >= WEEK_DAYS) {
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
    const eraOf = (x: number) => Math.min(ERAS.length - 1, Math.floor(x / ERA_S));
    const mean = ERAS.map(() => 0);
    const max = ERAS.map(() => 0);
    const pf = ERAS.map(() => 0);
    const cnt = ERAS.map(() => 0);
    waitLog.forEach(w => {
        const e = eraOf(w.t);
        mean[e] += w.n;
        pf[e] += w.n / w.floors;
        max[e] = Math.max(max[e], w.n);
        cnt[e]++;
    });
    const lastE = eraOf(end);
    const inLast = waitLog.filter(w => eraOf(w.t) === lastE);
    const hb = new Array(24).fill(0);
    const hn = new Array(24).fill(0);
    waitLog.filter(w => w.t >= 2 * ERA_S).forEach(w => {
        const h = Math.floor(hourAt(w.t)) % 24;
        hb[h] += w.n / w.floors;
        hn[h]++;
    });
    const crowd = {
        byHour: hb.map((v, h) => (hn[h] ? Math.round((100 * v) / hn[h]) / 100 : 0)),
        mean: mean.map((m, i) => (cnt[i] ? Math.round((10 * m) / cnt[i]) / 10 : 0)),
        max,
        perFloor: pf.map((m, i) => (cnt[i] ? Math.round((100 * m) / cnt[i]) / 100 : 0)),
        stuck: Math.round((100 * inLast.filter(w => w.n / w.floors > 2).length) / Math.max(1, inLast.length))
    };
    return {
        diff,
        profile: profile.name,
        seed,
        status,
        t: Math.round(end),
        fullAt: Math.round(fullAt),
        stars,
        days,
        dayLost,
        muRatio,
        scenes,
        shows: tally,
        nights: [nightsSeen.size, nightsEmpty.size],
        nightLeft,
        econ: { bought: econBought, open: econOpen },
        overrun,
        minSat: Math.round(minSat),
        shopPct: Math.round((100 * spent) / UPGRADES.reduce((n, u) => n + u.prices.reduce((x, y) => x + y, 0), 0)),
        ops: perEra,
        maxGap: Math.round(maxGap),
        gapAt: Math.round(gapAt),
        perEra: eraStat.map(es => {
            const w = es.waits.slice().sort((a, b) => a - b);
            const q = (p: number) => (w.length ? Math.round(w[Math.min(w.length - 1, Math.floor(p * w.length))]) : 0);
            return { sat: es.satN ? Math.round(es.satSum / es.satN) : 0, satMin: Math.round(es.satMin), gaveUp: es.gaveUp, delivered: w.length, waitP50: q(0.5), waitP90: q(0.9), coins: Math.round(es.coins) };
        }),
        burst: (() => {
            let g10 = 0;
            for (let i = 0, j = 0; i < gaveAt.length; i++) {
                while (gaveAt[i] - gaveAt[j] > 10) {
                    j++;
                }
                g10 = Math.max(g10, i - j + 1);
            }
            let drop = 0;
            for (let i = 20; i < satSec.length; i++) {
                drop = Math.max(drop, satSec[i - 20] - satSec[i]);
            }
            return { gaveUp10: g10, drop20: Math.round(drop), before: satSec.slice(-40).filter((_, i) => i % 5 === 0).map(Math.round) };
        })(),
        zones: zoneTicks.map(n => Math.round((100 * n) / Math.max(1, ticks))),
        overload: Math.round((100 * overTicks) / Math.max(1, ticks)),
        flow: Math.round((100 * flowTicks) / Math.max(1, ticks)),
        picks: g.picks,
        att: summarize(loads, TICK / 1000, ERA_S, ERAS.length, loadsW, loadsS),
        crowd,
        service: { ...service, downS: Math.round(service.downS) },
        fun: (() => {
            // what the player meets: surprises per minute, the longest stretch without one, and the visits to the shop (a purchase or a perk)
            const gaps = (xs: number[]) => xs.reduce((m, x, i) => Math.max(m, x - (i ? xs[i - 1] : 0)), 0);
            const sur = funLog.sur.filter(x => x < RUN_S);
            const shop = funLog.shop.filter(x => x < RUN_S);
            // how the crowd breathes (by day only: the night is empty by design): the share of the time the lobbies are nearly empty or packed, and how much they swing
            const day = waitLog.filter(w => w.t < RUN_S && w.t > 120 && !isNight(hourAt(w.t))).map(w => w.n / w.floors);
            const mean = day.reduce((a, b) => a + b, 0) / Math.max(1, day.length);
            const sd = Math.sqrt(day.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, day.length));
            const emptyPct = Math.round((100 * day.filter(x => x < 0.6).length) / Math.max(1, day.length));
            const packedPct = Math.round((100 * day.filter(x => x > 3).length) / Math.max(1, day.length));
            return { hiddenPct: Math.round((100 * hid.sum) / Math.max(1, hid.n)), emptyPct, packedPct, swing: Math.round((100 * sd) / Math.max(0.1, mean)), surprises: sur.length, surGapMax: Math.round(gaps(sur)), shopVisits: shop.length, shopGapMax: Math.round(gaps(shop.concat([RUN_S]))), firstShop: shop.length ? Math.round(shop[0]) : -1, shopByEra: ERAS.map((_, i) => shop.filter(x => x >= i * ERA_S && x < (i + 1) * ERA_S).length) };
        })(),
        trail,
        helped
    };
};
