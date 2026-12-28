import React, { MutableRefObject, useEffect, useRef } from "react";
import { OverrunState, newOverrun, stepOverrun } from "../../game/overrun";
import { GameApiContext } from "../../context";
import { FACE_HINTS } from "../../game/faces";
import {
    GameState,
    DIFFICULTIES,
    applyEvent,
    checkEnd,
    hourAt,
    isNight,
    isDark,
    netPerSecond,
    priceOf,
    rushAt,
    UPGRADES
} from "../../game/game";
import { DayReport, DayStart, WEEK_DAYS, dayIndexAt, dayStartOf, nightAt, reportOf } from "../../game/week";
import { buildingThroughput } from "../../game/throughput";
import { ERA_S, OPENING_S, growthAt, latecomerChance, senseAt, SCRUTINY_S, oldManDue, levelAt, planTick, deferGrowth, nearGrowth, resetGrowth } from "../../game/director";
import { Progress, saveProgress } from "../../game/storage";
import { RunPlan, isOpen, LEVEL_STEP_S } from "../../game/runplan";
import { PaceState, newPace, noted, paceLoad } from "../../game/pacing";
import { offHours } from "../../game/hours";
import { takeCleaner } from "../../game/cleaner";
import { playScene } from "../floor/scenes";
import { setBowlerGuest } from "../../game/bowler";
import { CuriosityState, SURPRISE_GAP, WORKERS, WORKER_S, workerFree, canApplyCuriosity, COSTUMED, dressArrivals, curiosityTune, isScene, isSky, newCuriosities, planCuriosity, sceneTarget, CAT_EPISODES, catEpisode, catPlayed, catOnScreen, setCatHome, plumberOut } from "../../game/curiosities";
import { happen } from "../floor/Happenings";
import { launchSurprise } from "./surprises";
import { startEgg } from "../../game/easteregg";
import { SceneRoom, newSceneRoom, lobbyCrowd, windowCrowd, roomBlocks, SCENE_ROOM_S, SEEK_GIVE_UP_S, EXEMPT } from "../../game/sceneroom";
import { AutoMemory, Story, newStory, callOldMan, runAutomatics, runBreakdown, runEvent, spawnTourGroup } from "../../game/runevents";
import { AMBIENT_EVENT, pickAmbient } from "./AmbientLife";
import { flies, sceneLit } from "../../game/weather";
import { currentWeather } from "../../game/weatherStore";
import { rec, sample } from "../../game/telemetry";
import { moodOf, powerReady, restorePower, spawn } from "../../simulation/engine";
import { carLimit, TICK_MS } from "./shared";
import { play } from "../../game/sound";
import { callCar } from "../../game/uievents";
import { xmasOn } from "../xmas/Xmas";
import { BedtimeState, bedtimeDraws, fallsAsleep, giftMusic, isBedtime, isGift, lastNight, newBedtime, stepBedtime } from "../../game/bedtime";
import { t as tr } from "../../i18n";

export const SPECIAL_TOAST: { [k: string]: string } = {
    wheelchair: "A wheelchair user is waiting. No stairs for them, so be quick!",
    stroller: "A parent with a stroller: two places, and first in line.",
    cart: "A mover with a furniture cart: three places!"
};

export interface RunRef {
    plan: RunPlan;
    eventIdx: number; // the planned events that have been handed out
    mem: AutoMemory; // what the automatic helpers remember
    lastT: number; // the time of the previous beat (for the new shelves of the shop)
    scrutinyUntil?: number; // the man in the bowler hat is about until then: the complaints weigh more
    overrun?: OverrunState; // the lobbies that hold too many people for too long (overrun.ts)
    liftAt?: number; // when the old man last said "no rush"
    quietUntil?: number; // no little surprises until then: the player is deciding what to buy
    done: boolean; // the week is over (won on Sunday night)
    nightShown?: number; // the last day whose night closing has been shown (week.ts)
    pendingPick?: string[]; // the perks of the floor built this night: offered on the night screen
    workerUntil?: number; // a worker of the building (WORKERS) is in until then: no second one comes (the painter and the cleaner: until they have ridden down)
    dayStart?: DayStart; // the counters of the game at the morning of this day (the night tells what the day alone brought)
    pace?: PaceState; // what the pacer has handed out (pacing.ts)
    cur?: CuriosityState; // the little surprises (curiosities.ts)
    room?: SceneRoom; // the room the scenes of the building need (sceneroom.ts)
    story?: Story; // what the events of this run remember of each other (runevents.ts)
    balloonAt?: number; // the last time a kid's balloon flew away
    santaEra?: number; // the era (six minutes) in which Santa's moment was drawn (December only)
    santaAt?: number; // the second of the run when Santa comes in that era
    santaDone?: boolean; // he has come in that era
    eggArmed?: boolean; // somebody has been in the building: the next time it is empty the easter egg plays
    eggDone?: boolean; // it has played in this run
    fillerAt?: number; // when the next filler of the sky may fly (see FILLER_MAX_FLOORS)
    marked?: { [k: string]: boolean }; // the steps of the new scenes already shown (the plumber's bucket, the fix, the cat home: SCENES_PLAN.md)
    bed?: BedtimeState; // Bedtime: the yawns and the timetable of the sleepy ones (bedtime.ts)
    asleep?: boolean; // Bedtime: the tower has gone to sleep
    drillAt?: { floor: number; side: "left" | "right" }; // the lobby where the neighbor drills now (its end is shown when the simulation's drill ends)
}

/** the new scenes that start at once, where they belong (not in an empty lobby: the drill wants a line, the cat runs past one, the leak is where the pipe is) */
const AT_ONCE = ["drill", "leak", "catrun"];

/** the sky has fillers only while the tower is this low (5 and 6 floors: the first two levels) */
export const FILLER_MAX_FLOORS = 6;
/** the night has more room in the sky (the tower is dark) and fewer things on the ground, so the fillers fly up to 7 floors, and more often */
export const FILLER_MAX_FLOORS_NIGHT = 7;

// The owner of the tower speaks when it grows: one line for every new floor.
export const OWNER_LINES = [
    "A new floor: number {0} now. The owner: \"Don't let me down.\"",
    "Floor {0} at the top. The owner: \"Investors are watching. Keep it moving.\"",
    "Floor {0} at the top. The owner: \"The tenants are talking about my tower.\"",
    "Floor {0} at the top. The owner: \"Faster. Nobody takes the stairs in my tower.\"",
    "Floor {0} at the top. The owner: \"Nearly there.\"",
    "Floor {0} at the top: the tower is complete. The owner is already sketching floor {1}."
];

// Every run has its own elderly regular, with a name and a home floor (from the seed), so the tower is not full of strangers.
// always a lady: she is the one who owns the lost cat and is drawn with it in her arms
export const REGULARS = ["Mrs Rose", "Mrs Bloom", "Mrs Wren", "Mrs Hale", "Mrs Finch", "Mrs Ash"];
/** the man in the bowler hat was seen once more: his catalog card tells a little more each time (three sightings in all) */
const sighting = (markSeen: (id: string) => void, seen: { [id: string]: boolean } | undefined) => {
    let n = 1;
    while (n <= 3 && (seen || {})["bowler#" + n]) {
        n++;
    }
    if (n <= 3) {
        markSeen("bowler#" + n);
    }
    markSeen("bowler");
};

export const regularOf = (seed: number) => ({ name: REGULARS[seed % REGULARS.length], home: 1 + (Math.floor(seed / 7) % 4) });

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
    onNight: (report: DayReport, offer: string[] | null) => void; // the night closes the day (week.ts): the summary, the perks of the new floor, the shop
    onGift: () => void; // Bedtime: something came for free (the elevator music)
    onAsleep: () => void; // Bedtime: the last night, the building is empty
    finish: () => void;
    redraw: () => void;
}

/** one beat of the game: events of the building are scored, the day brings what the director planned, the end is checked */
const beat = (d: HeartbeatDeps) => {
    const { api, spawnPassengers, setNumberOfFloors, toast, markSeen, onPick, onNight, onGift, onAsleep, finish, redraw } = d;
    const bed = isBedtime() ? d.refs.run.current.bed || (d.refs.run.current.bed = newBedtime()) : null;
    const { game, progress, couldBuy, prevPhase, lastAlarmAt, wasAlarm, era: eraRef, run } = d.refs;
    const g = game.current;
    const sim = api.getSim();
    const t = sim.time / 1000;
    // the easter egg (game/easteregg.ts): once a run, the first time the building empties out; the day waits for it (nothing else is planned meanwhile)
    if (sim.egg) {
        if (sim.egg.p1 >= 0) {
            ["egg1", "egg2"].forEach(markSeen); // (their two cards of the catalog, Polish only)
        }
        return;
    }
    if (!run.current.eggDone) {
        if (sim.passengers.length) {
            run.current.eggArmed = true;
        } else if (run.current.eggArmed && startEgg(sim)) {
            run.current.eggDone = true;
            return;
        }
    }
    const lv = levelAt(t);
    if (t < 0.5) {
        run.current.overrun = undefined;
        resetGrowth();
    }
    // the floor waits for what must be finished (see deferGrowth)
    const rm = run.current.room;
    deferGrowth(
        t,
        sim.alarmMs > 0 ||
            sim.regroupMs > 0 ||
            sim.powerMs > 0 ||
            sim.cars.some(c => c.oos) ||
            sim.passengers.some(p => p.quarrelMs > 0 || p.jokeMs > 0) ||
            (!!rm && ((!!rm.seeking && (rm.seeking.id === "bulb" || rm.seeking.id === "window")) || (t < rm.until && (rm.playId === "bulb" || rm.playId === "window")))),
        eraRef.current
    );
    if (growthAt(t) !== eraRef.current) {
        // eraRef counts the floors the tower has grown by (one floor at a time, see GROWTH_AT)
        eraRef.current = growthAt(t);
        setNumberOfFloors(lv.floors);
        play("grow");
        toast(tr(OWNER_LINES[Math.min(OWNER_LINES.length, eraRef.current) - 1], lv.floors - 1, lv.floors), "surge");
        if (eraRef.current >= 3) {
            // the man in the bowler hat walks the new floors with his notebook
            window.setTimeout(() => toast("A man in a black bowler hat walks the new floors, writing something down.", "surge"), 6000);
            sighting(markSeen, progress.current.seen);
        }
        rec("era", [eraRef.current, lv.floors]);
        markSeen("growth");
        if (!bed && eraRef.current >= 1 && run.current.plan.picks[eraRef.current - 1]) {
            markSeen("picks");
            // the floor is built in the night: its choice of a strategy is on the night screen (if the night was already shown, it comes on its own)
            const offer = run.current.plan.picks[eraRef.current - 1];
            if (run.current.nightShown === dayIndexAt(t)) {
                onPick(offer);
            } else {
                run.current.pendingPick = offer;
            }
        }
    }

    // the first things a player meets: the guests, the day, and everything the shop shows
    (bed ? ["guest", "flow"] : ["guest", "flow", "week"]).forEach(markSeen); // (Bedtime is a mode, not an entry of the catalog)
    if (bed && (g.bought.music || 0) < giftMusic(t)) {
        g.bought.music = giftMusic(t);
        onGift();
    }
    // the behaviours are written down the moment a guest does them, however they came about (everyday phone use, the elevator group's headphones, a lab guest)
    sim.passengers.forEach(p => {
        if (p.phoneMs > 0) {
            markSeen("phone");
        }
        if (p.charging && p.coffeeMs > 0) {
            markSeen("charger");
        }
        if (p.role === "music" || p.role === "sniffle" || p.role === "gas") {
            markSeen(p.role === "music" ? "headphones" : p.role);
        }
    });
    UPGRADES.forEach(up => {
        if (isOpen(run.current.plan, up, g.bought[up.id] || 0, t)) {
            markSeen(up.id);
        }
    });

    api.drainEvents().forEach(e => {
        rec("ev", e.kind === "delivered" ? ["d", e.id, Math.round(e.waitedMs), Math.round(e.rideMs), e.vip ? 1 : 0] : e.kind === "gaveup" ? ["g", e.id, e.vip ? 1 : 0, e.angry ? 1 : 0, e.floors] : e.kind === "callout" ? ["o", e.id] : ["c", e.id]);
        if (e.kind === "gaveup" || e.kind === "complaint") {
            markSeen(e.kind);
        }
        const fb = applyEvent(g, e);
        if (fb) {
            toast(fb.text, fb.tone);
        }
        if (e.kind === "gaveup" && e.hop) {
            toast(e.stunt ? "Somebody vaulted the railing just for fun. No harm done!" : "Somebody jumped over the stair railing instead of waiting!", "surge");
            markSeen("railing");
        }
    });

    // tell the player when something becomes affordable
    const fresh = UPGRADES.filter(up => {
        const have = g.bought[up.id] || 0;
        const opens = run.current.plan.unlock[up.id] + (up.id === "car" || have === 0 ? 0 : Math.min(have, up.prices.length - 1) * LEVEL_STEP_S);
        return !isGift(up.id) && have < up.prices.length && opens > run.current.lastT && isOpen(run.current.plan, up, have, t);
    });
    run.current.lastT = t;
    if (fresh.length) {
        run.current.quietUntil = t + 15;
        play("newItem");
        toast(tr("New in the shop: {0}", fresh.map(u => tr(u.name)).join(", ")), "surge");
    }
    const canBuy = UPGRADES.filter(up => {
        if (isGift(up.id) || !isOpen(run.current.plan, up, g.bought[up.id] || 0, t)) {
            return false;
        }
        const price = priceOf(g, up, sim.cars.length, carLimit(), sim.floors);
        return price !== null && g.coins >= price;
    }).length;
    // said once in the player's life: after that they know where the shop is
    if (canBuy > 0 && !couldBuy.current && !progress.current.toldShop) {
        run.current.quietUntil = t + 15;
        progress.current.toldShop = true;
        saveProgress(progress.current);
        toast("You can afford an upgrade! Open the Shop.", "surge");
    }
    couldBuy.current = canBuy > 0;

    // new faces in the collection (silent)
    sim.passengers.forEach(p => {
        const m = moodOf(sim, p);
        if (FACE_HINTS[m] && !progress.current.faces[m]) {
            progress.current.faces[m] = true;
            // a collection only, and a silent one (no toast: it is nothing extraordinary and it takes attention); no coins, so that the first run and the twentieth are the same game
            saveProgress(progress.current);
        }
    });

    // what the day brings in this tick (the same plan the bots follow)
    const plan = planTick(
        {
            t,
            tickMs: TICK_MS,
            crowd: DIFFICULTIES[g.diff].crowd,
            sat: g.satisfaction,
            waiting: sim.passengers.filter(p => p.state === "waiting").length,
            people: sim.passengers.length,
            floorWaiting: sim.passengers.reduce((a: number[], p) => { if (p.state === "waiting") { a[p.from] = (a[p.from] || 0) + 1; } return a; }, []),
            mu: buildingThroughput(sim.cars.filter(c => !c.oos).length, sim.floors, sim.perks.speed || 0, sim.perks.boardScale, sim.perks.parking),
            broken: sim.cars.some(c => c.oos),
            gentle: !!bed,
            alarmActive: sim.alarmMs > 0,
            lastAlarmAt: lastAlarmAt.current,
            maintenance: g.bought.maintenance || 0,
            plan: run.current.plan,
            eventIdx: run.current.eventIdx,
            powerReady: powerReady(sim),
            pace: run.current.pace || (run.current.pace = newPace())
        },
        Math.random
    );
    if (bed && lastNight(t)) {
        // the last night: nobody new comes in and no car breaks down, so that the building empties for good
        Object.assign(plan, { arrival: null, vip: null, special: null, guest: null, kid: false, breakdown: false, event: null });
    }
    // the little surprises: a bird, the phone, the jumper; mostly in the first minutes
    const pace = run.current.pace || (run.current.pace = newPace());
    const cur = run.current.cur || (run.current.cur = newCuriosities());
    curiosityTune.gap = SURPRISE_GAP[g.diff] || SURPRISE_GAP.normal;
    g.sense = senseAt(t, run.current.scrutinyUntil || 0);
    setBowlerGuest(sim.passengers.some(p => p.role === "inspector")); // while he rides the elevator, his round waits (bowler.ts)
    // one worker of the building at a time: the painter or the cleaner riding down still counts
    const room0 = run.current.room;
    const workerBusy =
        t < (run.current.workerUntil || 0) || sim.passengers.some(p => p.paint || p.cleaner || p.role === "plumber" || p.role === "plumberback") || plumberOut(sim) || (!!room0 && !!room0.seeking && WORKERS.includes(room0.seeking.id));
    const workerIn = (id: string) => {
        if (WORKERS.includes(id)) {
            run.current.workerUntil = t + (WORKER_S[id] || 60);
        }
    };
    const seenBefore = (id: string) => !!(progress.current.seen || {})["cur:" + id];
    // the lost cat lives with the regular of the run (regularOf): her floor and the coat of the cat come from the seed
    setCatHome(Math.min(regularOf(run.current.plan.seed).home, sim.floors - 1), run.current.plan.seed);
    // an episode of the lost cat has been played: the next one comes next time, and the catalog shows one part more
    const catDone = (id: string) => {
        const n = CAT_EPISODES.indexOf(id);
        if (n >= 0) {
            catPlayed(id);
            markSeen("cat");
            markSeen("cat#" + (n + 1));
            markSeen("cur:cat");
        }
    };
    // a lamp burns out only while the lamps are on, and they follow the sky (lampsOn)
    const skyNow = currentWeather();
    const lit = (id: string) => sceneLit(id, hourAt(t), skyNow ? skyNow.dayH : undefined);
    const drawn = t < (run.current.quietUntil || 0) || (bed && lastNight(t)) ? null : planCuriosity(cur, t, isDark(hourAt(t)), Math.random, paceLoad(pace, t), id => bedtimeDraws(id) && lit(id) && canApplyCuriosity(sim, id) && workerFree(id, workerBusy) && !(nearGrowth(t) && ["quarrel", "joke", "chat", "window", "bulb", "inspector"].includes(id)), seenBefore, g.satisfaction, hourAt(t));
    // the scheduler draws "the lost cat": what plays is its next episode
    const curId = drawn === "cat" ? CAT_EPISODES[catEpisode()] : drawn;
    if (oldManDue(t, run.current.liftAt === undefined ? -9999 : run.current.liftAt, TICK_MS, Math.random)) {
        // the elevator group: the old man "no rush", or a guest who puts on headphones and listens until he leaves
        const phones = Math.random() < 0.35 && canApplyCuriosity(sim, "headphones");
        if (phones) {
            launchSurprise(sim, "headphones", Math.random);
        }
        const done = phones || callOldMan(sim, Math.random) > 0;
        if (done) {
            run.current.liftAt = t;
        }
    }
    const room = run.current.room || (run.current.room = newSceneRoom());
    if (bed) {
        // the yawns, a sleepwalker every night, the gardener every day (bedtime.ts)
        const { due, done } = stepBedtime(bed, sim, t, TICK_MS, Math.random);
        if (due === "sleeper" && canApplyCuriosity(sim, "sleeper") && launchSurprise(sim, "sleeper", Math.random, false)) {
            done();
            markSeen("sleeper");
            markSeen("cur:sleeper");
        } else if (due === "plant" && !room.seeking && t >= room.until && workerFree("plant", workerBusy)) {
            room.seeking = { id: "plant", since: t }; // he waits for an empty lobby like every scene; he is done when he has come (below)
        }
    }
    if (curId) {
        if (isScene(curId)) {
            // a scene waits for an empty lobby (sceneroom.ts); one at a time
            if (AT_ONCE.includes(curId)) {
                // the new scenes that need no empty lobby (SCENES_PLAN.md): each finds its own place
                if (launchSurprise(sim, curId, Math.random, false)) {
                    workerIn(curId);
                    catDone(curId);
                }
            } else if (EXEMPT.includes(curId)) {
                // the painter and the cleaner do not wait for an empty lobby (sceneroom.ts): the emptiest place is enough
                launchSurprise(sim, curId, Math.random, false, sceneTarget(curId, sim.floors, Math.random, (f, side) => lobbyCrowd(sim, f, side)));
                workerIn(curId);
            } else if (!room.seeking && t >= room.until) {
                room.seeking = { id: curId, since: t };
            }
        } else if (launchSurprise(sim, curId, Math.random, false)) {
            catDone(curId);
        }
        // a part with a costume is only booked now: it is seen when the newcomer walks in dressed for it (dressArrivals below)
        if (!COSTUMED.includes(curId)) {
            if (!isSky(curId)) {
                markSeen(curId); // the things that fly by (a bird, the saucer) are not in the catalog
            }
            markSeen("cur:" + curId); // the catalog of surprises: what the player has seen may come back later in the run
            if (curId === "window" || curId === "bulb") {
                sighting(markSeen, progress.current.seen); // the man in the bowler hat: shuts the window, rides the elevator, or changes the lamp
            }
        }
        noted(pace, "curiosity", t);
    }
    // the cleaner has got to the first floor of his job: he starts to mop
    const mop = takeCleaner(sim);
    if (mop) {
        playScene({ id: "mop", floor: mop.floor, side: "left", end: mop.end, via: mop.via, chain: true });
    }
    // the costumed parts come in already dressed: the first fitting newcomer gets the booked one
    const dressed = dressArrivals(sim);
    if (dressed) {
        markSeen(dressed);
        markSeen("cur:" + dressed);
        if (dressed === "inspector") {
            run.current.scrutinyUntil = t + SCRUTINY_S;
            sighting(markSeen, progress.current.seen);
        }
    }
    // the fillers of the sky above a low building (not surprises: the first of them the moment the game starts, then one every 22-42 s by day, 14-26 s by night
    // while the tower is low; a tall tower fills the window itself)
    const dark = isDark(hourAt(t));
    if (sim.floors <= (dark ? FILLER_MAX_FLOORS_NIGHT : FILLER_MAX_FLOORS) && t >= (run.current.fillerAt ?? 0.5)) {
        // nothing flies in a storm, and birds and balloons stay down in the rain (see flies)
        const kind = pickAmbient(dark, Math.random());
        const sky = currentWeather();
        if (!sky || flies(kind, sky.weather)) {
            window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: kind }));
        }
        run.current.fillerAt = t + (dark ? 14 : 22) + Math.random() * (dark ? 12 : 20);
    }
    if (room.seeking) {
        const sk = room.seeking;
        // the window needs one or two people with an ordinary guest among them, the others an empty lobby (sceneroom.ts)
        const crowd = (f: number, side: "left" | "right") => (sk.id === "window" ? windowCrowd(sim, f, side) : lobbyCrowd(sim, f, side));
        const best = sceneTarget(sk.id, sim.floors, Math.random, crowd);
        if (!sk.spot || crowd(best.floor, best.side) < crowd(sk.spot.floor, sk.spot.side)) {
            sk.spot = best;
        }
        if (t - sk.since > SEEK_GIVE_UP_S || offHours(sk.id, hourAt(t)) || !lit(sk.id)) {
            // no fitting place for a minute: this scene does not happen now (the building is never emptied for it); and a scene that waited past its
            // hours (hours.ts) is dropped too: the lamp breaks only while the lamps are on, the painter does not start at midnight
            room.seeking = undefined;
        } else if (crowd(sk.spot.floor, sk.spot.side) === 0 && !(t < (run.current.workerUntil || 0) || sim.passengers.some(p => p.paint || p.cleaner))) {
            launchSurprise(sim, sk.id, Math.random, false, sk.spot);
            workerIn(sk.id);
            catDone(sk.id);
            room.floor = sk.spot.floor;
            room.until = t + (SCENE_ROOM_S[sk.id] || 15);
            room.playId = sk.id;
            if (bed && sk.id === "plant") {
                bed.plantAt = Infinity;
                markSeen("plant");
                markSeen("cur:plant");
            }
            room.seeking = undefined;
        }
    }
    if (plan.arrival && roomBlocks(room, t, plan.arrival.from)) {
        // the lobby of a scene stays free: the guest lives on another floor (as many people come as ever)
        const a = plan.arrival;
        const other = 1 + Math.floor(Math.random() * Math.max(1, sim.floors - 1));
        if (a.from > 0 && other !== a.to && !roomBlocks(room, t, other)) {
            a.from = other;
        } else {
            plan.arrival = null;
        }
    }
    if (plan.arrival) {
        const a = plan.arrival;
        rec("arr", [a.from, a.to, a.count]);
        const before = sim.passengers.length;
        spawnPassengers({ floorNumber: a.from, destination: a.to, howMany: a.count });
        // after midnight some of the people coming home from the street are back from a party: they come in with the party hat still on
        const h = hourAt(t);
        if (a.from === 0 && (h >= 23 || h < 2) && Math.random() < 0.25) {
            sim.passengers.slice(before).forEach(p => (p.party = true));
        }
    }
    if (plan.vip && api.spawnVip(plan.vip.from, plan.vip.to)) {
        rec("vip", [plan.vip.from, plan.vip.to]);
        // explained the first time only: after that the suit speaks for itself
        if (!(progress.current.seen || {}).vip) {
            toast("A VIP has arrived! Look for the suit and the red tie.", "vip");
        }
        markSeen("vip");
    }

    // the steps of the new scenes (SCENES_PLAN.md) that the simulation decides: the plumber puts his bucket under the leak, the pipe is
    // fixed (he comes back down for his bucket), the lost cat walks out on its own floor; and the end of a drill
    const mk = run.current.marked || (run.current.marked = {});
    sim.passengers.forEach(p => {
        // (the bucket goes down when he leaves the floor of the leak for the flat above, not when he starts up the stairs from the street)
        if (p.role === "plumber" && (p.state === "leaving" || p.state === "stairs") && p.upTo !== undefined && p.from === p.upTo - 1 && !mk["b" + p.id]) {
            mk["b" + p.id] = true;
            happen({ id: "bucket", floor: p.upTo - 1, side: "left" });
        } else if (p.role === "plumberback" && !mk["f" + p.id]) {
            mk["f" + p.id] = true;
            happen({ id: "leakfix", floor: p.from, side: "left" });
        } else if (p.pet === "cat" && p.state === "exiting" && !mk["c" + p.id]) {
            mk["c" + p.id] = true;
            happen({ id: "cathome", floor: p.to, side: p.side });
        }
    });
    if (sim.drill) {
        run.current.drillAt = { floor: sim.drill.floor, side: sim.drill.side };
    } else if (run.current.drillAt) {
        happen({ id: "drillstop", ...run.current.drillAt });
        run.current.drillAt = undefined;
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
    g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length, sim.floors) * TICK_MS) / 1000);

    // latecomers are staged: whenever a car opens, somebody may sprint
    // up to it (only polite riders hold the door for them)
    sim.cars.forEach((c, i) => {
        const was = prevPhase.current[i];
        prevPhase.current[i] = c.phase;
        if (c.phase === "open" && was !== "open" && !(bed && lastNight(t)) && Math.random() < latecomerChance(t)) {
            if (api.spawnLate()) {
                rec("late");
                markSeen("late");
            }
        }
    });

    // the people who need more than a quick ride
    if (plan.special && api.spawnSpecial(plan.special)) {
        rec("sp", plan.special);
        // explained the first time only: later the figure itself is enough
        if (!(progress.current.seen || {})[plan.special]) {
            toast(SPECIAL_TOAST[plan.special], "surge");
        }
        markSeen(plan.special);
    }
    const regular = regularOf(run.current.plan.seed);
    const regularHome = Math.min(regular.home, sim.floors - 1);
    const goingOut = Math.random() < 0.5;
    const catFree = !catOnScreen(sim);
    if (plan.guest === "elder" && spawn(sim, goingOut ? regularHome : 0, goingOut ? 0 : regularHome, 1, false, "elder")) {
        rec("sp", "elder");
        // the trace of the lost cat: now and then the regular carries her cat in her arms (one cat on the screen at a time)
        if (catFree && Math.random() < CAT_IN_ARMS) {
            sim.passengers[sim.passengers.length - 1].pet = "catarms";
            markSeen("catlady");
        }
        const first = !(progress.current.seen || {}).elder;
        markSeen("elder");
        toast(
            first
                ? tr("{0} from floor {1}: slow on the doorstep, but very patient.", tr(regular.name), regularHome)
                : goingOut
                ? tr("{0} from floor {1} is off to the shops.", tr(regular.name), regularHome)
                : tr("{0} is on the way home to floor {1}.", tr(regular.name), regularHome),
            "surge"
        );
    } else if (plan.guest === "tour" && spawnTourGroup(sim, Math.random)) {
        rec("sp", "tour");
        markSeen("tour");
        toast("An apartment showing: a real estate agent and three buyers, all going the same way.", "surge");
    }
    // Santa Claus: December only (and only while the decorations are on), once in every era at a random moment: never in the opening, never in the middle of an
    // alarm or a power cut. He is a guest with his own body and his own words (see SANTA_FORBIDDEN in tools.ts).
    if (xmasOn() && t > OPENING_S) {
        const era = Math.floor(t / ERA_S);
        const rs = run.current;
        if (rs.santaEra !== era) {
            rs.santaEra = era;
            rs.santaDone = false;
            rs.santaAt = Math.max(era * ERA_S + 30 + Math.random() * 140, t + 5); // by day, before the evening
        }
        if (!rs.santaDone && t >= (rs.santaAt || 0) && sim.alarmMs <= 0 && sim.powerMs <= 0 && api.spawnSpecial("santa")) {
            rs.santaDone = true;
            rec("sp", "santa");
            const first = !(progress.current.seen || {}).santa;
            markSeen("santa");
            // he may come on any floor: the message says which one
            const floor = sim.passengers.filter(p => p.kind === "santa").slice(-1)[0].from;
            const where = floor === 0 ? tr("Ho ho ho! Santa is waiting on the ground floor.") : tr("Ho ho ho! Santa is waiting on floor {0}.", floor);
            toast(first ? "Ho ho ho! Santa Claus is in the building: two places in a car, and he waits for the elevator." : where, "surge");
        }
    }
    // a kid gets out of the elevator, and now and then the balloon slips away and rises into the sky
    sim.passengers.forEach(p => {
        if (p.kind === "kid" && p.state === "exiting" && !p.balloonGone && !p.evac && !isNight(hourAt(t)) && t - (run.current.balloonAt || -999) > 240 && Math.random() < 0.004) {
            p.balloonGone = true;
            run.current.balloonAt = t;
            window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: "balloon" }));
            markSeen("cur:balloon");
            markSeen("balloon");
        }
    });
    if (plan.event) {
        run.current.eventIdx++;
        const story = run.current.story || (run.current.story = newStory());
        const res = runEvent(sim, plan.event, Math.random, story);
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
        const n = runBreakdown(sim);
        rec("break", n);
        if (n > 0) {
            markSeen("breakdown");
        }
    }
    if (plan.alarm) {
        api.alarm();
        rec("alarm");
        lastAlarmAt.current = t;
        markSeen("alarm");
        const st = run.current.story;
        toast(
            st && st.partyAt >= 0 && t - st.partyAt < 120
                ? tr("🔥 Somebody at the house-warming on floor {0} burnt the snacks. Fire alarm, everybody out!", st.partyFloor)
                : tr("🔥 Fire alarm! The cars go down, everybody out!"),
            "bad"
        );
    }
    // the helpers you have bought
    const uncalled = sim.cars.filter(c => !c.called).map(c => c.id);
    if (runAutomatics(sim, g.bought, TICK_MS, run.current.mem).includes("engineer")) {
        // Remote monitoring: the broken car calls the engineer by itself, and it is heard and seen as a call of the player (CallCard.tsx)
        play("engineer");
        uncalled.forEach(id => {
            if (sim.cars[id] && sim.cars[id].called) {
                callCar(id);
            }
        });
    }
    if (sim.powerMs > 0 && sim.passengers.some(p => p.state === "riding")) {
        markSeen("power");
    }
    if (wasAlarm.current && sim.alarmMs <= 0) {
        g.coins += 20;
        toast("All clear. Well handled: +20 coins", "good");
        window.dispatchEvent(new CustomEvent("lift-alarm-over")); // the cleaner and the others come back to finish what they did
    }
    wasAlarm.current = sim.alarmMs > 0;

    // the clock on the wall; the rush hours are written into the catalog
    const hour = hourAt(t);
    sim.clockH = hour;
    sim.timeS = t;
    if (rushAt(hour)) {
        markSeen("flow");
    }

    sample(sim, g);
    if (bed) {
        // nothing can be lost, and no night screen stops the play: the nights come and go until the last one, when the empty tower goes to sleep
        if (!run.current.asleep && fallsAsleep(sim, t)) {
            run.current.asleep = true;
            onAsleep();
        }
        redraw();
        return;
    }
    checkEnd(g);
    if (g.status === "playing") {
        const ov = run.current.overrun || (run.current.overrun = newOverrun());
        const r = stepOverrun(ov, sim, t, g.diff);
        if (r.warn >= 0) {
            toast(tr("The lobby of floor {0} is overcrowded! {1} s and the day is lost.", r.warn, Math.max(1, Math.ceil(r.left))), "bad");
        }
        if (r.lost >= 0) {
            g.status = "lost";
            g.why = tr("The lobby of floor {0} was overrun: too many people waited too long and the building was closed.", r.lost);
        }
    }
    // THE NIGHT CLOSES THE DAY (week.ts): at 01:00, when the building has emptied out and the new floor is built, the game stops on the night screen:
    // the stars of the stage, the choice of a strategy, the shop. The night of the last stage ends the game.
    const day = dayIndexAt(t);
    if (!run.current.dayStart) {
        run.current.dayStart = dayStartOf(g);
    }
    // The night comes the moment its hour strikes, in the same beat as the new floor: the game freezes and the night screen is up before
    // anything of the new day can be seen or touched (the new shelf of the shop opens a few seconds of play later, SHELF_AFTER_S). It no
    // longer waits for the last people to leave: on a slow phone those seconds were play with the new floor and the new shop items before the
    // choice (whoever is still in the building finishes the ride in the morning). A floor that waits for a broken car comes after the night on its own.
    const at = nightAt(day);
    const built = day >= WEEK_DAYS - 1 || eraRef.current >= day + 1;
    if (g.status === "playing" && run.current.nightShown !== day && t >= at) {
        run.current.nightShown = day;
        // a cut nobody has reset: the night closing resets the breaker, a new day never starts in the dark (runevents.ts: it does not end by itself)
        restorePower(sim);
        const report = reportOf(day, g, run.current.dayStart, sim.floors, day < WEEK_DAYS - 1 && built);
        g.days = (g.days || []).slice(0, day).concat([report.stars]);
        g.stars = g.days.reduce((a, b) => a + b, 0);
        run.current.dayStart = dayStartOf(g);
        const p = progress.current;
        p.best.long = Math.max(p.best.long || 0, g.score);
        if (day >= WEEK_DAYS - 1) {
            run.current.done = true;
            g.status = "won";
            g.why = "Every floor is built, up to floor 10, and the tenants are staying.";
            p.stars.long = Math.max(p.stars.long || 0, g.stars);
        }
        saveProgress(p);
        rec("night", [day, report.stars, report.sat, report.gaveUp]);
        const offer = run.current.pendingPick || null;
        run.current.pendingPick = undefined;
        onNight(report, g.status === "won" ? null : offer);
        redraw();
        return;
    }
    if (g.status !== "playing") {
        finish();
    }
    redraw();
};

/** how often the regular carries her cat (the trace of the lost cat, SCENES_PLAN.md): story only */
const CAT_IN_ARMS = 0.3;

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
