import { MutableRefObject, useContext, useEffect } from "react";
import { GameApiContext } from "../../context";
import { GameState } from "../../game/game";
import { hush, play, sampleLead, setCrowd, setMotion, setMusic } from "../../game/sound";
import { isCalling, moodOf } from "../../simulation/engine";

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
            });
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
