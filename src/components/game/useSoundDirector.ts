import { MutableRefObject, useContext, useEffect } from "react";
import { GameApiContext } from "../../context";
import { GameState } from "../../game/game";
import { headBeat, hush, play, sampleLead, setCrowd, setMotion, setMusic } from "../../game/sound";
import { coffeePhase, isCalling, moodOf } from "../../simulation/engine";

// What is heard in the tower: it watches the simulation ten times a second and plays what changed (a car arrives, the doors move,
// the alarm rings, somebody sneezes) and keeps the beds running (motors, the murmur of the lobby, the elevator music).
// It never changes the game, it only listens.
// scene: a scene of the catalog (not the game): the people and the lifts are heard, with the hum of the motors, but not the murmur of the lobby and the music
export const useSoundDirector = (active: boolean, game: MutableRefObject<GameState>, scene = false) => {
    const api = useContext(GameApiContext);
    useEffect(() => {
        if (!active) {
            hush();
            return;
        }
        const phase: string[] = [];
        const buzz: boolean[] = [];
        const oos: boolean[] = [];
        const sneezing: { [id: number]: boolean } = {};
        const windUp: { [id: number]: boolean } = {};
        const tooting: { [id: number]: boolean } = {};
        const giggling: { [id: number]: boolean } = {};
        const laughedAt: { [id: number]: number } = {};
        const kidSeen: { [id: number]: boolean } = {};
        // one-time edges: true the moment something begins
        const flag: { [k: string]: boolean } = {};
        const rise = (key: string, on: boolean): boolean => {
            const r = on && !flag[key];
            flag[key] = on;
            return r;
        };
        let repairAt = -1e9;
        let lastHour = -1;
        const nodDone: { [t: number]: boolean } = {};
        let barkAt = -1e9;
        let alarmAt = -1e9;
        let wasAlarm = false;
        let wasPower = false;
        let delivered = game.current.delivered;
        const beat = () => {
            const sim = api.getSim();
            let moving = 0;
            sim.cars.forEach((c, i) => {
                const was = phase[i];
                phase[i] = c.phase;
                if (c.phase === "moving") {
                    moving++;
                }
                if (was !== undefined && was !== c.phase) {
                    if (c.phase === "opening") {
                        if (was === "moving") {
                            play("ding");
                        }
                        play("doorOpen");
                    } else if (c.phase === "closing") {
                        play("doorClose");
                    }
                }
                const b = c.buzz > 0;
                if (b && !buzz[i]) {
                    play("buzz");
                }
                buzz[i] = b;
                if (c.oos && !oos[i] && !c.asleep && oos[i] !== undefined) {
                    play("breakdown");
                }
                if (!c.oos && oos[i] && !c.asleep) {
                    play("fixed"); // the engineer has done it
                }
                oos[i] = c.oos;
            });
            setMotion(sim.powerMs > 0 ? 0 : moving);
            // the alarm bell rings again every few seconds while it lasts
            const alarm = sim.alarmMs > 0;
            if (alarm && (!wasAlarm || sim.time - alarmAt > 2600)) {
                alarmAt = sim.time;
                play("alarm");
            }
            wasAlarm = alarm;
            const power = sim.powerMs > 0;
            if (power !== wasPower) {
                play(power ? "powerCut" : "powerOn");
            }
            wasPower = power;
            let waiting = 0;
            sim.passengers.forEach(p => {
                if (p.state === "waiting" && p.arriveMs <= 0) {
                    waiting++;
                }
                // the sneeze is heard when it is seen: while the face and the "Ah-CHOO" are on
                // (a recorded sneeze begins with the build-up, so it is started early enough for its "choo" to fall on the sneeze)
                const sn = moodOf(sim, p) === "sneezing";
                if (p.role === "sniffle") {
                    const lead = sampleLead("sneeze") * 1000;
                    if (lead > 0 && p.sneezeFx <= 0 && p.sneezeMs > 0 && p.sneezeMs <= lead && !windUp[p.id]) {
                        windUp[p.id] = true;
                        play("sneeze", true);
                    } else if (p.sneezeFx <= 0 && p.sneezeMs > lead + 200) {
                        windUp[p.id] = false;
                    }
                }
                if (sn && !sneezing[p.id] && !windUp[p.id]) {
                    play("sneeze");
                }
                sneezing[p.id] = sn;
                // the smelly guest lets one go; a kid laughs or squeals for joy
                const mood = moodOf(sim, p);
                const toot = mood === "toot";
                if (toot && !tooting[p.id]) {
                    play("gas");
                }
                tooting[p.id] = toot;
                // a kid laughs when it turns up, and again and again as long as it is pressing the buttons
                if (p.kind === "kid" && !kidSeen[p.id]) {
                    kidSeen[p.id] = true;
                    play("laugh");
                }
                if (p.kind === "kid" && mood === "naughty" && sim.time - (laughedAt[p.id] || 0) > 3200) {
                    laughedAt[p.id] = sim.time;
                    play("laugh");
                }
                const gig = p.kind === "kid" && (mood === "laughing" || mood === "jumping" || mood === "playful" || mood === "cheered");
                if (gig && !giggling[p.id]) {
                    play("laugh");
                }
                giggling[p.id] = gig;
                // the dog walker's dog barks while it is not calmed (every few seconds, as long as the bubble says Woof)
                if (p.role === "dog" && isCalling(p) && p.calmMs <= 0 && sim.time - barkAt > 4200) {
                    barkAt = sim.time;
                    play("bark");
                }
                // the engineer at work: a tap of metal now and then
                if (p.kind === "tech" && p.state === "repairing" && sim.time - repairAt > 1100) {
                    repairAt = sim.time;
                    play("repair");
                }
                // the railing: the jump, and the landing (a recorded "dizzy" when there is one)
                if (rise("jump" + p.id, mood === "jumping")) {
                    play("jump");
                }
                if (rise("dizzy" + p.id, mood === "dizzy")) {
                    play("dizzy");
                }
                if (rise("phone" + p.id, mood === "phone")) {
                    play("phone");
                }
                // what boards: bags and parcels rustle, wheels roll
                if (rise("board" + p.id, p.state === "boarding")) {
                    if (p.bags || p.parcel) {
                        play("rustle");
                    } else if (p.kind === "wheelchair" || p.kind === "stroller" || p.kind === "cart") {
                        play("roll");
                    }
                }
                if (rise("stairs" + p.id, p.state === "stairs" || p.state === "leaving")) {
                    play("steps");
                }
                // the phone charger: the plug, then the charging (recorded samples; nothing without them)
                const charging = p.charging && p.coffeeMs > 0;
                if (rise("plug" + p.id, charging)) {
                    play("plug");
                }
                if (rise("charge" + p.id, charging && coffeePhase(p) === "drink")) {
                    play("charge");
                }
            });
            // the day turns: dawn and dusk (recorded samples; nothing without them)
            if (sim.clockH >= 0) {
                if (lastHour >= 0 && lastHour < 6 && sim.clockH >= 6) {
                    play("dawn");
                }
                if (lastHour >= 0 && lastHour < 19 && sim.clockH >= 19) {
                    play("dusk");
                }
                lastHour = sim.clockH;
            }
            // the music in the headphones: a muffled kick and hat in time with the nodding head (read from its animation)
            const head = document.querySelector("[data-nod]") as HTMLElement | null;
            const anim = head && head.getAnimations ? head.getAnimations()[0] : undefined;
            if (anim && anim.currentTime !== null && anim.currentTime !== undefined) {
                const now = Number(anim.currentTime);
                const ph = now % 2200;
                [264, 814, 1364, 1914].forEach(kick => {
                    [kick, kick + 275].forEach((at, n) => {
                        const dt = (((at - ph) % 2200) + 2200) % 2200;
                        const key = Math.round(now + dt);
                        if (dt < 160 && !nodDone[key]) {
                            nodDone[key] = true;
                            headBeat(n === 0 ? "kick" : "hat", dt / 1000);
                        }
                    });
                });
                if (Object.keys(nodDone).length > 80) {
                    Object.keys(nodDone).forEach(k => Number(k) < now - 5000 && delete nodDone[Number(k)]);
                }
            }
            if (!scene) {
                setCrowd(waiting / 12);
            }
            const g = game.current;
            if (g.delivered > delivered) {
                play("coin");
            }
            delivered = g.delivered;
            if (!scene) {
                setMusic(sim.powerMs > 0 ? 0 : g.bought.music || 0); // no power, no speakers
            }
        };
        const timer = window.setInterval(beat, 100);
        return () => {
            window.clearInterval(timer);
            if (scene) {
                setMotion(0); // (the hum of the scene stops with it; the music of the Sounds tab goes on)
            } else {
                hush();
            }
        };
    }, [active, api, game, scene]);
};
