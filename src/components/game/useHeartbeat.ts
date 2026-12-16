import React, { MutableRefObject, useEffect, useRef } from "react";
import { GameApiContext } from "../../context";
import { FACE_HINTS } from "../../game/faces";
import {
    GameState,
    DIFFICULTIES,
    applyEvent,
    checkEnd,
    hourAt,
    netPerSecond,
    priceOf,
    rushAt,
    UPGRADES
} from "../../game/game";
import { RUN_S, eraIndexAt, latecomerChance, levelAt, planTick } from "../../game/director";
import { Progress, saveProgress } from "../../game/storage";
import { rec, sample } from "../../game/telemetry";
import { moodOf } from "../../simulation/engine";
import { FACES } from "../stickman/StickMan";
import { carLimit, TICK_MS } from "./shared";

const SPECIAL_TOAST: { [k: string]: string } = {
    wheelchair: "A wheelchair user is waiting. No stairs for them, so be quick!",
    stroller: "A parent with a pram: it takes two places.",
    cart: "A courier with a trolley takes three places!"
};

type Api = React.ContextType<typeof GameApiContext>;

export interface HeartbeatRefs {
    game: MutableRefObject<GameState>;
    progress: MutableRefObject<Progress>;
    couldBuy: MutableRefObject<boolean>;
    prevPhase: MutableRefObject<string[]>;
    lastAlarmAt: MutableRefObject<number>;
    wasAlarm: MutableRefObject<boolean>;
    era: MutableRefObject<number>;
}

export interface HeartbeatDeps {
    active: boolean; // the game is being played (not paused, not in a menu)
    api: Api;
    spawnPassengers: (p: { floorNumber: number; destination: number; howMany: number }) => void;
    refs: HeartbeatRefs;
    setNumberOfFloors: (n: number) => void;
    toast: (text: string, tone: string) => void;
    markSeen: (id: string) => void;
    finish: () => void;
    redraw: () => void;
}

/** one beat of the game: events of the building are scored, the day brings what the director planned, the end is checked */
const beat = (d: HeartbeatDeps) => {
    const { api, spawnPassengers, setNumberOfFloors, toast, markSeen, finish, redraw } = d;
    const { game, progress, couldBuy, prevPhase, lastAlarmAt, wasAlarm, era: eraRef } = d.refs;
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
    }

    api.drainEvents().forEach(e => {
        rec("ev", e.kind === "delivered" ? ["d", e.id, Math.round(e.waitedMs), Math.round(e.rideMs), e.vip ? 1 : 0] : e.kind === "gaveup" ? ["g", e.id, e.vip ? 1 : 0, e.angry ? 1 : 0, e.floors] : ["c", e.id]);
        if (e.kind === "gaveup" || e.kind === "complaint") {
            markSeen(e.kind);
        }
        const fb = applyEvent(g, e);
        if (fb) {
            toast(fb.text, fb.tone);
        }
    });

    // tell the player when something becomes affordable
    const canBuy = UPGRADES.filter(up => {
        const price = priceOf(g, up, sim.cars.length, carLimit());
        return price !== null && g.coins >= price;
    }).length;
    if (canBuy > 0 && !couldBuy.current) {
        toast("You can afford an upgrade! Open the Shop.", "surge");
    }
    couldBuy.current = canBuy > 0;

    // new faces in the collection
    sim.passengers.forEach(p => {
        const m = moodOf(sim, p);
        if (FACE_HINTS[m] && !progress.current.faces[m]) {
            progress.current.faces[m] = true;
            g.coins += 5;
            saveProgress(progress.current);
            toast(`New face: ${FACES[m] || ""} ${FACE_HINTS[m].name}  +5 coins`, "face");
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
            maintenance: g.bought.maintenance || 0
        },
        Math.random
    );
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
    if (plan.kid && api.spawnSpecial("kid")) {
        rec("sp", "kid");
        markSeen("kid");
    }
    // a car goes for maintenance, a fire alarm: no warning
    if (plan.breakdown) {
        const out = api.breakCar();
        rec("break", out);
        if (out !== null) {
            markSeen("breakdown");
        }
    }
    if (plan.alarm) {
        api.alarm();
        rec("alarm");
        lastAlarmAt.current = t;
        markSeen("alarm");
        toast("🔥 Fire alarm! The cars go down, everybody out!", "bad");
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
    if (g.status === "playing" && t >= RUN_S) {
        // the day is over: three stars for a happy house and a complete shop
        const shopDone = UPGRADES.every(u => (g.bought[u.id] || 0) >= u.prices.length);
        g.status = "won";
        g.stars = 1 + (g.satisfaction >= 50 ? 1 : 0) + (shopDone ? 1 : 0);
        g.why = "The day is over and the tower is still standing.";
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
