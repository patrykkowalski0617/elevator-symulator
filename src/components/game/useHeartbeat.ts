import React, { MutableRefObject, useEffect, useRef } from "react";
import { GameApiContext } from "../../context";
import { FACE_HINTS } from "../../game/faces";
import {
    GameState,
    DIFFICULTIES,
    applyEvent,
    checkEnd,
    hourAt,
    isNight,
    netPerSecond,
    priceOf,
    rushAt,
    UPGRADES
} from "../../game/game";
import { RUN_S, eraIndexAt, latecomerChance, levelAt, planTick } from "../../game/director";
import { Progress, saveProgress } from "../../game/storage";
import { RunPlan, isUnlocked } from "../../game/runplan";
import { PaceState, newPace, noted, paceLoad } from "../../game/pacing";
import { CuriosityState, canApplyCuriosity, isSky, newCuriosities, planCuriosity } from "../../game/curiosities";
import { launchSurprise } from "./surprises";
import { AutoMemory, runAutomatics, runBreakdown, runEvent, spawnTourGroup } from "../../game/runevents";
import { rec, sample } from "../../game/telemetry";
import { moodOf } from "../../simulation/engine";
import { FACES } from "../stickman/StickMan";
import { carLimit, starText, TICK_MS } from "./shared";

const SPECIAL_TOAST: { [k: string]: string } = {
    wheelchair: "A wheelchair user is waiting. No stairs for them, so be quick!",
    stroller: "A parent with a pram: it takes two places.",
    cart: "A courier with a trolley takes three places!"
};

export interface RunRef {
    plan: RunPlan;
    eventIdx: number; // the planned events that have been handed out
    mem: AutoMemory; // what the automatic helpers remember
    lastT: number; // the time of the previous beat (for the new shelves of the shop)
    quietUntil?: number; // no little surprises until then: the player is deciding what to buy
    done: boolean; // the thirty minutes are behind us (the game goes on)
    pace?: PaceState; // what the pacer has handed out (pacing.ts)
    cur?: CuriosityState; // the little surprises (curiosities.ts)
}

type Api = React.ContextType<typeof GameApiContext>;

export interface HeartbeatRefs {
    game: MutableRefObject<GameState>;
    progress: MutableRefObject<Progress>;
    couldBuy: MutableRefObject<boolean>;
    prevPhase: MutableRefObject<string[]>;
    lastAlarmAt: MutableRefObject<number>;
    wasAlarm: MutableRefObject<boolean>;
    era: MutableRefObject<number>;
    run: MutableRefObject<RunRef>;
}

export interface HeartbeatDeps {
    active: boolean; // the game is being played (not paused, not in a menu)
    api: Api;
    spawnPassengers: (p: { floorNumber: number; destination: number; howMany: number }) => void;
    refs: HeartbeatRefs;
    setNumberOfFloors: (n: number) => void;
    toast: (text: string, tone: string) => void;
    markSeen: (id: string) => void;
    onPick: (offer: string[]) => void; // a new floor: the player chooses one of three perks
    finish: () => void;
    redraw: () => void;
}

/** one beat of the game: events of the building are scored, the day brings what the director planned, the end is checked */
const beat = (d: HeartbeatDeps) => {
    const { api, spawnPassengers, setNumberOfFloors, toast, markSeen, onPick, finish, redraw } = d;
    const { game, progress, couldBuy, prevPhase, lastAlarmAt, wasAlarm, era: eraRef, run } = d.refs;
    const g = game.current;
    const sim = api.getSim();
    const t = sim.time / 1000;
    const lv = levelAt(t);
    if (eraIndexAt(t) !== eraRef.current) {
        eraRef.current = eraIndexAt(t);
        setNumberOfFloors(lv.floors);
        toast(`The building grows: now ${lv.floors} floors, and more people live here.`, "surge");
        rec("era", [eraRef.current, lv.floors]);
        markSeen("growth");
        if (eraRef.current >= 1 && run.current.plan.picks[eraRef.current - 1]) {
            markSeen("picks");
            onPick(run.current.plan.picks[eraRef.current - 1]);
        }
    }

    // the first things a player meets: the guests, the day, the three things he can do with his hands, and everything the shop shows
    ["guest", "flow", "priority", "cheer", "lift"].forEach(markSeen);
    UPGRADES.forEach(up => {
        if (isUnlocked(run.current.plan, up.id, t)) {
            markSeen(up.id);
        }
    });

    api.drainEvents().forEach(e => {
        rec("ev", e.kind === "delivered" ? ["d", e.id, Math.round(e.waitedMs), Math.round(e.rideMs), e.vip ? 1 : 0] : e.kind === "gaveup" ? ["g", e.id, e.vip ? 1 : 0, e.angry ? 1 : 0, e.floors] : ["c", e.id]);
        if (e.kind === "gaveup" || e.kind === "complaint") {
            markSeen(e.kind);
        }
        const fb = applyEvent(g, e);
        if (fb) {
            toast(fb.text, fb.tone);
        }
        if (e.kind === "gaveup" && e.hop) {
            toast("Somebody jumped over the stair railing instead of waiting!", "surge");
            markSeen("railing");
        }
    });

    // tell the player when something becomes affordable
    const fresh = UPGRADES.filter(up => run.current.plan.unlock[up.id] > run.current.lastT && isUnlocked(run.current.plan, up.id, t));
    run.current.lastT = t;
    if (fresh.length) {
        run.current.quietUntil = t + 15;
        toast(`New in the shop: ${fresh.map(u => u.name).join(", ")}`, "surge");
    }
    const canBuy = UPGRADES.filter(up => {
        if (!isUnlocked(run.current.plan, up.id, t)) {
            return false;
        }
        const price = priceOf(g, up, sim.cars.length, carLimit());
        return price !== null && g.coins >= price;
    }).length;
    if (canBuy > 0 && !couldBuy.current) {
        run.current.quietUntil = t + 15;
        toast("You can afford an upgrade! Open the Shop.", "surge");
    }
    couldBuy.current = canBuy > 0;

    // new faces in the collection
    sim.passengers.forEach(p => {
        const m = moodOf(sim, p);
        if (FACE_HINTS[m] && !progress.current.faces[m]) {
            progress.current.faces[m] = true;
            // a collection only: no coins, so that the first run and the twentieth are the same game
            saveProgress(progress.current);
            toast(`New face: ${FACES[m] || ""} ${FACE_HINTS[m].name}`, "face");
        }
    });

    // what the day brings in this tick (the same plan the bots follow)
    const plan = planTick(
        {
            t,
            tickMs: TICK_MS,
            crowd: DIFFICULTIES[g.diff].crowd,
            broken: sim.cars.some(c => c.oos),
            alarmActive: sim.alarmMs > 0,
            lastAlarmAt: lastAlarmAt.current,
            maintenance: g.bought.maintenance || 0,
            plan: run.current.plan,
            eventIdx: run.current.eventIdx,
            pace: run.current.pace || (run.current.pace = newPace())
        },
        Math.random
    );
    // the little surprises: a bird, the phone, the jumper; mostly in the first minutes
    const pace = run.current.pace || (run.current.pace = newPace());
    const cur = run.current.cur || (run.current.cur = newCuriosities());
    const seenBefore = (id: string) => !!(progress.current.seen || {})["cur:" + id];
    const curId = t < (run.current.quietUntil || 0) ? null : planCuriosity(cur, t, isNight(hourAt(t)), Math.random, paceLoad(pace, t), id => canApplyCuriosity(sim, id), seenBefore);
    if (curId) {
        launchSurprise(sim, curId, Math.random);
        markSeen(isSky(curId) ? "ambient" : curId);
        markSeen("curiosities");
        markSeen("cur:" + curId); // the catalog of surprises: what the player has seen may come back later in the run
        noted(pace, "curiosity", t);
    }
    if (plan.arrival) {
        const a = plan.arrival;
        rec("arr", [a.from, a.to, a.count]);
        spawnPassengers({ floorNumber: a.from, destination: a.to, howMany: a.count });
    }
    if (plan.vip && api.spawnVip(plan.vip.from, plan.vip.to)) {
        rec("vip", [plan.vip.from, plan.vip.to]);
        markSeen("vip");
        toast("A VIP has arrived! Look for the crown.", "vip");
    }

    // things we have seen with our own eyes
    if (sim.cars.some(c => c.buzz > 0)) {
        markSeen("overload");
    }
    if (sim.passengers.some(p => p.kind === "tech")) {
        markSeen("tech");
    }
    if (sim.passengers.some(p => p.kind === "stroller" && p.pushyMs > 0)) {
        markSeen("stroller");
    }

    // running costs: rent from the tenants, electricity for the cars
    g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length) * TICK_MS) / 1000);

    // latecomers are staged: whenever a car opens, somebody may sprint
    // up to it (only polite riders hold the door for them)
    sim.cars.forEach((c, i) => {
        const was = prevPhase.current[i];
        prevPhase.current[i] = c.phase;
        if (c.phase === "open" && was !== "open" && Math.random() < latecomerChance(t)) {
            if (api.spawnLate()) {
                rec("late");
                markSeen("late");
            }
        }
    });

    // the people who need more than a quick ride
    if (plan.special && api.spawnSpecial(plan.special)) {
        rec("sp", plan.special);
        markSeen(plan.special);
        toast(SPECIAL_TOAST[plan.special], "surge");
    }
    if (plan.guest === "elder" && api.spawnSpecial("elder")) {
        rec("sp", "elder");
        markSeen("elder");
        toast("An elderly guest: slow on the doorstep, but very patient.", "surge");
    } else if (plan.guest === "tour" && spawnTourGroup(sim, Math.random)) {
        rec("sp", "tour");
        markSeen("tour");
        toast("A tour group of four: they all go the same way.", "surge");
    }
    if (plan.event) {
        run.current.eventIdx++;
        const res = runEvent(sim, plan.event, Math.random);
        rec("event", plan.event);
        if (res) {
            markSeen(plan.event);
            toast(res.text, res.tone);
        }
    }
    if (plan.kid && api.spawnSpecial("kid")) {
        rec("sp", "kid");
        markSeen("kid");
    }
    // a car goes for maintenance, a fire alarm: no warning
    if (plan.breakdown) {
        const n = runBreakdown(sim, plan.double);
        rec("break", n);
        if (n > 0) {
            markSeen("breakdown");
        }
        if (n > 1) {
            markSeen("double");
            toast("Two cars are down at once! Call the engineers.", "bad");
        }
    }
    if (plan.alarm) {
        api.alarm();
        rec("alarm");
        lastAlarmAt.current = t;
        markSeen("alarm");
        toast("🔥 Fire alarm! The cars go down, everybody out!", "bad");
    }
    // the helpers you have bought
    runAutomatics(sim, g.bought, TICK_MS, run.current.mem);
    if (sim.powerMs > 0 && sim.passengers.some(p => p.state === "riding")) {
        markSeen("power");
    }
    if (wasAlarm.current && sim.alarmMs <= 0) {
        g.coins += 20;
        toast("All clear. Well handled: +20 coins", "good");
    }
    wasAlarm.current = sim.alarmMs > 0;

    // the clock on the wall; the rush hours are written into the catalog
    const hour = hourAt(t);
    sim.clockH = hour;
    if (rushAt(hour)) {
        markSeen("flow");
    }

    sample(sim, g);
    checkEnd(g);
    if (g.status === "playing" && t >= RUN_S && !run.current.done) {
        // everything planned has been reached: three stars for a happy house and a complete shop.
        // The game is never stopped: the tower goes on until the guests are fed up.
        run.current.done = true;
        const shopDone = UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);
        g.stars = 1 + (g.satisfaction >= 50 ? 1 : 0) + (shopDone ? 1 : 0);
        const p = progress.current;
        p.stars.long = Math.max(p.stars.long || 0, g.stars);
        p.best.long = Math.max(p.best.long || 0, g.score);
        saveProgress(p);
        rec("milestone", [g.stars, Math.round(g.score)]);
        toast(
            shopDone
                ? `🏆 You have reached all the upgrades! ${starText(g.stars)} The game goes on.`
                : `🏆 The tower is complete! ${starText(g.stars)} There is still more to buy. The game goes on.`,
            "good"
        );
    }
    if (g.status !== "playing") {
        finish();
    }
    redraw();
};

/** runs `beat` every tick while the game is on; the beat always sees the latest props */
export const useHeartbeat = (deps: HeartbeatDeps) => {
    const latest = useRef(deps);
    latest.current = deps;
    useEffect(() => {
        if (!deps.active) {
            return;
        }
        const id = window.setInterval(() => beat(latest.current), TICK_MS);
        return () => window.clearInterval(id);
    }, [deps.active]);
};
