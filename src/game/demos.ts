import { applyCuriosity } from "./curiosities";
import { runEvent, runBreakdown, runAutomatics, newAutoMemory, spawnTourGroup } from "./runevents";
import {
    Sim,
    Kind,
    spawn,
    spawnLatecomer,
    breakDown,
    startAlarm,
    patienceLeft
} from "../simulation/engine";

// The catalog's pictures are not pictures: each entry has a small scenario
// that is played in a real, small building (the very same components and the
// same engine as the game). A scenario only puts people and events into the
// simulation, the rest is the game itself. Nothing here draws anything.

export interface Demo {
    floors: number;
    cars: number;
    bought?: { [upgradeId: string]: number };
    /** the building grows to this many floors after this many seconds (the tower grows) */
    grow?: { to: number; atS: number };
    /** the building starts with one car, and a second shaft with its car appears after this many seconds (as when it is bought) */
    addCarAtS?: number;
    /** somebody in the scene is the railing jumper (everywhere else the random jumpers of the game are taken out) */
    jumper?: boolean;
    /** the catalog scene has a sky of its own: birds, planes and balloons cross it (see sky() below) */
    sky?: boolean;
    /** how long the scene runs before it starts over */
    lengthS?: number;
    /** one line under the scene: what to look at */
    look: string;
    /** when the player has to do something: what to do, and how we see it is done */
    task?: string;
    done?: (sim: Sim, st: { [k: string]: any }) => boolean;
    /** the moment to decide: the whole scene stops here until the player has done it */
    ready?: (sim: Sim, st: { [k: string]: any }, ms: number) => boolean;
    /** shown while the scene is stopped: where to click */
    hint?: { floor?: number; shaft?: boolean; text: string };
    setup: (sim: Sim, st: { [k: string]: any }) => void;
    /** called about every 250 ms; `ms` is the time since the start */
    tick?: (sim: Sim, ms: number, st: { [k: string]: any }) => void;
}

const guest = (sim: Sim, from: number, to: number, n = 1) => spawn(sim, from, to, n);
const once = (st: { [k: string]: any }, key: string, ms: number, at: number, fn: () => void) => {
    if (ms >= at && !st[key]) {
        st[key] = true;
        fn();
    }
};
const last = (sim: Sim) => sim.passengers[sim.passengers.length - 1];

// a rider with a short temper: the bar runs down in seconds
const hurry = (sim: Sim, ms: number) => {
    const p = last(sim);
    if (p) {
        p.patienceMs = ms;
    }
};

const kidScene: Demo = {
    floors: 4,
    cars: 1,
    lengthS: 28,
    look: "The panel top left of the cabin: the kid's buttons flare up, the car stops at them, he gets off at his own floor.",
    setup: sim => {
        spawn(sim, 0, 3, 1, false, "kid");
    }
};

// the catalog does not make anybody wait for the engineer: he arrives and works in a few seconds (the game itself keeps its real times)
const hurryEngineer = (sim: Sim) => {
    sim.cars.forEach(c => {
        if (c.called && c.svcMs > 3000) {
            c.svcMs = 3000;
        }
    });
    sim.passengers.forEach(p => {
        if (p.kind === "tech" && p.state === "repairing" && p.timer > 4000) {
            p.timer = 4000;
        }
    });
};

const breakdownScene = (bought?: { [k: string]: number }): Demo => ({
    floors: 3,
    cars: 2,
    bought,
    lengthS: 40,
    look: "The sign and the bar over the broken car show where the repair is. When it runs again the engineer rides it down, non-stop.",
    task: "Your turn: click the broken car (the striped one) to call the engineer.",
    done: sim => sim.cars.some(c => c.oos && c.called),
    ready: (sim, st, ms) => ms >= 2500,
    tick: sim => hurryEngineer(sim),
    setup: (sim, st) => {
        sim.cars.forEach(c => (c.pos = 1));
        breakDown(sim);
        st.id = sim.cars.findIndex(c => c.oos);
    }
});

const upgradeScene = (
    bought: { [k: string]: number },
    look: string,
    more?: Partial<Demo>
): Demo => ({
    floors: 4,
    cars: 1,
    bought,
    look,
    setup: sim => {
        guest(sim, 0, 3);
        guest(sim, 3, 0);
    },
    tick: (sim, ms, st) => {
        if (Math.floor(ms / 9000) !== st.round) {
            st.round = Math.floor(ms / 9000);
            guest(sim, st.round % 2 ? 0 : 3, st.round % 2 ? 3 : 1);
        }
    },
    ...more
});

// a little play in the building (components/floor/scenes.tsx listens for it)
const scene = (id: string, floor: number, side: "left" | "right") => window.dispatchEvent(new CustomEvent("lift-scene", { detail: { id, floor, side, demo: true } }));
const sceneDemo = (id: string, floor: number, side: "left" | "right", look: string, lengthS: number): Demo => ({
    floors: 3,
    cars: 1,
    lengthS,
    look,
    setup: sim => {
        sim.cars[0].oos = true;
    },
    tick: (sim, ms, st) => {
        if (!st.played && ms >= 500) {
            st.played = true;
            scene(id, floor, side);
        }
    }
});

const sky = (kind: string) => window.dispatchEvent(new CustomEvent("lift-ambient-demo", { detail: kind }));
// a lone guest who is already waiting (for the surprises that need one)
const waiting = (sim: Sim, from: number, to: number) => {
    spawn(sim, from, to, 1);
    const p = last(sim);
    p.arriveMs = 0;
    p.patienceMs = Math.max(p.patienceMs, 30000);
    return p;
};

export const DEMOS: { [id: string]: Demo } = {
    bulb: sceneDemo("bulb", 1, "right", "At night a lamp sputters, flares up and goes dead. Somebody brings a ladder and changes it.", 20),
    window: sceneDemo("window", 1, "right", "Somebody slides up the lower sash of the window. It stays open for a long time, until somebody else comes and closes it.", 24),
    painter: sceneDemo("painter", 0, "left", "Somebody with a bucket and a brush climbs the stairs and paints the railing red, flight after flight.", 18),
    quarrel: {
        floors: 3,
        cars: 1,
        lengthS: 24,
        look: "Two people next to each other in the queue argue by turns, then make up and go on waiting.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 1, 0);
            guest(sim, 1, 0);
            sim.passengers.forEach(p => {
                p.arriveMs = 0;
                p.patienceMs = 90000;
                p.side = "right";
                p.quarrelMs = 12000;
            });
            sim.passengers[0].quarrelRole = 0;
            sim.passengers[1].quarrelRole = 1;
        }
    },
    mop: sceneDemo("mop", 0, "left", "A cleaner mops every lobby, left and right, with the bucket on the floor beside him, then climbs the stairs to the next floor. At the top he rides down in the lift.", 75),
    plant: sceneDemo("plant", 1, "right", "Somebody brings a plant, puts it down and waters it. It stays.", 18),
    courier: {
        floors: 3,
        cars: 1,
        lengthS: 20,
        look: "A courier in a yellow cap waits for a car with a parcel in his hands.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.parcel = true;
        }
    },
    dogwalker: {
        floors: 3,
        cars: 1,
        lengthS: 20,
        look: "Somebody in a fisherman's hat waits for a car with a small dog on a leash.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.role = "dog";
        }
    },
    nightshift: {
        floors: 3,
        cars: 1,
        lengthS: 20,
        look: "A tired worker with a lamp on the forehead and a thermos waits for a car after the night shift.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 2, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.role = "night";
        }
    },
    shopper: {
        floors: 3,
        cars: 1,
        lengthS: 20,
        look: "Somebody who has just come in from the street waits for a car with a bag in each hand: the shopping goes home.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.bags = true;
        }
    },
    // ---- events (the ones that are a whole day, a whole run or the sky) ----
    ambient: {
        floors: 4,
        cars: 1,
        sky: true,
        lengthS: 24,
        look: "Something crosses the sky behind the tower now and then: a bird, a flock, a plane, a balloon. It changes nothing in the game.",
        setup: sim => {
            sim.clockH = 12;
        },
        tick: (sim, ms, st) => {
            once(st, "a", ms, 500, () => sky("bird"));
            once(st, "b", ms, 5000, () => sky("flock"));
            once(st, "c", ms, 9500, () => sky("plane"));
            once(st, "d", ms, 14000, () => sky("balloon"));
        }
    },
    curiosities: {
        floors: 4,
        cars: 1,
        sky: true,
        lengthS: 26,
        look: "The little surprises one after another: a bird, somebody on the phone, the window, a plane. None of them needs anything from you.",
        setup: sim => {
            sim.cars[0].oos = true;
            sim.clockH = 12;
        },
        tick: (sim, ms, st) => {
            once(st, "a", ms, 500, () => sky("bird"));
            once(st, "b", ms, 2500, () => {
                waiting(sim, 1, 0);
                applyCuriosity(sim, "phone");
            });
            once(st, "c", ms, 9000, () => scene("window", 2, "right"));
            once(st, "d", ms, 15000, () => sky("plane"));
        }
    },
    flow: {
        floors: 4,
        cars: 2,
        lengthS: 34,
        look: "The clock on the top floor: in the morning everybody leaves for work and the crowd heads for the lobby; in the evening they come back.",
        setup: sim => {
            sim.clockH = 7;
            guest(sim, 1, 0, 2);
            guest(sim, 2, 0, 2);
            guest(sim, 3, 0, 2);
        },
        tick: (sim, ms, st) => {
            sim.clockH = ms < 12000 ? 7 + ms / 6000 : 16 + (ms - 12000) / 6000;
            once(st, "evening", ms, 12000, () => {
                guest(sim, 0, 1, 2);
                guest(sim, 0, 2, 2);
                guest(sim, 0, 3, 2);
            });
        }
    },
    growth: {
        floors: 3,
        cars: 1,
        grow: { to: 5, atS: 5 },
        lengthS: 24,
        look: "Two more floors appear on top, and people live in them: the first guest of the new floor is already waiting.",
        setup: sim => {
            guest(sim, 0, 2);
        },
        tick: (sim, ms, st) => once(st, "new", ms, 7500, () => guest(sim, 4, 0))
    },

    // ---- people ----
    guest: {
        floors: 4,
        cars: 1,
        look: "The colour of the body is the floor they go to, the bar over the head is the patience left.",
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 3, 1);
        },
        tick: (sim, ms, st) => {
            if (Math.floor(ms / 8000) !== st.round) {
                st.round = Math.floor(ms / 8000);
                guest(sim, st.round % 2 ? 1 : 0, 3);
            }
        }
    },
    vip: {
        floors: 4,
        cars: 1,
        lengthS: 26,
        look: "The crown, and a very short patience.",
        setup: sim => {
            spawn(sim, 0, 3, 1, true);
            guest(sim, 0, 2);
        }
    },
    late: {
        floors: 4,
        cars: 1,
        look: "Somebody sprints for the car as it is about to leave. Nobody holds the doors here, so watch them miss it.",
        setup: sim => {
            guest(sim, 0, 3);
        },
        tick: (sim, ms, st) => {
            if (sim.cars[0].phase === "open" && (st.at === undefined ? ms > 1000 : ms - st.at > 7000)) {
                if (spawnLatecomer(sim)) {
                    st.at = ms;
                }
            }
        }
    },
    wheelchair: {
        floors: 4,
        cars: 1,
        lengthS: 28,
        look: "Takes two of the four places and boards slowly. The front wheel points the way he goes.",
        setup: sim => {
            spawn(sim, 0, 3, 1, false, "wheelchair");
            spawn(sim, 3, 0, 1, false, "wheelchair");
        }
    },
    stroller: {
        floors: 4,
        cars: 1,
        lengthS: 22,
        look: "A guest is already waiting. The pram pushes in front of the queue and the first in line is not amused.",
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 0, 3);
        },
        tick: (sim, ms, st) =>
            once(st, "pram", ms, 1500, () => spawn(sim, 0, 3, 1, false, "stroller"))
    },
    cart: {
        floors: 3,
        cars: 1,
        lengthS: 21,
        look: "Takes three of the four places and boards slowly.",
        setup: sim => {
            spawn(sim, 0, 2, 1, false, "cart");
            guest(sim, 0, 2, 1);
        }
    },
    kid: kidScene,
    tech: breakdownScene(),

    elder: {
        floors: 4,
        cars: 1,
        lengthS: 21,
        look: "A walking stick: slow on the doorstep, but very patient. The bar over the head runs down slowly.",
        setup: sim => {
            spawn(sim, 0, 3, 1, false, "elder");
            guest(sim, 0, 3);
        }
    },
    tour: {
        floors: 5,
        cars: 1,
        lengthS: 23,
        look: "Four people arrive together and all go to the same floor: a full car.",
        setup: sim => {
            spawnTourGroup(sim, () => 0.5);
        }
    },

    // ---- actions ----
    priority: {
        floors: 3,
        cars: 2,
        lengthS: 40,
        look: "A gold star over the floor, and the car that can be there first runs there without stopping. Only when it arrives does the skill recharge. The group that arrives later finds it waiting.",
        task:
            "Your turn: a group is about to arrive on the top floor. Right-click that floor now, so that a car is already waiting there.",
        done: sim => !!sim.priority || sim.priorityCd > 0,
        ready: (sim, st, ms) => ms >= 3000,
        hint: { floor: 2, text: "🖱 right-click this floor" },
        setup: sim => {
            sim.cars[0].pos = 0;
            sim.cars[1].pos = 0;
        },
        tick: (sim, ms, st) => once(st, "group", ms, 14000, () => guest(sim, 2, 0, 3))
    },
    cheer: {
        floors: 4,
        cars: 1,
        lengthS: 120,
        look: "The patience bar fills up, and the number next to it counts the kind words that are left.",
        task: "Your turn: the lift is busy, so the guest on floor 1 is running out of patience. Click them to cheer them up.",
        done: sim => sim.passengers.some(p => p.cheers > 0),
        ready: sim => sim.passengers.some(p => p.state === "waiting" && p.from === 1 && patienceLeft(p, sim) < 0.7),
        setup: sim => {
            sim.patienceScale = 0.5;
            guest(sim, 0, 3, 4); // the car fills up and goes upstairs...
            guest(sim, 1, 0); // ...and this one has to wait for it to come back
        },
        tick: sim => {
            // when the lobby is empty again, another try
            if (!sim.passengers.some(p => p.state !== "exiting" && p.state !== "leaving")) {
                guest(sim, 0, 3, 4);
                guest(sim, 1, 0);
            }
        }
    },
    lift: {
        floors: 4,
        cars: 1,
        lengthS: 120,
        look: "The guest dangles in the air and the lift cannot take them. Put them down and they are dizzy.",
        task: "Your turn: press a guest, drag them and let go.",
        done: (sim, st) => {
            if (sim.passengers.some(p => p.held)) {
                st.lifted = true;
            }
            return !!st.lifted;
        },
        ready: (sim, st, ms) => ms >= 2500,
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 0, 2);
        },
        tick: (sim, ms, st) => {
            if (!sim.passengers.length) {
                guest(sim, 0, 3);
            }
        }
    },

    // ---- upgrades ----
    car: {
        floors: 4,
        cars: 1,
        addCarAtS: 5,
        lengthS: 26,
        look: "One car, one crowd. Then a second shaft with its own car appears, and the two take turns.",
        setup: sim => {
            guest(sim, 0, 3, 2);
            guest(sim, 3, 0);
        },
        tick: (sim, ms, st) => {
            once(st, "more", ms, 7000, () => {
                guest(sim, 1, 3);
                guest(sim, 0, 2, 2);
            });
            once(st, "more2", ms, 14000, () => {
                guest(sim, 3, 0);
                guest(sim, 2, 0);
            });
        }
    },
    doors: upgradeScene(
        { doors: 3 },
        "The doors have a metal trim, slide faster and people board faster.",
        { cars: 1 }
    ),
    speed: upgradeScene(
        { speed: 4 },
        "The car races between the floors and brakes late: with four levels it is twice as fast.",
        { cars: 1 }
    ),
    coffee: {
        floors: 4,
        cars: 1,
        bought: { coffee: 3 },
        look: "Whoever is nearly out of patience walks to the coffee machine, drinks one (the cup is there only while drinking) and comes back calm.",
        setup: sim => {
            sim.patienceScale = 0.3;
            guest(sim, 0, 3, 3);
            guest(sim, 0, 2, 3);
        },
        tick: (sim, ms, st) => {
            if (Math.floor(ms / 14000) !== st.round) {
                st.round = Math.floor(ms / 14000);
                guest(sim, 0, 3, 3);
            }
        }
    },
    music: upgradeScene({ music: 2 }, "A speaker on the ceiling of every lobby with notes floating out."),
    sensor: upgradeScene(
        { sensor: 1 },
        "The plaque on the wall. A latecomer runs up and the riders hold the doors for them.",
        {
            tick: (sim, ms, st) => {
                if (sim.cars[0].phase === "open" && (st.at === undefined ? ms > 1000 : ms - st.at > 8000)) {
                    if (spawnLatecomer(sim)) {
                        st.at = ms;
                    }
                }
            }
        }
    ),
    indicator: upgradeScene(
        { indicator: 3 },
        "Over the doors: arrows, then the floor of the nearest car, then the time until it comes.",
        { cars: 2 }
    ),
    maintenance: breakdownScene({ maintenance: 2 }),
    parking: {
        floors: 5,
        cars: 3,
        lengthS: 20,
        bought: { parking: 1 },
        look: "A lamp per car in the lobby panel (amber moving, green parked). Idle cars wait spread over the building.",
        setup: sim => {
            guest(sim, 0, 4);
        }
    },
    express: {
        floors: 7,
        cars: 2,
        bought: { express: 2 },
        lengthS: 30,
        look: "The red car (EXPRESS) flies from the lobby to the upper floors and skips the hatched ones; the other car takes the middle floors.",
        setup: sim => {
            guest(sim, 0, 5, 2);
            guest(sim, 0, 2, 1);
        },
        tick: (sim, ms, st) => {
            once(st, "a", ms, 3000, () => guest(sim, 0, 6, 2));
            once(st, "b", ms, 4500, () => guest(sim, 0, 1, 1));
            once(st, "c", ms, 6500, () => guest(sim, 6, 0, 1));
        }
    },
    vipkey: {
        floors: 4,
        cars: 1,
        lengthS: 19,
        bought: { vipkey: 1 },
        look: "A car carrying only a VIP wears a gold EXPRESS strip and runs non-stop.",
        setup: sim => {
            spawn(sim, 0, 3, 1, true);
        }
    },

    engineer: {
        floors: 3,
        cars: 2,
        bought: { engineer: 1 },
        lengthS: 27,
        look: "A car breaks down: nobody clicks it, and the engineer comes at once by himself.",
        setup: (sim, st) => {
            sim.cars.forEach(c => (c.pos = 1));
            breakDown(sim);
            st.mem = newAutoMemory();
        },
        tick: (sim, ms, st) => {
            runAutomatics(sim, { engineer: 1 }, 264, st.mem);
            hurryEngineer(sim);
        }
    },
    dispatcher: {
        floors: 6,
        cars: 2,
        bought: { dispatcher: 1 },
        lengthS: 24,
        look: "Somebody on the top floor is about to give up: the gold star shows the car that the dispatcher has sent.",
        setup: (sim, st) => {
            st.mem = newAutoMemory();
            sim.cars.forEach(c => (c.pos = 0));
            guest(sim, 0, 1, 3);
            guest(sim, 5, 0);
            hurry(sim, 14000);
        },
        tick: (sim, ms, st) => runAutomatics(sim, { dispatcher: 1 }, 264, st.mem)
    },
    concierge: {
        floors: 4,
        cars: 1,
        bought: { concierge: 1 },
        lengthS: 40,
        look: "The concierge sees the guest waiting on the third floor, walks the stairs up to there and waves at them: the patience bar grows.",
        setup: (sim, st) => {
            st.mem = newAutoMemory();
            sim.cars[0].pos = 0;
            sim.cars[0].oos = true;
            guest(sim, 3, 0);
            hurry(sim, 10000);
        },
        tick: (sim, ms, st) => runAutomatics(sim, { concierge: 1 }, 264, st.mem)
    },

    express2: {
        floors: 8,
        cars: 3,
        bought: { express: 2, express2: 2 },
        lengthS: 45,
        look: "Two express cars: the last one serves the upper floors, the one before it the lower ones. Each has its own stops and its own bars over the doors.",
        setup: sim => {
            guest(sim, 0, 7);
            guest(sim, 0, 2);
            guest(sim, 6, 0);
            guest(sim, 3, 0);
            guest(sim, 1, 5);
        },
        tick: (sim, ms, st) => {
            if (Math.floor(ms / 7000) !== st.round) {
                st.round = Math.floor(ms / 7000);
                guest(sim, 0, st.round % 2 ? 6 : 2);
                guest(sim, st.round % 2 ? 7 : 3, 0);
            }
        }
    },

    service: {
        floors: 5,
        cars: 3,
        bought: { service: 1 },
        lengthS: 45,
        look: "The yellow car is the service lift: the wheelchair and the trolley ride only in it; ordinary guests ride in any car.",
        setup: sim => {
            spawn(sim, 0, 4, 1, false, "wheelchair");
            spawn(sim, 0, 3, 3, false, "cart");
            guest(sim, 0, 2);
            guest(sim, 0, 4);
            guest(sim, 3, 0);
        },
        tick: (sim, ms, st) => {
            if (Math.floor(ms / 9000) !== st.round) {
                st.round = Math.floor(ms / 9000);
                guest(sim, 0, st.round % 2 ? 4 : 2);
                if (st.round % 2) {
                    spawn(sim, 0, 3, 1, false, "stroller");
                }
            }
        }
    },

    // ---- events ----
    overload: {
        floors: 3,
        cars: 1,
        lengthS: 24,
        look: "Four are inside. A fifth squeezes in: the red lamp flashes in the cabin and the doors wait.",
        setup: sim => {
            guest(sim, 0, 2, 5);
        }
    },
    breakdown: breakdownScene(),
    alarm: {
        floors: 4,
        cars: 1,
        lengthS: 34,
        look: "Red lamps on every floor. The car goes down, everybody leaves by the stairs, and afterwards goes on to where they were heading.",
        setup: sim => {
            guest(sim, 3, 0);
            guest(sim, 2, 0);
            guest(sim, 0, 3, 2);
        },
        tick: (sim, ms, st) => once(st, "alarm", ms, 2000, () => startAlarm(sim, 6000))
    },
    moving: {
        floors: 5,
        cars: 2,
        lengthS: 36,
        look: "Three trolleys with furniture, all from the same floor: a car for each.",
        setup: sim => {
            runEvent(sim, "moving", () => 0.5);
        }
    },
    party: {
        floors: 5,
        cars: 2,
        lengthS: 26,
        look: "Six people in the lobby, all going to the same floor.",
        setup: sim => {
            runEvent(sim, "party", () => 0.5);
        }
    },
    delegation: {
        floors: 5,
        cars: 2,
        lengthS: 22,
        look: "Three crowns in the lobby at once, each going to a different floor.",
        setup: sim => {
            runEvent(sim, "delegation", () => 0.5);
        }
    },
    heat: {
        floors: 4,
        cars: 1,
        lengthS: 30,
        look: "The guest who arrived before the heat has a long patience bar; the ones who arrive during it have shorter bars.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 1, 3);
            runEvent(sim, "heat", () => 0.5);
            guest(sim, 2, 0);
            guest(sim, 3, 0);
        }
    },
    power: {
        floors: 4,
        cars: 1,
        lengthS: 29,
        look: "The car stops with the riders inside and they panic. If its doors are still open, they run out and take the stairs. The building goes dim. After a while it all goes on.",
        setup: sim => {
            guest(sim, 0, 3, 2);
        },
        tick: (sim, ms, st) => once(st, "power", ms, 4500, () => runEvent(sim, "power", () => 0.5))
    },
    double: {
        floors: 5,
        cars: 3,
        lengthS: 60,
        look: "Two cars go out of service at once. Both need an engineer.",
        setup: sim => {
            sim.cars.forEach(c => (c.pos = 2));
            runBreakdown(sim, true);
        }
    },
    phone: {
        floors: 3,
        cars: 1,
        lengthS: 20,
        look: "A guest who waits alone takes out the phone and looks at it.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 1, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 40000;
            p.waitedMs = 3000;
            p.phoneAt = 1;
        }
    },
    charger: {
        floors: 3,
        cars: 1,
        lengthS: 22,
        look: "A guest with a flat phone walks to the wall socket, plugs in the cable and waits there. The patience bar stands still until the guest is back.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 1, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 40000;
            p.waitedMs = 3000;
        },
        tick: (sim, ms, st) => once(st, "plug", ms, 1500, () => applyCuriosity(sim, "charger"))
    },
    railing: {
        floors: 3,
        cars: 1,
        jumper: true,
        lengthS: 20,
        look: "A fed-up guest on the first floor jumps over the stair railing, lands dizzy in the lobby and walks out.",
        setup: sim => {
            sim.cars[0].oos = true;
            guest(sim, 1, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.hopper = true;
            p.arriveMs = 0;
            p.patienceMs = 6000;
            p.waitedMs = 4500;
        }
    },
    gaveup: {
        floors: 4,
        cars: 1,
        lengthS: 25,
        look: "Out of patience: they take the stairs.",
        setup: sim => {
            sim.cars[0].pos = 0;
            guest(sim, 3, 0);
            hurry(sim, 1500);
        }
    },
    complaint: {
        floors: 4,
        cars: 1,
        lengthS: 22,
        look: "A guest on wheels cannot take the stairs: out of patience, they complain.",
        setup: sim => {
            sim.cars[0].pos = 0;
            spawn(sim, 3, 0, 1, false, "wheelchair" as Kind);
            hurry(sim, 1500);
        }
    }
};
