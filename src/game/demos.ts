import { CYCLIST_ON, MUSIC_PATIENCE, applyCuriosity, catHomeFloor, leakAt, startDrill } from "./curiosities";
import { runEvent, runAutomatics, newAutoMemory, spawnTourGroup } from "./runevents";
import {
    Sim,
    Kind,
    spawn,
    spawnLatecomer,
    breakDown,
    startAlarm,
    patienceLeft,
    restorePower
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
    /** the catalog scene has a sky of its own: birds, planes and balloons cross it */
    sky?: boolean;
    /** the scene shows the clock of the top bar (the hour matters in it) */
    clock?: boolean;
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
// the scenes of somebody who waits: the car stands still and takes nobody, without looking broken (no sign, no stripes)
const still = (sim: Sim) => {
    sim.cars[0].oos = true;
    sim.cars[0].asleep = true;
};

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
    sky: true,
    look: "The panel top left of the cabin: the kid's buttons flare up, the car stops at them, he gets off at his own floor, and the balloon slips away and floats off over the roof.",
    setup: sim => {
        spawn(sim, 0, 3, 1, false, "kid");
    },
    // getting out, the kid lets go of the balloon (in the game: now and then) and it floats sideways over the roof of the scene
    tick: (sim, ms, st) => {
        const kid = sim.passengers.find(p => p.kind === "kid" && p.state === "exiting" && !p.balloonGone);
        if (kid && !st.balloon) {
            st.balloon = true;
            kid.balloonGone = true;
            window.dispatchEvent(new CustomEvent("lift-ambient-demo", { detail: "balloon" }));
        }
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
    floors: 4,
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
// the new scenes of a lobby (components/floor/Happenings.tsx: the drill, the leak, the lost cat)
const happening = (id: string, floor: number, side: "left" | "right") => window.dispatchEvent(new CustomEvent("lift-happening", { detail: { id, floor, side, demo: true } }));
// the window is opened by a guest of the queue: one ordinary guest waits in that lobby (the car stands still), and he is the one who walks to the window and back
const windowGuest = (sim: Sim, floor: number, side: "left" | "right") => {
    still(sim);
    const p = waiting(sim, floor, floor === 0 ? 1 : 0);
    p.side = side;
    p.hopper = false;
    p.patienceMs = 150000;
};
const sceneDemo = (id: string, floor: number, side: "left" | "right", look: string, lengthS: number): Demo => ({
    floors: 4,
    cars: 1,
    lengthS,
    look,
    setup: sim => {
        // the lamp burns out at night (with the lamps on); the rest by day
        sim.clockH = id === "bulb" ? 22 : 12;
        if (id === "window") {
            windowGuest(sim, floor, side);
        }
    },
    tick: (sim, ms, st) => {
        if (!st.played && ms >= 500) {
            st.played = true;
            scene(id, floor, side);
        }
    }
});

// a lone guest who is already waiting (for the surprises that need one)
const waiting = (sim: Sim, from: number, to: number) => {
    spawn(sim, from, to, 1);
    const p = last(sim);
    p.arriveMs = 0;
    p.patienceMs = Math.max(p.patienceMs, 30000);
    return p;
};

export const DEMOS: { [id: string]: Demo } = {
    window: sceneDemo("window", 1, "right", "A guest of the line steps out to the window, slides up the lower sash and looks at the sky, then goes back to his place. Then a man in a black bowler hat comes and shuts it.", 26),
    painter: sceneDemo("painter", 0, "left", "A painter with a bucket and a brush climbs the stairs and paints the railing red, flight after flight, then rides the elevator down. The next time he comes, he paints in another color.", 34),
    quarrel: {
        floors: 4,
        cars: 1,
        lengthS: 24,
        look: "Two people next to each other in line argue by turns, then make up and go on waiting.",
        setup: sim => {
            still(sim);
            guest(sim, 1, 0);
            guest(sim, 1, 0);
            sim.passengers.forEach(p => {
                p.arriveMs = 0;
                p.patienceMs = 90000;
                p.side = "right";
                p.phoneAt = -1;
            });
            // the same as in the game: the crimson top hat and the navy knit hat, words by turns, then making up
            applyCuriosity(sim, "quarrel");
        }
    },
    joke: {
        floors: 4,
        cars: 1,
        lengthS: 26,
        look: "Two people next to each other in line: one tells a joke, the other answers, and at the end both laugh.",
        setup: sim => {
            still(sim);
            guest(sim, 1, 0);
            guest(sim, 1, 0);
            sim.passengers.forEach(p => {
                p.arriveMs = 0;
                p.patienceMs = 90000;
                p.side = "right";
                p.phoneAt = -1;
            });
            applyCuriosity(sim, "joke");
        }
    },
    chat: {
        floors: 4,
        cars: 1,
        lengthS: 18,
        look: "Two neighbors next to each other in line say hello and exchange a few ordinary words, then go on waiting.",
        setup: sim => {
            still(sim);
            guest(sim, 1, 0);
            guest(sim, 1, 0);
            sim.passengers.forEach(p => {
                p.arriveMs = 0;
                p.patienceMs = 90000;
                p.side = "right";
                p.phoneAt = -1;
            });
            applyCuriosity(sim, "chat");
        }
    },
    sniffle: {
        floors: 4,
        cars: 1,
        lengthS: 32,
        look: "The guest in the blue-gray coat sneezes, in line and in the car: whoever stands next to him answers with an indignant face and a !, and he is embarrassed for a moment.",
        setup: sim => {
            // three people at the top who go down together: the sneeze is heard in line, and again in the car
            guest(sim, 3, 0);
            guest(sim, 3, 0);
            guest(sim, 3, 0);
            sim.passengers.forEach(p => {
                p.arriveMs = 0;
                p.hopper = false;
                p.patienceMs = 90000;
                p.side = "right";
                p.phoneAt = -1;
            });
            applyCuriosity(sim, "sniffle");
        },
        // the car ride is short: in it he sneezes soon after getting in, so that it is seen
        tick: sim => {
            sim.passengers.forEach(p => {
                if (p.role === "sniffle" && p.state === "riding" && p.sneezeMs > 1500) {
                    p.sneezeMs = 1500;
                }
            });
        }
    },
    mop: sceneDemo("mop", 0, "left", "The cleaner mops three floors next to each other (here the bottom three), both lobbies of each, left and right, with the bucket on the floor beside him, leaving a pale blue wet patch and a yellow sign that go together; one man the whole way, he walks across in front of the elevator doors and climbs the stairs to the next floor. After the third floor he rides down in the elevator.", 75),
    plant: sceneDemo("plant", 1, "right", "The gardener comes with his watering can, waters the plant of this lobby (the water runs from the can, the plant perks up), then walks on to the next lobbies, up the stairs if he has to, and waters the plants there too: two to four in all.", 45),
    courier: {
        floors: 4,
        cars: 1,
        lengthS: 20,
        look: "A courier in a yellow cap waits for a car with a parcel in his hands.",
        setup: sim => {
            still(sim);
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.parcel = true;
        }
    },
    dogwalker: {
        floors: 4,
        cars: 1,
        lengthS: 30,
        look: "The dog barks and annoys whoever stands right next to its owner. A click on the dog walker calms the dog for half a minute.",
        setup: sim => {
            still(sim);
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.role = "dog";
        },
        tick: (sim, ms, st) => once(st, "next", ms, 2000, () => {
            guest(sim, 0, 3);
            const q = sim.passengers[sim.passengers.length - 1];
            q.patienceMs = 60000;
        })
    },
    headphones: {
        floors: 4,
        cars: 1,
        lengthS: 20,
        look: "No elevator comes, and still the resident in big headphones stays calm: the music makes the wait pass, the patience bar falls slowly, and even when it runs low he nods along in a good mood.",
        setup: sim => {
            still(sim);
            guest(sim, 0, 3);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.role = "music";
            p.patienceMs *= MUSIC_PATIENCE;
        }
    },
    nightshift: {
        floors: 4,
        cars: 1,
        lengthS: 20,
        look: "Late in the evening: a tired worker in a blue overall with a thermos goes down, off to the night shift.",
        setup: sim => {
            still(sim);
            guest(sim, 2, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.role = "night";
            sim.clockH = 22; // late in the evening: the lamps are on
        }
    },
    shopper: {
        floors: 4,
        cars: 1,
        lengthS: 20,
        look: "Somebody who has just come in from the street waits for a car with a bag in each hand: the shopping goes home.",
        setup: sim => {
            still(sim);
            guest(sim, 0, 2);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 60000;
            p.bags = true;
        }
    },
    // ---- events (the ones that are a whole day, a whole run or the sky) ----
    flow: {
        floors: 4,
        cars: 2,
        lengthS: 34,
        clock: true,
        look: "In the morning everybody leaves for work and the crowd heads for the lobby; in the evening they come back.",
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
        grow: { to: 5, atS: 1.5 },
        lengthS: 24,
        look: "Two more floors appear on top, and people live in them: the first resident of the new floor is already waiting.",
        setup: sim => {
            guest(sim, 0, 2);
        },
        tick: (sim, ms, st) => once(st, "new", ms, 4000, () => guest(sim, 4, 0))
    },

    // ---- people ----
    guest: {
        floors: 4,
        cars: 1,
        look: "The color of the body is the floor they go to, the bar over the head is the patience left.",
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
        lengthS: 30,
        look: "Next to an ordinary guest, the VIP (suit, red tie, briefcase) loses patience faster: his bar runs down first. Fetch him quickly: that is worth a fat tip.",
        setup: sim => {
            // both wait at the top and the car is down below: the two bars run side by side
            sim.patienceScale = 0.45;
            guest(sim, 3, 0);
            spawn(sim, 3, 0, 1, true);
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
        look: "A guest is already waiting. The stroller pushes in front of the line and the first in line is not amused.",
        setup: sim => {
            guest(sim, 0, 3);
            guest(sim, 0, 3);
        },
        tick: (sim, ms, st) =>
            once(st, "stroller", ms, 1500, () => spawn(sim, 0, 3, 1, false, "stroller"))
    },
    cart: {
        floors: 4,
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
        look: "An real estate agent and three buyers arrive together and all go to the same floor: a full car.",
        setup: sim => {
            spawnTourGroup(sim, () => 0.5);
        }
    },

    // ---- actions ----
    priority: {
        floors: 4,
        cars: 1,
        lengthS: 40,
        look: "A gold star over the floor, and the car that can be there first runs there without stopping. Only when it arrives does the skill recharge. The group that arrives later finds it waiting.",
        task:
            "Your turn: a group is about to arrive on the top floor. Right-click that floor now, so that a car is already waiting there.",
        done: sim => !!sim.priority || sim.priorityCd > 0,
        ready: (sim, st, ms) => ms >= 3000,
        hint: { floor: 3, text: "🖱 right-click this floor" },
        setup: sim => {
            sim.cars[0].pos = 0;
        },
        tick: (sim, ms, st) => once(st, "group", ms, 14000, () => guest(sim, 3, 0, 3))
    },
    cheer: {
        floors: 4,
        cars: 1,
        lengthS: 120,
        look: "The patience bar fills up, and the number next to it counts the kind words that are left.",
        task: "Your turn: the elevator is busy, so the guest on floor 1 is running out of patience. Click them to cheer them up.",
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
        look: "The guest dangles in the air and the elevator cannot take them. Put them down and they are dizzy.",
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
        addCarAtS: 1,
        lengthS: 26,
        look: "One car, one crowd. Then a second shaft with its own car appears, and the two take turns.",
        setup: sim => {
            guest(sim, 0, 3, 2);
            guest(sim, 3, 0);
        },
        tick: (sim, ms, st) => {
            once(st, "more", ms, 3000, () => {
                guest(sim, 1, 3);
                guest(sim, 0, 2, 2);
            });
            once(st, "more2", ms, 9000, () => {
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
        // five floors are enough to see it: the express takes the upper half (3 and 4), the other car the floors in between
        floors: 5,
        cars: 2,
        bought: { express: 2 },
        lengthS: 26,
        look: "The red car (EXPRESS) flies from the lobby to the upper floors and skips the hatched ones; the other car takes the floors in between.",
        setup: sim => {
            guest(sim, 0, 4, 2);
            guest(sim, 0, 1, 1);
        },
        tick: (sim, ms, st) => {
            once(st, "a", ms, 1500, () => guest(sim, 0, 3, 2));
            once(st, "b", ms, 2500, () => guest(sim, 0, 2, 1));
            once(st, "c", ms, 4000, () => guest(sim, 4, 0, 1));
        }
    },
    vipkey: {
        floors: 4,
        cars: 1,
        lengthS: 19,
        bought: { vipkey: 1 },
        look: "A car carrying only a VIP wears a gold VIP EXPRESS strip and runs non-stop.",
        setup: sim => {
            spawn(sim, 0, 3, 1, true);
        }
    },

    engineer: {
        floors: 4,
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
        look: "The concierge sees the guest waiting on the third floor, walks the stairs up to there and waves at them: the patience bar grows. Then the fire alarm goes off and he walks down the stairs with everybody else (afterwards only sometimes does he go back to what he was doing).",
        setup: (sim, st) => {
            st.mem = newAutoMemory();
            sim.cars[0].pos = 0;
            still(sim);
            guest(sim, 3, 0);
            hurry(sim, 10000);
        },
        tick: (sim, ms, st) => {
            once(st, "alarm", ms, 9500, () => startAlarm(sim, 9000));
            return runAutomatics(sim, { concierge: 1 }, 264, st.mem);
        }
    },

    service: {
        floors: 5,
        cars: 3,
        bought: { service: 1 },
        lengthS: 45,
        look: "The yellow car is the service elevator: the wheelchair and the cart ride only in it; ordinary guests ride in any car.",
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
        floors: 4,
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
        look: "The hall lamps flash red on every floor. The car goes down, everybody leaves by the stairs, and afterwards goes on to where they were heading.",
        setup: sim => {
            guest(sim, 3, 0);
            guest(sim, 2, 0);
            guest(sim, 0, 3, 2);
        },
        tick: (sim, ms, st) => once(st, "alarm", ms, 1000, () => startAlarm(sim, 6000))
    },
    moving: {
        floors: 5,
        cars: 2,
        lengthS: 36,
        look: "Three carts with furniture, all from the same floor: a car for each.",
        setup: sim => {
            runEvent(sim, "moving", () => 0.5);
        }
    },
    tenants: {
        floors: 5,
        cars: 2,
        lengthS: 30,
        look: "Two carts of furniture in the lobby, both going up to the same apartment: a car for each.",
        setup: sim => {
            runEvent(sim, "tenants", () => 0.5);
        }
    },
    party: {
        floors: 5,
        cars: 2,
        lengthS: 26,
        look: "Six party guests in the lobby, all going to the same floor.",
        setup: sim => {
            runEvent(sim, "party", () => 0.5);
        }
    },
    delegation: {
        floors: 5,
        cars: 2,
        lengthS: 22,
        look: "The owner's investors: three suits in the lobby at once, each going to a different floor.",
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
            still(sim);
            guest(sim, 1, 3);
            runEvent(sim, "heat", () => 0.5);
            guest(sim, 2, 0);
            guest(sim, 3, 0);
        }
    },
    power: {
        floors: 4,
        cars: 2,
        lengthS: 40,
        sky: true,
        look: "Late in the evening, with the lamps on: a group gets into a car and the car starts. Then the breaker slams and every lamp goes out. The car freezes between the floors, the riders shut inside scream and cry, and the guests in the lobbies keep waiting in the dark. The fuse box on the ground floor, by the stairs, pulses: the power stays off until somebody clicks it (here it is clicked for you after a while). Then the tubes flicker, the breaker slams back in, a bell rings and the lamps are lit again.",
        setup: sim => {
            sim.clockH = 22; // the lamps are on, so that it is seen when they go out
            guest(sim, 0, 3, 2); // the only trip before the cut: they get in, the car starts, and that is all
        },
        // the shortest way to the cut: the breaker goes the moment a car is really between two floors with people inside (no other rides
        // before it); 12 s is the fallback
        tick: (sim, ms, st) => {
            const between = sim.cars.some(c => {
                const f = c.pos - Math.floor(c.pos);
                return f > 0.15 && f < 0.85 && sim.passengers.some(p => p.state === "riding" && p.carId === c.id);
            });
            if (between || ms >= 12000) {
                once(st, "power", ms, 0, () => {
                    st.powerAt = ms;
                    runEvent(sim, "power", () => 0.5);
                    // the lobbies: the people who come now wait in the dark, and their patience runs down
                    guest(sim, 2, 0, 2);
                    guest(sim, 3, 0, 1);
                });
            }
            // the power stays off until the fuse box is clicked: in this card it is clicked for the player after a while (the action card fusebox
            // leaves it to the player)
            if (!st.manual && st.power && sim.powerHeld && ms >= st.powerAt + 18000) {
                restorePower(sim);
            }
        }
    },
    phone: {
        floors: 4,
        cars: 1,
        lengthS: 20,
        look: "A guest who waits alone takes out the phone and looks at it.",
        setup: sim => {
            still(sim);
            guest(sim, 1, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 40000;
            p.waitedMs = 3000;
            p.phoneAt = 1;
        }
    },
    charger: {
        floors: 4,
        cars: 1,
        lengthS: 22,
        look: "A guest with a dead phone walks to the wall outlet, plugs in the cable and waits there. The patience bar stands still until the guest is back.",
        setup: sim => {
            still(sim);
            guest(sim, 1, 0);
            const p = sim.passengers[sim.passengers.length - 1];
            p.arriveMs = 0;
            p.patienceMs = 40000;
            p.waitedMs = 3000;
            p.phoned = true; // the battery ran dead while they were on the phone
        },
        tick: (sim, ms, st) => once(st, "plug", ms, 1500, () => applyCuriosity(sim, "charger"))
    },
    gas: {
        floors: 4,
        cars: 1,
        lengthS: 30,
        look: "The guest in the olive coat rides up, and as he steps out he lets one go: a red face 😳, a green cloud behind him and the smell in the car. The next one who gets in makes a sick face 🤢.",
        setup: sim => {
            guest(sim, 0, 3);
            sim.passengers[sim.passengers.length - 1].role = "gas";
        },
        tick: (sim, ms, st) => {
            // the one on the top floor comes just after the smelly guest has left the car
            if (!st.next && sim.cars[0].stinkMs > 0) {
                st.next = true;
                guest(sim, 3, 0);
                sim.passengers[sim.passengers.length - 1].arriveMs = 0;
            }
        }
    },
    railing: {
        floors: 4,
        cars: 1,
        jumper: true,
        lengthS: 20,
        look: "A fed-up guest on the first floor jumps over the stair railing, lands dizzy in the lobby and walks out.",
        setup: sim => {
            still(sim);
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
        look: "No elevator comes. The patience bar runs out, and they take the stairs.",
        setup: sim => {
            still(sim); // no car comes: the whole point is the wait
            guest(sim, 3, 0);
            hurry(sim, 5000);
        }
    },
    complaint: {
        floors: 4,
        cars: 1,
        lengthS: 22,
        look: "No elevator comes. Somebody on wheels cannot take the stairs: the patience runs out, and they stay where they are and complain.",
        setup: sim => {
            still(sim); // no car comes: they wait, run out of patience and complain
            spawn(sim, 3, 0, 1, false, "wheelchair" as Kind);
            hurry(sim, 5000);
        }
    }
};

// the man in the bowler hat is one card with two errands: by day he shuts the window somebody opened, then the night falls, a lamp sputters
// and dies, and after a long dark wait he comes with a ladder and changes the bulb
DEMOS.bowler = {
    floors: 4,
    cars: 1,
    lengthS: 64,
    look: "The man in the bowler hat shuts the window a guest of the line opened. Then it is night: a lamp sputters, flares up and goes dead with a cracked glass, and after a long dark wait he brings a ladder and changes it.",
    setup: sim => {
        sim.clockH = 12;
        windowGuest(sim, 1, "right");
    },
    tick: (sim, ms, st) => {
        if (!st.window && ms >= 500) {
            st.window = true;
            scene("window", 1, "right");
        }
        if (!st.bulb && ms >= 26000) {
            st.bulb = true;
            sim.clockH = 22; // the lamp burns out in the evening, with the lamps on (hours.ts: 21-24)
            scene("bulb", 1, "right");
        }
    }
};

// the cards that show a scene of another card: the actions are done on the scenes
// of what they act on (the broken car, the express doors, the dog walker)
DEMOS.callengineer = DEMOS.breakdown;

// ---- the new scenes (SCENES_PLAN.md) ----------------------------------------------------------------------------------------
// the people have only their portrait in the catalog (the lab shows them in the building); their scene is the plain one of the game
const lonePart = (from: number, to: number, set: (p: Sim["passengers"][number]) => void) => (sim: Sim) => {
    still(sim);
    const p = waiting(sim, from, to);
    p.hopper = false;
    p.phoneAt = -1;
    set(p);
};
DEMOS.pizza = {
    floors: 4,
    cars: 1,
    lengthS: 20,
    look: "The pizza man waits for a car with the boxes held level; whoever waits next to him sniffs the air.",
    setup: sim => {
        lonePart(0, 3, p => (p.role = "pizza"))(sim);
        waiting(sim, 0, 2).phoneAt = -1;
    }
};
DEMOS.hands = {
    floors: 4,
    cars: 1,
    lengthS: 20,
    look: "Two of one party wait hand in hand for the same floor.",
    setup: sim => {
        still(sim);
        const a = waiting(sim, 1, 3);
        const b = waiting(sim, 1, 3);
        b.group = a.group;
        b.side = a.side;
        [a, b].forEach((p, i) => {
            p.hand = i;
            p.phoneAt = -1;
            p.hopper = false;
        });
    }
};
DEMOS.sleeper = {
    floors: 4,
    cars: 1,
    lengthS: 24,
    look: "The sleepwalker rides to a floor where he does not live, sways there and rides home again.",
    setup: sim => {
        sim.clockH = 0;
        spawn(sim, 3, 1, 1);
        const p = last(sim);
        p.role = "sleeper";
        p.sleeping = true;
        p.hopper = false;
        p.phoneAt = -1;
        p.patienceMs = 600000;
        p.back = { to: 3, ms: 4000, role: "sleeper" };
    }
};
DEMOS.cyclist = {
    floors: 4,
    cars: 1,
    lengthS: 20,
    look: "The cyclist waits for a car with his bike: it takes a second place.",
    setup: lonePart(0, 2, p => {
        p.role = "cyclist";
        p.size = 2;
    })
};
if (!CYCLIST_ON) {
    delete DEMOS.cyclist; // no card while the cyclist is switched off (curiosities.ts)
}
DEMOS.leak = {
    floors: 4,
    cars: 1,
    lengthS: 75,
    look: "It drips from the ceiling of the first floor; then the plumber walks in from the street, takes the stairs up, puts a bucket under the drops, fixes the pipe upstairs and rides down.",
    setup: sim => {
        sim.clockH = 12;
        leakAt(sim, 1);
    },
    tick: (sim, ms, st) => {
        once(st, "leak", ms, 500, () => happening("leak", 1, "left"));
        sim.passengers.forEach(p => {
            if (p.role === "plumber" && (p.state === "leaving" || p.state === "stairs") && p.from === 1) {
                once(st, "bucket", ms, 0, () => happening("bucket", 1, "left"));
            }
            if (p.role === "plumberback") {
                once(st, "fix", ms, 0, () => happening("leakfix", 1, "left"));
            }
        });
    }
};
// the line of one lobby, and the neighbor who drills behind its far wall
const drillDemo = (look: string): Demo => ({
    floors: 4,
    cars: 1,
    lengthS: 26,
    look,
    setup: sim => {
        still(sim);
        for (let i = 0; i < 3; i++) {
            const p = waiting(sim, 1, 0);
            p.side = "right";
            p.phoneAt = -1;
            p.hopper = false;
            p.patienceMs = 90000;
        }
    },
    tick: (sim, ms, st) =>
        once(st, "drill", ms, 1500, () => {
            startDrill(sim, 1, "right");
            happening("drill", 1, "right");
        })
});
DEMOS.drill = drillDemo("The wall at the far end of the lobby shakes, dust falls, the tip of the drill pokes through once and a hole is left. The line of this lobby covers its ears and loses patience; the other lobbies hear nothing.");
DEMOS.knock = {
    ...drillDemo("While the neighbor drills, a click on the shaking wall is a knock: \"Sorry!\" from behind it, and the drilling stops at once."),
    task: "Your turn: click the shaking wall on the first floor.",
    hint: { floor: 1, text: "Click the shaking wall" },
    done: (sim, st) => !!st.knocked
};
DEMOS.cat = {
    floors: 4,
    cars: 1,
    lengthS: 60,
    look: "The lost cat in three episodes: it runs past a line and up the stairs; the lady calls \"Kitty, kitty...\" and pins a LOST CAT note; a neighbor brings it home in the elevator, the note comes down and a heart goes up.",
    setup: sim => {
        still(sim);
        const p = waiting(sim, 0, 3);
        p.phoneAt = -1;
        p.hopper = false;
        p.patienceMs = 90000;
    },
    tick: (sim, ms, st) => {
        const home = catHomeFloor(sim.floors);
        once(st, "run", ms, 800, () => happening("catrun", 0, "left"));
        once(st, "search", ms, 7000, () => happening("catsearch", home, "left"));
        once(st, "home", ms, 22000, () => {
            sim.cars[0].oos = false;
            sim.cars[0].asleep = false;
            spawn(sim, 0, home, 1);
            const c = last(sim);
            c.pet = "cat";
            c.hopper = false;
            c.phoneAt = -1;
        });
        sim.passengers.forEach(p => {
            if (p.pet === "cat" && p.state === "exiting") {
                once(st, "heart", ms, 0, () => happening("cathome", p.to, p.side));
            }
        });
    }
};
// the action card of the fuse box is played by the player: the power goes, the scene stops, and it goes on when the fuse box has been clicked
DEMOS.fusebox = {
    ...DEMOS.power,
    look: "A power cut does not end by itself: the cars stand still and the building stays dark until you click the fuse box, the gray box with the yellow high-voltage sign high on the wall by the stairs of the ground floor. While the power is off it pulses and says so.",
    setup: (sim, st) => {
        st.manual = true; // nobody clicks it for the player here
        DEMOS.power.setup(sim, st);
    },
    task: "Your turn: click the fuse box on the ground floor, by the stairs.",
    hint: { floor: 0, text: "Click the fuse box" },
    done: (sim, st) => !!st.power && !sim.powerHeld,
    ready: (sim, st, ms) => !!st.power && ms >= (st.powerAt || 0) + 2500,
    lengthS: 40
};
DEMOS.expressstop = DEMOS.express;
// the action card is played as the game plays it: the dog barks, the scene stops, and it goes on when the player has hushed the dog
DEMOS.calmdog = {
    ...DEMOS.dogwalker,
    look: "The dog barks and annoys whoever stands next to its owner. A click on the dog walker hushes the dog (🤫, no barking for half a minute); the owner's patience does not change.",
    task: "Your turn: click the dog walker to hush the dog.",
    hint: { floor: 0, text: "Click the dog walker" },
    done: sim => sim.passengers.some(p => p.role === "dog" && p.calmMs > 0),
    ready: (sim, st, ms) => ms >= 3500,
    lengthS: 40
};
