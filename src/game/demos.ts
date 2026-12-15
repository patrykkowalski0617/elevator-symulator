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
    floors: 5,
    cars: 1,
    look: "The panel top left of the cabin: the kid's buttons flare up, the car stops at them, he gets off at his own floor.",
    setup: sim => {
        spawn(sim, 0, 4, 1, false, "kid");
    }
};

const breakdownScene = (bought?: { [k: string]: number }): Demo => ({
    floors: 4,
    cars: 2,
    bought,
    lengthS: 60,
    look: "The sign and the bar over the broken car show where the repair is. When it runs again the engineer rides it down, non-stop.",
    task: "Your turn: click the broken car (the striped one) to call the engineer.",
    done: sim => sim.cars.some(c => c.oos && c.called),
    ready: (sim, st, ms) => ms >= 2500,
    setup: (sim, st) => {
        sim.cars.forEach(c => (c.pos = 2));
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

export const DEMOS: { [id: string]: Demo } = {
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
            if (sim.cars[0].phase === "open" && ms - (st.at || 0) > 7000) {
                if (spawnLatecomer(sim)) {
                    st.at = ms;
                }
            }
        }
    },
    wheelchair: {
        floors: 4,
        cars: 1,
        look: "Takes two of the four places and boards slowly. The front wheel points the way he goes.",
        setup: sim => {
            spawn(sim, 0, 3, 1, false, "wheelchair");
            spawn(sim, 3, 0, 1, false, "wheelchair");
        }
    },
    stroller: {
        floors: 4,
        cars: 1,
        look: "A guest is already waiting. The pram pushes in front of the queue and the first in line is not amused.",
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 0, 3);
        },
        tick: (sim, ms, st) =>
            once(st, "pram", ms, 1500, () => spawn(sim, 0, 3, 1, false, "stroller"))
    },
    cart: {
        floors: 4,
        cars: 1,
        look: "Takes three of the four places and boards slowly.",
        setup: sim => {
            spawn(sim, 0, 3, 1, false, "cart");
            guest(sim, 0, 3, 2);
        }
    },
    kid: kidScene,
    tech: breakdownScene(),

    // ---- actions ----
    hold: {
        floors: 4,
        cars: 1,
        lengthS: 120,
        look: "The shaft glows while its doors are held.",
        hint: { shaft: true, text: "🖱 click the shaft" },
        task: "Your turn: when somebody sprints for the car, click the shaft (the car) to hold its doors.",
        done: (sim, st) => sim.cars[0].hold > 0,
        // the runner has to be seen sprinting before the scene stops
        ready: (sim, st, ms) => {
            const runner = sim.passengers.find(p => p.late && p.state === "waiting" && p.arriveMs > 150);
            if (!runner || sim.cars[0].phase !== "open") {
                st.seen = undefined;
                return false;
            }
            if (st.seen === undefined) {
                st.seen = ms;
            }
            return ms - st.seen >= 500;
        },
        setup: sim => {
            guest(sim, 0, 3);
        },
        tick: (sim, ms, st) => {
            if (sim.cars[0].phase === "open" && ms - (st.at || 0) > 8000) {
                if (spawnLatecomer(sim)) {
                    st.at = ms;
                }
            }
        }
    },
    priority: {
        floors: 5,
        cars: 2,
        lengthS: 40,
        look: "A gold star over the floor, and the car that can be there first runs there without stopping. Only when it arrives does the skill recharge. The group that arrives later finds it waiting.",
        task:
            "Your turn: a group is about to arrive on the top floor. Right-click that floor now, so that a car is already waiting there.",
        done: sim => !!sim.priority || sim.priorityCd > 0,
        ready: (sim, st, ms) => ms >= 3000,
        hint: { floor: 4, text: "🖱 right-click this floor" },
        setup: sim => {
            sim.cars[0].pos = 0;
            sim.cars[1].pos = 0;
        },
        tick: (sim, ms, st) => once(st, "group", ms, 14000, () => guest(sim, 4, 0, 3))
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
    panel: kidScene,

    // ---- upgrades ----
    car: {
        floors: 4,
        cars: 2,
        look: "A second shaft with its own car.",
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 3, 0);
        },
        tick: (sim, ms, st) => {
            if (Math.floor(ms / 6000) !== st.round) {
                st.round = Math.floor(ms / 6000);
                guest(sim, st.round % 2 ? 0 : 2, st.round % 2 ? 3 : 0);
            }
        }
    },
    doors: upgradeScene(
        { doors: 3 },
        "The doors have a metal trim, slide faster and people board faster.",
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
                if (sim.cars[0].phase === "open" && ms - (st.at || 0) > 8000) {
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
            once(st, "a", ms, 6000, () => guest(sim, 0, 6, 2));
            once(st, "b", ms, 9000, () => guest(sim, 0, 1, 1));
            once(st, "c", ms, 13000, () => guest(sim, 6, 0, 1));
        }
    },
    vipkey: {
        floors: 4,
        cars: 1,
        bought: { vipkey: 1 },
        look: "A car carrying only a VIP wears a gold EXPRESS strip and runs non-stop.",
        setup: sim => {
            spawn(sim, 0, 3, 1, true);
        }
    },

    // ---- events ----
    overload: {
        floors: 4,
        cars: 1,
        look: "Four are inside. A fifth squeezes in: the red lamp flashes in the cabin and the doors wait.",
        setup: sim => {
            guest(sim, 0, 3, 5);
        }
    },
    breakdown: breakdownScene(),
    alarm: {
        floors: 4,
        cars: 1,
        lengthS: 40,
        look: "Red lamps on every floor. The car goes down, everybody leaves by the stairs, and afterwards goes on to where they were heading.",
        setup: sim => {
            guest(sim, 3, 0);
            guest(sim, 2, 0);
            guest(sim, 0, 3, 2);
        },
        tick: (sim, ms, st) => once(st, "alarm", ms, 2500, () => startAlarm(sim, 9000))
    },
    gaveup: {
        floors: 4,
        cars: 1,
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
        look: "A guest on wheels cannot take the stairs: out of patience, they complain.",
        setup: sim => {
            sim.cars[0].pos = 0;
            spawn(sim, 3, 0, 1, false, "wheelchair" as Kind);
            hurry(sim, 1500);
        }
    }
};
