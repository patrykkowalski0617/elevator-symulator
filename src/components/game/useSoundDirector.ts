import { MutableRefObject, useContext, useEffect, useRef } from "react";
import { GameApiContext } from "../../context";
import { GameState } from "../../game/game";
import { doorsFor, headBeat, isWhistlerOn, keepWhistler, panOfPerson, hush, play, playAt, sampleLead, setCrowd, setMotion, setMusic, setRain, setSnowHush, setWeatherTone, setWhistlerPan, setWind, soundLength, stopSound, stopWhistler } from "../../game/sound";
import { currentWeather } from "../../game/weatherStore";
import { BED_WEATHER_TONE, isBedtime } from "../../game/bedtime";

import { sayZ } from "../stickman/sayOrder";
import { fuseSounded } from "../floor/FuseBox";
import { coffeePhase, DOOR_CLOSE_MS, DOOR_OPEN_MS, isCalling, moodOf, repairMs } from "../../simulation/engine";

// counts the beats (every 100 ms) so that the sky is looked at twice a second
let wxTick = 0;
// counts the beats of the cleaner's ride down (where he is heard is looked up twice a second)
let whistlerBeat = 0;

// how long after the game has moved on the screen shows it (the loop of the director, the drawing of the frame)
const SNEEZE_DRAW_MS = 90;

// What is heard in the tower: it watches the simulation ten times a second and plays what changed (a car arrives, the doors move,
// the alarm rings, somebody sneezes) and keeps the beds running (motors, the murmur of the lobby, the elevator music).
// It never changes the game, it only listens.
// scene: a scene of the catalog (not the game): the people and the elevators are heard, with the hum of the motors, but not the murmur of the lobby and the music
export const useSoundDirector = (active: boolean, game: MutableRefObject<GameState>, scene = false, keepMusic = false) => {
    const api = useContext(GameApiContext);
    const keepRef = useRef(keepMusic); // read when the effect ends: the music is not restarted on the way into the shop drawer
    keepRef.current = keepMusic;
    useEffect(() => {
        if (!active) {
            hush(keepMusic);
            if (keepMusic) {
                setMusic(game.current.bought.music || 0); // the shop drawer freezes the building, not the music
            }
            return;
        }
        const phase: string[] = [];
        const sneezing: { [id: number]: boolean } = {};
        const windUp: { [id: number]: number } = {}; // when (the clock of the page) the sneeze was scheduled, 0: not
        const tooting: { [id: number]: boolean } = {};
        const giggling: { [id: number]: boolean } = {};
        const laughedAt: { [id: number]: number } = {};
        // one-time edges: true the moment something begins
        const flag: { [k: string]: boolean } = {};
        const rise = (key: string, on: boolean): boolean => {
            const r = on && !flag[key];
            flag[key] = on;
            return r;
        };
        let repairAt = -1e9;
        const nodDone: { [t: number]: boolean } = {};
        let nodAnim: Animation | undefined;
        let barkAt = -1e9;
        let alarmAt = -1e9;
        let wasAlarm = false;
        let wasPower = false;
        let screamAt = 0;
        const screams: number[] = [];
        let delivered = game.current.delivered;
        // The doors as the screen draws them: the leaves of a floor slide for (1 - 0.2 x door upgrades) s after a pause of 0.2 s (ShaftStyled, Leaf),
        // counted from the moment the screen shows the phase (SNEEZE_DRAW_MS after the game). The hiss is the slide and the crack is the moment the leaves
        // stop; both are placed on that clock, less the time that has passed since the game changed the phase (the director looks ten times a second).
        const doorEnd: { [car: number]: number } = {};
        const doorSound = (c: { timer: number }, i: number, opening: boolean) => {
            const sim = api.getSim();
            const total = opening ? DOOR_OPEN_MS : DOOR_CLOSE_MS;
            const elapsed = Math.max(0, total - c.timer) / 1000;
            const lag = SNEEZE_DRAW_MS / 1000;
            const slide = 1 - 0.2 * (game.current.bought.doors || 0);
            const startIn = Math.max(0, 0.2 + lag - elapsed);
            const endIn = Math.max(startIn + 0.15, 0.2 + lag + slide - elapsed);
            doorEnd[i] = sim.time + endIn * 1000;
            doorsFor(endIn - startIn, startIn);
            play(opening ? "doorOpen" : "doorClose");
        };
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
                    // doors that were stopped half way (they turned round): the crack of the move that never finished must not come
                    if ((was === "opening" || was === "closing") && sim.time < (doorEnd[i] || 0) - 150) {
                        stopSound(was === "opening" ? "doorOpen" : "doorClose");
                    }
                    if (c.phase === "opening") {
                        if (was === "moving") {
                            play("ding");
                        }
                        doorSound(c, i, true);
                    } else if (c.phase === "closing") {
                        doorSound(c, i, false); // the hiss lasts as long as the doors move, and the crack comes as they meet
                    }
                }
            });
            setMotion(sim.powerMs > 0 ? 0 : moving);
            // the sky is heard: rain, snow, wind and now and then thunder (twice a second is plenty; the thunder comes with the lightning, see Landscape). Not in the little scenes of the catalog
            if (!scene && ++wxTick % 5 === 0) {
                const sky = currentWeather();
                setWeatherTone(isBedtime() ? BED_WEATHER_TONE : 1);
                setRain(sky ? sky.fx.rain : 0);
                setSnowHush(sky ? sky.fx.snow : 0);
                setWind(sky ? sky.fx.wind : 0, sky ? sky.fx.snow : 0);
            }
            // the alarm bell rings again every few seconds while it lasts
            const alarm = sim.alarmMs > 0;
            if (alarm && (!wasAlarm || sim.time - alarmAt > 2600)) {
                alarmAt = sim.time;
                play("alarm");
            }
            wasAlarm = alarm;
            if (alarm && isWhistlerOn()) {
                stopWhistler(0.2); // the alarm cuts the worker's tune off (on his ride down too; his scene starts it again after the alarm)
            }
            const power = sim.powerMs > 0;
            if (power !== wasPower) {
                if (power || !fuseSounded()) {
                    play(power ? "powerCut" : "powerOn", true); // (the fuse box has played "power is back" itself, before the power came on)
                }
                if (power) {
                    // the people shut in the dead cars scream, one after another (the first as the lights go out)
                    const riders = sim.passengers.filter(p => p.state === "riding" && p.kind !== "tech").slice(0, 5);
                    riders.forEach((_, n) => screams.push(window.setTimeout(() => play("scream", true), 350 + n * 420 + Math.random() * 300)));
                    screamAt = sim.time + 2500;
                }
            }
            // and again now and then for as long as it lasts
            if (power && sim.time > screamAt) {
                const riders = sim.passengers.filter(p => p.state === "riding" && p.kind !== "tech");
                if (riders.length) {
                    play("scream", true);
                    screamAt = sim.time + 1800 + Math.random() * 1800;
                } else {
                    screamAt = sim.time + 1000;
                }
            }
            wasPower = power;
            let waiting = 0;
            sim.passengers.forEach(p => {
                // where the person is heard: the pan follows the person across the screen (-0.4 at the left wall, 0 at the shafts, 0.4 at the right wall)
                let atMemo: number | null | undefined; // (looked up only when this person makes a sound: it measures the screen, and doing it for everybody 10 times a second forces a layout each time)
                const at = () => (atMemo === undefined ? (atMemo = panOfPerson(p.id)) : atMemo); // the place of the person on the screen (in a car it is the shaft: near the centre)
                if (p.state === "waiting" && p.arriveMs <= 0) {
                    waiting++;
                }
                // the sneeze is heard when it is seen: while the face and the "Ah-CHOO" are on
                // (a recorded sneeze begins with the build-up, so it is started early enough for its "choo" to fall on the sneeze)
                const sn = moodOf(sim, p) === "sneezing";
                if (p.role === "sniffle") {
                    const lead = sampleLead("sneeze") * 1000;
                    // the countdown runs only in line and in the car: on the way in it stands still, and a sneeze scheduled there would be
                    // heard long before it comes (and the real one, in the car, would then be taken for one that was heard already)
                    const counting = !p.held && ((p.state === "waiting" && p.arriveMs <= 0) || p.state === "riding");
                    if (lead > 0 && counting && p.sneezeFx <= 0 && p.sneezeMs > 0 && p.sneezeMs <= 500 && !windUp[p.id]) {
                        windUp[p.id] = Date.now();
                        // the sound is timed to the millisecond, not to the next beat of this loop (it looks at the game every 100 ms): the
                        // "choo" must fall on the change of the face, and the face is drawn a moment after the game has moved on
                        window.setTimeout(() => playAt("sneeze", at(), true), Math.max(0, p.sneezeMs - lead + SNEEZE_DRAW_MS));
                    } else if (p.sneezeFx <= 0 && p.sneezeMs > 700) {
                        windUp[p.id] = 0;
                    }
                }
                if (sn && !sneezing[p.id]) {
                    // heard already if it was scheduled just now (a leftover mark of a sneeze that did not come must not make this one silent)
                    if (!windUp[p.id] || Date.now() - windUp[p.id] > 1200) {
                        playAt("sneeze", at());
                    }
                    windUp[p.id] = 0;
                }
                sneezing[p.id] = sn;
                // the smelly guest lets one go; a kid laughs or squeals for joy
                const mood = moodOf(sim, p);
                const toot = mood === "toot";
                if (toot && !tooting[p.id]) {
                    playAt("gas", at());
                }
                tooting[p.id] = toot;
                // a kid laughs when it turns up (that laugh belongs to its greeting bubble: see stampSay), and again and again as long as it is pressing the buttons;
                // like every voice, the laughs are heard only while the kid has a bubble with words (the dialogue manager may have left it without one)
                const talking = sayZ(p.id) > 0;
                if (p.kind === "kid" && mood === "naughty" && talking && sim.time - (laughedAt[p.id] || 0) > 3200) {
                    laughedAt[p.id] = sim.time;
                    playAt("laugh", at());
                }
                const gig = p.kind === "kid" && talking && (mood === "laughing" || mood === "jumping" || mood === "playful" || mood === "cheered");
                if (gig && !giggling[p.id]) {
                    playAt("laugh", at());
                }
                giggling[p.id] = gig;
                // the dog walker's dog barks while it is not calmed (every few seconds, as long as the bubble says Woof)
                if (p.role === "dog" && isCalling(p) && p.calmMs <= 0 && sim.time - barkAt > 4200) {
                    barkAt = sim.time;
                    playAt("bark", at());
                }
                // the engineer at work: the recorded repair (once through, and again if the work goes on)
                if (p.kind === "tech" && p.state === "repairing" && p.timer <= repairMs(sim) && sim.time - repairAt > Math.max(1100, soundLength("repair") * 1000 + 300)) {
                    repairAt = sim.time;
                    playAt("repair", at());
                }
                // the railing: the jump, and the landing (a recorded "dizzy" when there is one)
                if (rise("jump" + p.id, mood === "jumping")) {
                    playAt("jump", at());
                }
                if (rise("dizzy" + p.id, mood === "dizzy")) {
                    playAt("dizzy", at());
                }
                // the phone charger: the plug, then the charging (recorded samples; nothing without them)
                // (the plug goes in when the guest has reached the socket, not when they set off for it; the hum follows a moment later)
                const charging = p.charging && p.coffeeMs > 0 && coffeePhase(p) === "drink";
                if (rise("plug" + p.id, charging)) {
                    playAt("plug", at());
                    window.setTimeout(() => playAt("charge", at()), 700);
                }
            });
            // the music in the headphones: a muffled kick and hat in time with the nodding head (read from its animation)
            const head = document.querySelector("[data-nod]") as HTMLElement | null;
            const anim = head && head.getAnimations ? head.getAnimations()[0] : undefined;
            if (anim && anim.currentTime !== null && anim.currentTime !== undefined) {
                const now = Number(anim.currentTime);
                // a new head (he got into the car or out of it: a new element, a new animation that counts from zero) has not played any of
                // the beats yet; the old keys would swallow the first ones
                if (anim !== nodAnim) {
                    nodAnim = anim;
                    Object.keys(nodDone).forEach(k => delete nodDone[Number(k)]);
                }
                const ph = now % 2200;
                // one steady bar of four quarter notes (every 550 ms, the nods of the head): kick, clap, kick, clap on the beats and a hat between them
                [264, 814, 1364, 1914].forEach((beat, q) => {
                    [beat, beat + 275].forEach((at, n) => {
                        const dt = (((at - ph) % 2200) + 2200) % 2200;
                        const key = Math.round(now + dt);
                        if (dt < 160 && !nodDone[key]) {
                            nodDone[key] = true;
                            headBeat(n === 1 ? "hat" : q % 2 === 0 ? "kick" : "clap", dt / 1000);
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
            // the cleaner and the painter whistle on their ride down too: he is kept in while he is a passenger (only while he whistles: no search otherwise)
            if (!scene && isWhistlerOn()) {
                const rider = sim.passengers.find(p => (p.cleaner || p.paint) && !p.evac);
                if (rider) {
                    keepWhistler(1.5);
                    if (++whistlerBeat % 5 === 0) {
                        setWhistlerPan(panOfPerson(rider.id) || 0);
                    }
                }
            }
            const g = game.current;
            if (g.delivered > delivered) {
                play("coin");
            }
            delivered = g.delivered;
            if (!scene) {
                setMusic(sim.powerMs > 0 ? 0 : g.bought.music || 0, isBedtime()); // no power, no speakers
            }
        };
        const timer = window.setInterval(beat, 100);
        return () => {
            window.clearInterval(timer);
            screams.forEach(id => window.clearTimeout(id));
            if (scene) {
                setMotion(0); // (the hum of the scene stops with it; the music of the Sounds tab goes on)
            } else {
                hush(keepRef.current);
            }
        };
    }, [active, api, game, scene, keepMusic]);
};
