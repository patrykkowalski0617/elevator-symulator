/**
 * Elevator simulation engine.
 *
 * Pure, framework-free and deterministic: the whole building (cars, doors,
 * passengers, hall calls) lives in one state object that is advanced by
 * `step(state, dtMs)`. React only renders a snapshot of that state.
 *
 * Life of a passenger:
 *   waiting  -> presses a hall button (call), a car gets assigned
 *   boarding -> walks into the car while its doors are open
 *   riding   -> rides to the destination floor
 *   exiting  -> leaves the car on the destination floor (walks away)
 *   (removed)
 *
 * Life of a car:
 *   idle -> moving -> opening -> open (passengers leave, then enter)
 *        -> closing -> idle / moving ...
 */

import { isChat, jokeStage } from "../game/jokes";
import { quarrelStage } from "../game/quarrels";

export const CAR_CAPACITY = 4;
export const MAX_WAITING_PER_FLOOR = 8;

export const MAX_SPEED = 2.2; // floors / s
export const ACCELERATION = 2.0; // floors / s^2
export const DOOR_OPEN_MS = 1200;
export const DOOR_CLOSE_MS = 1200;
export const ACTION_GAP_MS = 380; // pause between two people leaving / entering
export const MIN_DWELL_MS = 1000; // doors stay open this long after the last action
export const BOARD_MS = 600; // time a passenger needs to walk into the car
export const EXIT_MS = 5000; // walk from the car to the edge of the building
export const TEASE_FADE_MS = 6000; // one point of annoyance fades in 6 s
export const MAX_HELD_MS = 8000;
export const STORM_OFF_TEASE = 9; // so annoyed that they leave
/** which floors have a coffee corner at this upgrade level */
export const coffeeAt = (level: number, floor: number): boolean =>
    level >= 3 || (level === 2 && floor % 3 === 0) || (level >= 1 && floor === 0);

// a coffee break: walk to the machine, drink, walk back
export const COFFEE_WALK_MS = 2600;
export const COFFEE_DRINK_MS = 4000;
export const COFFEE_BACK_MS = 2600;
// the dog of the dog walker barks while he waits: only the people standing right next to him in line lose patience faster
// (this much extra waiting per second); a click on the dog walker calms the dog for a while
/** the latecomer is in such a hurry that his patience is a fraction of the usual (a story-reason for a quick dent in the bar) */
export const LATE_PATIENCE = 0.4;
/** the old man who says "no rush": the people next to him in line are forgiven this share of their patience (the game picks the moment: a bar that is too low) */
export const NO_RUSH_SHARE = 0.45;
export const NO_RUSH_MAX = 4;
export const DOG_ANNOY = 0.4;
/** the bark that sends the neighbors to the stairs: how often, how many at most, and how many people must stay in line (the game chooses by the size
 *  of the crowd: only a crowd is thinned). The ones who leave have given up: it costs satisfaction */
export const DOG_SCARE_MS = 6000;
export const DOG_SCARE_MAX = 2;
export const DOG_SCARE_STAY = 3;
export const DOG_CALM_MS = 30000;
export const COFFEE_MS = COFFEE_WALK_MS + COFFEE_DRINK_MS + COFFEE_BACK_MS;
// charging the phone at the wall outlet: the same walk there and back, but a longer stay (the waiting time stands still meanwhile)
export const CHARGE_STAY_MS = 9000;
export const CHARGE_MS = COFFEE_WALK_MS + CHARGE_STAY_MS + COFFEE_BACK_MS;

/**
 * One coffee machine per floor, one person at a time: it is free when nobody
 * is walking to it or drinking, and the most fed-up person in line goes first.
 */
const coffeeFree = (sim: Sim, p: Passenger): boolean => {
    const mine = patienceLeft(p, sim);
    return !sim.passengers.some(q => {
        if (q === p || q.state !== "waiting" || q.from !== p.from) {
            return false;
        }
        const phase = coffeePhase(q);
        if (phase === "walk" || phase === "drink") {
            return true; // the machine is taken
        }
        return (
            q.arriveMs <= 0 &&
            q.coffeeMs <= 0 &&
            !q.coffeed &&
            patienceLeft(q, sim) < Math.min(0.4, mine)
        );
    });
};

/** where somebody is in a coffee break */
export const coffeePhase = (p: { coffeeMs: number; charging?: boolean }): "walk" | "drink" | "back" | null => {
    if (p.coffeeMs <= 0) {
        return null;
    }
    const gone = (p.charging ? CHARGE_MS : COFFEE_MS) - p.coffeeMs;
    return gone < COFFEE_WALK_MS ? "walk" : gone < COFFEE_WALK_MS + (p.charging ? CHARGE_STAY_MS : COFFEE_DRINK_MS) ? "drink" : "back";
};

export const PRIORITY_MS = 60000; // the longest a priority call waits to be carried out
export const PRIORITY_CD_MS = 12000; // before you may send another car
export const STINK_MS = 9000; // how long the smell of the smelly guest stays in the car
export const TOOT_MS = 2600; // how long he stands there with that face
export const STINK_FACE_MS = 3500; // how long somebody who has just got in makes a face
/** How long the engineer waits for an elevator in the lobby before he takes the stairs: about twice the average wait of a guest (8 s), a little more for the
 *  high floors (the stairs are long, an elevator is worth waiting for longer). The broken car loses money for every second he is not there. */
export const techWaitMs = (floor: number): number => 15000 + 1000 * Math.min(8, Math.max(0, floor - 6));
export const REPAIR_WALK_MS = 3000; // the engineer walks from the stairs to the elevator before he works
export const REGROUP_MS = 7000; // after an alarm the cars serve the lobby crowd first
export const ARRIVE_MS = 1800; // walking in from outside: cannot call a car yet
export const JUMP_MS = 900; // the jump over the railing, at the end of the walk to the stairs
export const SNEEZE_FX_MS = 3200; // a sneeze: the sneeze itself (the first second), then the embarrassment
export const SNEEZE_REACT_MS = 2200; // how long the others show what they think of it
export const LEAVE_MS = 1800; // walk to the stairs after losing patience...
export const LEAVE_FAR_MS = 4200; // ...from the far side of the building
export const STAIRS_UP_SPEED = 0.28; // floors / s on foot
export const STAIRS_DOWN_SPEED = 0.38;
export const PATIENCE_BASE_MS = 22000;
export const PATIENCE_PER_FLOOR_MS = 8500; // the further away, the longer they wait
// An elevator needs about 5 s of doors and boarding, a flight of stairs 3 s: for
// one or two floors nobody waits long, they simply walk.
export const shortHop = (floors: number) => (floors <= 1 ? 0.55 : floors === 2 ? 0.75 : 1);

export const HOLD_MS = 6000; // how long a held door stays open
export const HOLD_COOLDOWN_MS = 9000;

export const MAX_CHEERS = 2; // kind words one person accepts
export const CHEER_BONUS_MS = 7000; // at least this much waiting is forgiven
export const CHEER_BONUS_SHARE = 0.3; // ...or this share of their patience
export const CHEER_TEASE_LIMIT = 1.2; // somebody this annoyed is not cheered up

const EPS = 1e-4;

/** how long somebody has waited as far as their patience is concerned */
// the phone: how long, and how much of the waiting time it forgives
export const PHONE_MS = 14000;
export const PHONE_SOOTHE = 0.55;

const effectiveWait = (p: Passenger) => Math.max(0, p.waitedMs - p.soothedMs);

export type Direction = "up" | "down";
export type Side = "left" | "right";
export type CarPhase = "idle" | "moving" | "opening" | "open" | "closing";
export type PassengerState =
    | "waiting"
    | "boarding"
    | "riding"
    | "exiting"
    | "leaving" // lost patience, on the way to the stairs
    | "repairing" // the engineer works at an elevator
    | "outside" // evacuated in an alarm: waits outside, comes back afterwards
    | "stairs"; // climbing / descending on foot

/** who is waiting: some people take more room or behave differently */
export type Kind = "person" | "wheelchair" | "stroller" | "cart" | "kid" | "tech" | "elder" | "santa";

/** how much room somebody takes in a cabin (a cabin holds CAR_CAPACITY) */
export const SIZE_OF: { [k in Kind]: number } = {
    person: 1,
    kid: 1,
    wheelchair: 2,
    stroller: 2,
    cart: 3,
    elder: 1, // slow on the doorstep, but patient
    santa: 2, // Santa Claus (December only) and his sack: two places, like a wheelchair
    tech: 1 // the engineer who repairs an elevator
};

export interface Passenger {
    id: number;
    kind: Kind;
    size: number; // places taken in a cabin
    complained: boolean; // a person who cannot take the stairs ran out of patience
    pushed: boolean; // already tried to squeeze into a full car
    eager?: boolean; // (the test lab) certain to try to squeeze into a full car: in the game it is a chance of one in two per person
    pushyMs: number; // how long "just one more!" shows
    fixCar: number; // the engineer: the car to repair (-1: none)
    evac: boolean; // sent out by a fire alarm
    phoneAt: number; // waiting time (ms) at which this person takes out the phone (-1: never)
    phoneMs: number; // time left on the phone: while it lasts the waiting counts less
    hopper: boolean; // the kind who, when fed up on the first floor, jumps over the stair railing to the lobby
    hop?: boolean; // is doing it now
    stunt?: boolean; // the jumper of a little surprise: jumps for fun, not because he is fed up (it costs the player nothing)
    balloonGone?: boolean; // a kid whose balloon has flown away (it rises into the sky)
    kidClicks?: number; // hidden: clicks on a kid (not on the screen); the sixth one makes him let go of the balloon
    balloonDue?: boolean; // the sixth click: the balloon slips away on the next beat (useHeartbeat)
    paint: boolean; // the painter of the stair railings, on his way down in the elevator (only for the eyes)
    quarrelMs: number; // time left of an argument with the person next to them in line (0: none)
    quarrelRole: number; // 0 or 1: who speaks first
    quarrelIdx: number; // which quarrel it is (game/quarrels.ts)
    jokeMs: number; // time left of a joke told to the person next to them in line (0: none)
    jokeTotal: number; // how long the whole joke takes (the lines, then the laughter)
    jokeIdx: number; // which joke, or past the jokes which ordinary talk (game/jokes.ts)
    jokeRole: number; // 0 tells it (the even lines), 1 listens (the odd lines)
    sneezeMs: number; // the sniffler: time until the next sneeze
    scareMs: number; // the dog: time until the next bark that sends the people next to it to the stairs
    sneezeFx: number; // the sniffler: time left of the sneeze and the embarrassment after it
    quarrelled: boolean; // has had an argument: wears a flat cap for the rest of the visit (so the player knows who it was)
    cleaner: boolean; // the cleaner, on his way down in the elevator after the last floor (only for the eyes)
    calmMs: number; // the dog walker's dog is calmed by a click: no barking for this long
    role: string; // a guest with a look of its own: "gas" (lets one go as he leaves the elevator), "dog" (the dog walker), "night" (the night shift), "inspector" (the man in the bowler hat), "tour"/"tourlead" (a apartment showing), "music" (big headphones, more patience)
    party: boolean; // a guest of the house-warming: a party hat and a bow tie (only for the eyes)
    parcel: boolean; // a courier with a parcel in both hands (only for the eyes)
    bags: boolean; // comes back from the shop with a bag in each hand (only for the eyes)
    phoned: boolean; // has already looked at the phone while waiting
    fleeCar?: number; // the car they ran out of (to draw the run from its door to the stairs)
    fleePlace?: number; // and where they stood in it
    fled?: boolean; // ran out of a stuck car during a power cut and takes the stairs
    dest: number; // where they were going before the alarm
    from: number;
    to: number;
    state: PassengerState;
    carId: number | null;
    place: number | null; // where in the cabin they stand (in places, may be fractional)
    slot: number | null; // the first of the places they hold, for the room left
    ord: number; // the order in the cabin from left to right: a newcomer stands at an end (in front), the others make room towards the middle
    timer: number;
    waitedMs: number;
    soothedMs: number; // waiting time forgiven by kind words
    coffeeMs: number; // time left of a coffee break in the lobby
    coffeed: boolean; // has already had a coffee here
    charging: boolean; // the break is not a coffee but charging the phone at the wall outlet (a surprise): no soothing at the end
    arriveMs: number; // still walking in to the line, so not waiting yet
    late: boolean; // a latecomer sprinting for a car that is about to leave
    patienceMs: number; // how long this person is willing to wait for a car
    rideMs: number; // time spent inside a car
    group: number; // people created together know each other
    snubs: number; // times a car opened but left without taking this person
    reactMs: number; // how long the reaction to the last snub is still visible
    side: Side; // which side of the shafts this person waits on
    exitSide: Side; // and which way they walk off after leaving the car
    viaStairs: boolean; // took the stairs instead of the elevator
    vip: boolean; // an important guest: big reward, short patience
    cheers: number; // times the user has cheered this person up
    stairPos: number; // position on the stairs, in floors (fractional)
    stairFloors: number; // floors covered on foot so far
    // --- teasing by the user ---
    held: boolean; // picked up by the user right now
    heldMs: number;
    tease: number; // accumulated annoyance, fades away with time
    pokes: number; // how many times this person was bothered
    pokeMood: Mood | null; // reaction to the latest poke
    pokeMs: number; // how long that reaction stays visible
    // --- the characters of the new surprises (SCENES_PLAN.md): all optional, an ordinary guest has none of them ---
    back?: { to: number; ms: number; role: string }; // an errand: gets out here, and after `ms` comes back (on this floor) and rides to `to` (the pizza, the sleepwalker, the plumber)
    sleeping?: boolean; // the sleepwalker, asleep: never runs out of patience, never counts for the score; a click or a lift wakes him
    climb?: boolean; // the plumber: once he has walked in from the street he takes the stairs to the leak
    swayCar?: number; // the sleepwalker: the car he stepped out of onto the wrong floor, and his place in it
    swayPlace?: number;
    swayMs?: number; // the sleepwalker stands swaying on the wrong floor: he does not call the car yet
    hand?: number; // holding hands with the other one of the same group (0 or 1): they come in together and go to one floor together
    noticed?: number; // the id of the character this person has already reacted to (the sleepwalker, the pizza): one reaction each
    pet?: string; // "cat": the lost cat walks at the feet of this guest (and rides with him); "catarms": the cat lady carries her cat
    yawnMs?: number; // Bedtime only (game/bedtime.ts): time left of a yawn; below zero: how long ago it ended
    yawnNo?: number; // Bedtime only: which of the recorded yawns it is (sound.ts, pickYawn)
    yawnInMs?: number; // Bedtime only: he has caught a yawn and yawns in this many ms
    upTo?: number; // the plumber: from the floor of the leak he climbs the stairs to this floor (the flat above it), and works there
}

/** the characters who are at work or asleep, not guests: they are never counted (no delivery, no give-up) */
export const offScore = (p: { kind: string; role: string; sleeping?: boolean }): boolean => p.kind === "tech" || p.role === "plumber" || p.role === "mopup" || p.role === "sleeper" || p.role.indexOf("egg") === 0;

/** a waiting guest who comes back later: see Sim.later */
export interface LaterGuest {
    at: number; // sim.time (ms) when he walks in
    from: number;
    to: number;
    role: string;
    side: Side;
    upTo?: number; // the plumber: the flat above the leak, where he climbs from the floor of the leak
    workMs?: number; // the plumber: how long he works up there before he comes back down
}

export interface Car {
    id: number;
    pos: number; // in floors, 0 = ground floor, fractional while moving
    vel: number; // floors / s, always >= 0
    dir: Direction | null;
    phase: CarPhase;
    timer: number;
    actionCd: number;
    dwell: number;
    hold: number; // the user holds the doors open: ms left
    holdCd: number; // ms until the doors can be held again
    buzz: number; // overload buzzer: ms left
    oos: boolean; // out of service (maintenance)
    asleep?: boolean; // a catalog scene: the car stands still and answers nobody (with oos), but it is not broken and does not look it
    extra: number[]; // buttons a kid has pressed: stops to make whoever is inside
    called: boolean; // the manager has called the engineer (a click on the broken car)
    svcTotal: number; // how long the engineer takes to arrive, once called
    svcMs: number; // ms until the engineer is sent, counted once the car is empty
    tech: boolean; // the engineer has been sent
    failMs: number; // how long it has been out of service
    stinkMs: number; // the smell a guest has left in the car: whoever gets in now makes a face (0 = fresh air)
    homeRun: number; // the engineer (id) who has just repaired it and rides it down: 0 = none
}

/** what happened, for the game to score (only recorded when sim.collect) */
export type SimEvent =
    | { kind: "delivered"; time: number; id: number; waitedMs: number; rideMs: number; vip: boolean }
    | { kind: "gaveup"; time: number; id: number; vip: boolean; angry: boolean; floors: number; hop?: boolean; stunt?: boolean }
    | { kind: "complaint"; time: number; id: number }
    | { kind: "callout"; time: number; id: number }; // the engineer was called out: a one-off fee (a maintenance contract covers it)

/** upgrades bought in the game */
export interface Perks {
    boardScale: number; // < 1: people get in and out faster
    patience: number; // > 1: people wait longer
    calm: number; // < 1: missed cars and teasing weigh less
    holdMs: number;
    holdCooldownMs: number;
    prioCdMs: number; // the wait before you may send another car
    express2: number; // the second express car: 0 = none, 2 = faster
    service: number; // the service elevator: 0 = none, 1 = one car takes only guests who need room
    sensor: boolean; // doors wait for people who are still walking in
    indicator: number; // hall indicators 0-3: people wait calmer once a car is coming
    coffee: number; // lobby coffee corners 0-3: where they are, fed-up people get a coffee
    parking: boolean; // idle cars wait spread over the building, not where they stopped
    vipKey: boolean; // a car with a VIP inside runs non-stop; VIP calls come first
    maintenance: number; // 0-2: breakdowns are rarer and shorter
    express: number; // 0-2: one car serves only the lobby and the upper zone (2: and runs faster)
    speed: number; // 0-4: every car drives and brakes faster
}

export const DEFAULT_PERKS: Perks = {
    boardScale: 1,
    patience: 1,
    calm: 1,
    holdMs: HOLD_MS,
    holdCooldownMs: HOLD_COOLDOWN_MS,
    prioCdMs: PRIORITY_CD_MS,
    express2: 0,
    service: 0,
    sensor: false,
    indicator: 0,
    coffee: 0,
    parking: false,
    vipKey: false,
    maintenance: 0,
    express: 0,
    speed: 0
};

export interface Sim {
    egg?: import("../game/easteregg").EggState; // the easter egg is being played (game/easteregg.ts): nobody else comes in, its car is its own
    eggDrill?: { floor: number; side: Side }; // the easter egg is over and asks for the drill (the heartbeat starts it)
    floors: number;
    time: number;
    nextId: number;
    cars: Car[];
    passengers: Passenger[];
    // hall calls: "floor:direction" -> id of the car that will serve it
    assign: { [key: string]: number };
    gaveUp: number; // how many people took the stairs instead
    perks: Perks;
    patienceScale: number; // level difficulty: < 1 means grumpier people
    collect: boolean; // record events in `log`
    log: SimEvent[];
    alarmMs: number; // fire alarm: all cars go down, everybody leaves
    powerMs: number; // power cut: the cars stand still where they are (people inside are stuck)
    powerHeld: boolean; // the breaker stays out until the player resets it at the fuse box (restorePower): the cut does not end by itself
    heatMs: number; // heat wave: the people who arrive now are less patient
    dispatchMs: number; // the dispatcher has just sent a car (the lamp in the lobby)
    // the concierge picks the busiest floor, walks the stairs to it, cheers up a few guests, then picks the next
    concierge: { pos: number; dir: number; waveMs: number; last: number; target: number; left: number; evac?: boolean; back?: number; backLeft?: number } | null;
    priority: { floor: number; ms: number; car: number } | null; // the player has sent a car to this floor
    priorityCd: number; // before the next priority call: counted down once the last one has been carried out
    regroupMs: number; // after the alarm: cars wait in the lobby for the crowd that comes back
    expressId: number; // the express car (-1: none yet)
    express2Id: number; // the second express car (-1: none yet)
    serviceId: number; // the service elevator (-1: none yet): it takes only people who need room (wheels, carts, strollers)
    expressSet2: number[] | null; // its stops (null: the default, the lower half)
    calmMs: number; // after a repair nothing breaks for a while
    clockH: number; // the hour of the day in the game (-1: no clock, e.g. the sandbox)
    timeS: number; // seconds of play since the start of the run (-1: no clock): the weather of the sky is a plan over this time
    expressSet: number[] | null; // the floors (above the lobby) where the express car stops; null: the default, the upper half
    later?: LaterGuest[]; // the people who are out on an errand and will come back (the pizza man after the delivery, the sleepwalker, the plumber)
    leak?: { floor: number; workMs: number }; // a pipe still drips: the plumber is owed until he has fixed it (plumberback)
    drill?: { floor: number; side: Side; ms: number; share: number; total: number }; // the neighbor drilling behind the wall of one lobby: its line loses `share` of the patience over `total` ms
}

export const createSim = (floors: number, numberOfCars: number): Sim => ({
    floors,
    time: 0,
    nextId: 1,
    cars: Array.from({ length: numberOfCars }, (_, id) => ({
        id,
        pos: 0,
        vel: 0,
        dir: null,
        phase: "idle" as CarPhase,
        timer: 0,
        actionCd: 0,
        dwell: 0,
        hold: 0,
        holdCd: 0,
        buzz: 0,
        oos: false,
        extra: [],
        called: false,
        svcTotal: 1,
        svcMs: 0,
        tech: false,
        failMs: 0,
        stinkMs: 0,
        homeRun: 0
    })),
    passengers: [],
    assign: {},
    gaveUp: 0,
    perks: { ...DEFAULT_PERKS },
    patienceScale: 1,
    collect: false,
    log: [],
    alarmMs: 0,
    powerMs: 0,
    powerHeld: false,
    heatMs: 0,
    dispatchMs: 0,
    concierge: null,
    regroupMs: 0,
    priority: null,
    priorityCd: 0,
    expressId: -1,
    express2Id: -1,
    serviceId: -1,
    expressSet2: null,
    expressSet: null,
    clockH: -1,
    timeS: -1,
    calmMs: 0
});

// reproducible "coin toss" so people are spread over both sides
const coin = (n: number, salt: number): boolean =>
    ((Math.imul(n + salt, 2654435761) >>> 16) & 1) === 1;

// a reproducible number in [0, 1), well mixed (the neighbors differ a lot)
const hash01 = (n: number): number => {
    let h = n | 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 8) / 16777216;
};

const dirOf = (p: { from: number; to: number }): Direction =>
    p.to > p.from ? "up" : "down";

const callKey = (floor: number, dir: Direction) => `${floor}:${dir}`;

const parseKey = (key: string) => {
    const [floor, dir] = key.split(":");
    return { floor: Number(floor), dir: dir as Direction };
};

// ---- express car ---------------------------------------------------------
// One car (the last one, when the upgrade is bought) does not stop on every
// floor: only in the lobby and from the hub upwards. The cars below the hub
// are left to the others.
export const EXPRESS_SPEED = 1.5; // level 2: faster than the others

/** the stops of a new express car: the upper half of the building (the second one: the lower half and a bit more) */
export const defaultExpressStops = (floors: number, line = 1): number[] => {
    const out: number[] = [];
    const mid = Math.ceil((floors - 1) / 2);
    if (line === 2) {
        for (let f = 1; f <= Math.min(floors - 1, mid + 1); f++) {
            out.push(f);
        }
        return out;
    }
    for (let f = Math.max(2, mid); f < floors; f++) {
        out.push(f);
    }
    return out;
};

/** the express car (line 1) or the second one (line 2), or -1 */
export const expressCarId = (sim: Sim, line = 1): number => {
    const id = line === 2 ? sim.express2Id : sim.expressId;
    const perk = line === 2 ? sim.perks.express2 : sim.perks.express;
    return perk > 0 && sim.floors >= 4 && sim.cars.length >= (line === 2 ? 3 : 2) && id >= 0 && id < sim.cars.length ? id : -1;
};

/** the service elevator, or -1: it needs the shop item and three cars */
export const serviceCarId = (sim: Sim): number => {
    const id = sim.serviceId;
    return sim.perks.service > 0 && sim.cars.length >= 3 && id >= 0 && id < sim.cars.length ? id : -1;
};

/** 0: an ordinary car, 1 or 2: this car is the first or the second express car */
export const expressLineOf = (sim: Sim, carId: number): number =>
    carId === expressCarId(sim, 1) ? 1 : carId === expressCarId(sim, 2) ? 2 : 0;

/** the floors above the lobby where the express car stops */
export const expressStopList = (sim: Sim, line = 1): number[] =>
    ((line === 2 ? sim.expressSet2 : sim.expressSet) || defaultExpressStops(sim.floors, line)).filter(f => f > 0 && f < sim.floors);

/** does the express car stop on this floor (the lobby: always) */
export const expressStops = (sim: Sim, floor: number, line = 1): boolean =>
    floor === 0 || expressStopList(sim, line).includes(floor);

/** the player switches a stop of the express car on or off */
export const toggleExpressStop = (sim: Sim, floor: number, line = 1): void => {
    if (floor <= 0 || floor >= sim.floors) {
        return;
    }
    const now = expressStopList(sim, line);
    const next = now.includes(floor) ? now.filter(f => f !== floor) : now.concat(floor).sort((a, b) => a - b);
    if (line === 2) {
        sim.expressSet2 = next;
    } else {
        sim.expressSet = next;
    }
};

/**
 * The demand at every floor for the express car: how many people have a trip
 * that starts or ends there and that the express car could carry (the other
 * end of the trip is one of its stops). What switching the floor changes.
 */
export const expressDemand = (sim: Sim, line = 1): number[] => {
    const use: number[] = new Array(sim.floors).fill(0);
    sim.passengers.forEach(p => {
        if ((p.state === "waiting" || p.state === "riding" || p.state === "boarding") && p.from !== p.to) {
            if (expressStops(sim, p.to, line)) {
                use[p.from]++;
            }
            if (expressStops(sim, p.from, line)) {
                use[p.to]++;
            }
        }
    });
    return use;
};

// faster motors: each level is a quarter more speed and a quarter more acceleration
export const SPEED_STEP = 0.25;
const driveScale = (sim: Sim): number => 1 + SPEED_STEP * (sim.perks.speed || 0);
const accelOf = (sim: Sim): number => ACCELERATION * driveScale(sim);

const speedOf = (sim: Sim, car: Car): number => {
    const line = expressLineOf(sim, car.id);
    const turbo = line === 1 ? sim.perks.express >= 2 : line === 2 && sim.perks.express2 >= 2;
    return (turbo ? MAX_SPEED * EXPRESS_SPEED : MAX_SPEED) * driveScale(sim);
};

/** may this person ride in this car (the express car only takes whoever starts and ends at its stops) */
const canRide = (sim: Sim, car: Car, p: { from: number; to: number; size?: number }): boolean => {
    // whoever needs room rides only in the service elevator (unless it is broken: then every car takes them); the service elevator itself
    // also carries ordinary guests, so that it never stands idle: the studies showed that a car kept for the rare big guests costs too much
    const svc = serviceCarId(sim);
    if (svc >= 0 && !sim.cars[svc].oos && car.id !== svc && (p.size || 1) > 1) {
        return false;
    }
    const line = expressLineOf(sim, car.id);
    return line === 0 || (expressStops(sim, p.from, line) && expressStops(sim, p.to, line));
};

/** the engineer who has repaired this car and has it for his ride home (null: none) */
const homeTech = (sim: Sim, car: Car): Passenger | null => {
    if (!car.homeRun) {
        return null;
    }
    const t = sim.passengers.find(p => p.id === car.homeRun);
    return t && (t.state === "waiting" || t.state === "boarding" || t.state === "riding") ? t : null;
};

/** may this person get in: the car of the engineer going home takes only him and whoever goes to the ground floor too */
const mayBoard = (sim: Sim, car: Car, p: Passenger): boolean =>
    canRide(sim, car, p) &&
    (!homeTech(sim, car) || p.kind === "tech" || p.to === 0) &&
    // a car that has been sent takes nobody on the way
    !(sim.priority && sim.priority.car === car.id && Math.round(car.pos) !== sim.priority.floor);

const isAtFloor = (car: Car) => Math.abs(car.pos - Math.round(car.pos)) < EPS;

/** passengers inside a car or just walking into it */
const onboard = (sim: Sim, carId: number) =>
    sim.passengers.filter(
        p =>
            p.carId === carId &&
            (p.state === "riding" || p.state === "boarding")
    );

/** places taken in a car (a wheelchair takes two) */
const loadOf = (sim: Sim, carId: number) =>
    onboard(sim, carId).reduce((n, p) => n + p.size, 0);

const riding = (sim: Sim, carId: number) =>
    sim.passengers.filter(p => p.carId === carId && p.state === "riding");

/** standing in line and pressing the button (not still walking in) */
export const isCalling = (p: Passenger) =>
    p.role.indexOf("egg") !== 0 && p.state === "waiting" && p.arriveMs <= 0 && p.coffeeMs <= 0 && !(p.swayMs !== undefined && p.swayMs > 0);

const waitingAt = (sim: Sim, floor: number) =>
    sim.passengers
        .filter(p => isCalling(p) && p.from === floor)
        .sort((a, b) => a.id - b.id);

/** where an idle car waits: the first at the lobby, the others spread above */
// Group control follows the day: in the evening rush everybody comes home
// through the lobby, so every idle car waits there; in the morning rush the
// residents leave from the upper floors, so the cars wait higher up; the rest
// of the day they are spread over the building, the first one in the lobby.
const parkFloor = (sim: Sim, car: Car) => {
    if (expressLineOf(sim, car.id) > 0 || car.id === serviceCarId(sim)) {
        return 0;
    }
    const evening = sim.clockH >= 15 && sim.clockH < 18;
    const morning = sim.clockH >= 6 && sim.clockH < 9;
    if (evening || car.id === 0) {
        return 0;
    }
    const share = morning ? 0.35 + (0.55 * car.id) / sim.cars.length : car.id / (sim.cars.length * 1.4);
    return Math.min(sim.floors - 1, Math.round((sim.floors - 1) * share));
};

/** the kid gets in and presses a handful of buttons at random: they stay lit
 *  in the cabin after he got out, and the car visits them */
const KID_PRESSES = 4;
const kidPress = (sim: Sim, car: Car, p: Passenger) => {
    const here = Math.round(car.pos);
    const out = car.extra.slice();
    // random floors, lit or not; every press is a different floor, not this one
    const free: number[] = [];
    for (let f = 0; f < sim.floors; f++) {
        if (f !== here && f !== p.to && (expressLineOf(sim, car.id) === 0 || expressStops(sim, f, expressLineOf(sim, car.id)))) {
            free.push(f);
        }
    }
    for (let n = 0; n < KID_PRESSES && free.length; n++) {
        const i = Math.floor(hash01(p.id * 977 + n * 131 + sim.time) * free.length);
        out.push(free.splice(i, 1)[0]);
    }
    car.extra = out;
};

/** the lit buttons in a cabin: the floors the riders have pressed */
export const cabinButtons = (sim: Sim, carId: number): number[] => {
    const car = sim.cars[carId];
    const set = new Set<number>();
    if (!car) {
        return [];
    }
    // a button lights once its rider is inside (not while still walking in)
    riding(sim, carId).forEach(p => set.add(p.to));
    car.extra.forEach(f => set.add(f));
    return Array.from(set);
};

/** the buttons a kid has pressed on top of the usual ones */
export const kidButtons = (sim: Sim, carId: number): number[] => {
    const car = sim.cars[carId];
    return car ? car.extra.slice() : [];
};

/** floors the car has to visit */
const carTargets = (sim: Sim, car: Car): number[] => {
    const set = new Set<number>();
    // fire alarm: everybody goes down, nothing else matters
    if (sim.alarmMs > 0) {
        // a broken car never moves, not even in an alarm
        if (car.oos) {
            return [];
        }
        return car.pos > EPS || riding(sim, car.id).length ? [0] : [];
    }
    // a priority call: the car that was sent delivers whoever is inside, takes
    // nobody new, and then goes straight there
    const sent = !!sim.priority && sim.priority.car === car.id && !car.oos;
    if (sent && onboard(sim, car.id).length === 0) {
        return [sim.priority!.floor];
    }
    riding(sim, car.id).forEach(p => {
        set.add(p.to);
    });
    car.extra.forEach(f => set.add(f));
    // a VIP with the service key rides non-stop
    const vipAboard =
        (sim.perks.vipKey &&
            onboard(sim, car.id).length === 1 &&
            riding(sim, car.id).some(p => p.vip)) ||
        // the engineer going home rides non-stop
        riding(sim, car.id).some(p => p.kind === "tech");
    if (!vipAboard && !sent && !car.oos && loadOf(sim, car.id) < CAR_CAPACITY) {
        Object.keys(sim.assign).forEach(key => {
            if (sim.assign[key] === car.id) {
                const { floor, dir } = parseKey(key);
                // only where somebody can actually get in now: a cart does
                // not fit next to two riders, and a car that stops there to
                // open and close its doors again and again never moves on
                if (
                    waitingAt(sim, floor).some(
                        p => dirOf(p) === dir && freeSlot(sim, car.id, p.size) !== null && mayBoard(sim, car, p)
                    )
                ) {
                    set.add(floor);
                }
            }
        });
    }
    // the building got shorter: a car above the roof has to come down
    if (car.pos > sim.floors - 1 + EPS) {
        set.add(sim.floors - 1);
    }
    // parking: an idle car waits at its own floor, spread over the building
    // (not while the crowd of an alarm is coming back to the lobby: the cars stay down there)
    if (set.size === 0 && sim.perks.parking && !car.oos && sim.regroupMs <= 0) {
        const park = parkFloor(sim, car);
        if (Math.abs(car.pos - park) > EPS) {
            set.add(park);
        }
    }
    return Array.from(set);
};

/** how much it would cost to let `car` serve a hall call; Infinity = can't */
const callCost = (sim: Sim, car: Car, floor: number, dir: Direction) => {
    if (car.oos || sim.alarmMs > 0) {
        return Infinity;
    }
    // just after an alarm the crowd is coming back to the lobby: no car
    // runs off to a single person upstairs before it has taken them
    if (sim.regroupMs > 0 && floor !== 0) {
        return Infinity;
    }
    // a car that has been sent answers no other call
    if (sim.priority && sim.priority.car === car.id) {
        return Infinity;
    }
    // the car of the engineer going home answers nobody but him; nobody else
    // is sent to the floor where he waits for it
    const home = homeTech(sim, car);
    if (car.homeRun) {
        if (!home || home.state !== "waiting" || floor !== home.from || dir !== "down") {
            return Infinity;
        }
    } else if (
        sim.cars.some(c => {
            const t = homeTech(sim, c);
            return !!t && t.state === "waiting" && t.from === floor && dir === "down";
        })
    ) {
        return Infinity;
    }
    // the express car answers only calls it can actually take
    if (
        (expressLineOf(sim, car.id) > 0 || serviceCarId(sim) >= 0) &&
        !waitingAt(sim, floor).some(p => dirOf(p) === dir && canRide(sim, car, p))
    ) {
        return Infinity;
    }
    const targets = carTargets(sim, car);
    const occupied = loadOf(sim, car.id);
    const here = isAtFloor(car) && Math.round(car.pos) === floor;
    const committed = riding(sim, car.id).length > 0;
    let cost: number;

    if (here && (car.phase === "opening" || car.phase === "open")) {
        // doors are open right here
        if (car.dir === dir || !committed) {
            cost = 0;
        } else {
            return Infinity;
        }
    } else if (here && committed && car.dir !== dir) {
        // it has just served this floor but goes the other way
        return Infinity;
    } else if (sim.assign[callKey(floor, dir)] === car.id) {
        // already on its way to this call: keep it (no flip-flopping)
        cost = Math.abs(car.pos - floor);
    } else if (car.phase === "idle" && targets.length === 0) {
        cost = Math.abs(car.pos - floor);
    } else {
        const brake = (car.vel * car.vel) / (2 * accelOf(sim));
        const ahead =
            car.dir === "up"
                ? floor - car.pos
                : car.dir === "down"
                ? car.pos - floor
                : 0;
        if (car.dir === dir && ahead >= brake - EPS) {
            cost = ahead;
        } else if (committed) {
            // a loaded car finishes its trip first; it never takes calls
            // for the other direction or for floors it has already passed
            return Infinity;
        } else {
            const far =
                car.dir === "down"
                    ? Math.min(car.pos, ...targets)
                    : Math.max(car.pos, ...targets);
            cost = Math.abs(car.pos - far) + Math.abs(far - floor) + 4;
        }
    }

    cost += occupied * 0.7 + targets.length * 0.5;
    // nobody who waits there fits in right now (a cart next to two riders): better another car
    if (!waitingAt(sim, floor).some(p => dirOf(p) === dir && freeSlot(sim, car.id, p.size) !== null)) {
        cost += 8;
    }
    // with the VIP key, a waiting VIP is served first
    if (
        sim.perks.vipKey &&
        sim.passengers.some(
            p => p.vip && isCalling(p) && p.from === floor && dirOf(p) === dir
        )
    ) {
        cost = Math.max(0, cost - 4);
    }
    if (occupied >= CAR_CAPACITY) {
        cost += 10;
    }
    return cost;
};

const dispatch = (sim: Sim) => {
    if (sim.alarmMs > 0) {
        sim.assign = {};
        return;
    }
    // forget calls nobody presses any more
    Object.keys(sim.assign).forEach(key => {
        const { floor, dir } = parseKey(key);
        const pressed = waitingAt(sim, floor).some(p => dirOf(p) === dir);
        if (!pressed) {
            delete sim.assign[key];
        }
    });

    // the repaired car belongs to the engineer for the ride home
    sim.cars.forEach(c => {
        const t = homeTech(sim, c);
        if (t && t.state === "waiting" && !c.oos) {
            sim.assign[callKey(t.from, "down")] = c.id;
        }
    });

    for (let floor = 0; floor < sim.floors; floor++) {
        const waiting = waitingAt(sim, floor);
        (["up", "down"] as Direction[]).forEach(dir => {
            if (!waiting.some(p => dirOf(p) === dir)) {
                return;
            }
            const key = callKey(floor, dir);
            const current = sim.assign[key];
            let best = -1;
            let bestCost = Infinity;
            sim.cars.forEach(car => {
                const cost = callCost(sim, car, floor, dir);
                if (cost < bestCost) {
                    best = car.id;
                    bestCost = cost;
                }
            });
            if (best < 0) {
                return;
            }
            if (current === undefined) {
                sim.assign[key] = best;
            } else if (current !== best) {
                // a clearly better car showed up
                const currentCost = callCost(
                    sim,
                    sim.cars[current],
                    floor,
                    dir
                );
                if (bestCost + 3 < currentCost) {
                    sim.assign[key] = best;
                }
            }
        });
    }
};

/** the first free run of `size` places in the cabin, or null */
const freeSlot = (sim: Sim, carId: number, size = 1) => {
    const taken: boolean[] = [];
    onboard(sim, carId).forEach(p => {
        for (let k = 0; k < p.size; k++) {
            taken[(p.slot || 0) + k] = true;
        }
    });
    for (let i = 0; i + size <= CAR_CAPACITY; i++) {
        let free = true;
        for (let k = 0; k < size; k++) {
            free = free && !taken[i + k];
        }
        if (free) {
            return i;
        }
    }
    return null;
};

// ---- the two who hold hands (SCENES_PLAN.md) keep together: in one car, out one after the other, up the stairs together ----
/** the other one of the two who hold hands, or null */
const handMate = (sim: Sim, p: Passenger): Passenger | null =>
    p.hand === undefined ? null : sim.passengers.find(q => q !== p && q.group === p.group && q.hand !== undefined) || null;
/** is the pair still a pair, for the one who stands in line: the other one waits on the same floor, or is getting into / riding a car standing open here */
const stillPaired = (sim: Sim, p: Passenger): boolean => {
    const m = handMate(sim, p);
    if (!m) {
        return false;
    }
    if (m.state === "waiting" || m.state === "leaving") {
        return m.from === p.from;
    }
    if ((m.state === "boarding" || m.state === "riding") && m.carId !== null) {
        const c = sim.cars[m.carId];
        return !!c && Math.round(c.pos) === p.from && isAtFloor(c);
    }
    return false;
};
/** may this one of a pair get in: only with the other one (two free places, the other one ready too), or after the other one into this car.
 *  A pair never holds up the line: whoever cannot get in is skipped and the people behind get in. A car of one place takes them one by one */
const pairMayBoard = (sim: Sim, car: Car, p: Passenger): boolean => {
    const m = handMate(sim, p);
    if (!m || CAR_CAPACITY < 2 || !stillPaired(sim, p)) {
        return true;
    }
    if (m.state === "boarding" || m.state === "riding") {
        return m.carId === car.id;
    }
    return isCalling(m) && !m.held && mayBoard(sim, car, m) && CAR_CAPACITY - loadOf(sim, car.id) >= p.size + m.size;
};

/** the other one of the pair has had enough and walks to the stairs: this one goes with him (each is counted, as two give-ups always were) */
const mateGaveUp = (sim: Sim, p: Passenger): boolean => {
    const m = handMate(sim, p);
    return !!m && m.state === "leaving" && m.from === p.from;
};

/** who may enter the car standing at its floor right now */
const pickBoarder = (sim: Sim, car: Car): Passenger | null => {
    const floor = Math.round(car.pos);
    // whoever does not fit (a wheelchair next to three people) stays behind
    const waiting = waitingAt(sim, floor).filter(
        p => !p.held && freeSlot(sim, car.id, p.size) !== null && mayBoard(sim, car, p) && pairMayBoard(sim, car, p)
    );
    // the one who holds hands follows the other one in at once
    const follower = waiting.find(p => {
        const m = handMate(sim, p);
        return !!m && m.carId === car.id && (m.state === "boarding" || m.state === "riding");
    });
    if (follower && sim.alarmMs <= 0 && !car.oos) {
        return follower;
    }
    // the engineer goes first: this car is his for the ride home
    const home = homeTech(sim, car);
    const homeWaiting = home && waiting.find(p => p === home);
    if (homeWaiting) {
        if (onboard(sim, car.id).length === 0) {
            car.dir = "down";
        }
        return homeWaiting;
    }
    if (!waiting.length || sim.alarmMs > 0 || car.oos) {
        return null;
    }
    // a parent with a stroller pushes to the front of the line (and the engineer on his way to a broken car goes before everybody)
    const cutter = waiting.find(
        p => (p.kind === "stroller" || (p.kind === "tech" && p.fixCar >= 0 && !p.evac)) && (onboard(sim, car.id).length === 0 || dirOf(p) === car.dir)
    );
    if (cutter) {
        if (onboard(sim, car.id).length === 0) {
            car.dir = dirOf(cutter);
        }
        return cutter;
    }
    if (onboard(sim, car.id).length === 0) {
        // empty car may go either way: keep its direction when possible
        const same = waiting.find(p => dirOf(p) === car.dir);
        if (same) {
            return same;
        }
        // otherwise serve the call that was assigned to it, then the oldest
        const assigned = waiting.find(
            p => sim.assign[callKey(floor, dirOf(p))] === car.id
        );
        const chosen = assigned || waiting[0];
        car.dir = dirOf(chosen);
        return chosen;
    }
    return waiting.find(p => dirOf(p) === car.dir) || null;
};

const releaseCalls = (sim: Sim, car: Car) => {
    const floor = Math.round(car.pos);
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === car.id && parseKey(key).floor === floor) {
            delete sim.assign[key];
        }
    });
};

/**
 * Inside a cabin everybody keeps as far from the others as possible: one
 * person in the middle, two at the opposite walls, a third in between, and so
 * on. The order stays the same, only the gaps change as people come and go.
 */
const layoutCar = (sim: Sim, car: Car) => {
    const riders = onboard(sim, car.id)
        .slice()
        .sort((a, b) => a.ord - b.ord);
    if (!riders.length) {
        return;
    }
    const total = riders.reduce((n, p) => n + p.size, 0);
    const free = Math.max(0, CAR_CAPACITY - total);
    const gap = riders.length > 1 ? free / (riders.length - 1) : free / 2;
    let x = riders.length > 1 ? 0 : gap;
    riders.forEach(p => {
        p.place = x;
        x += p.size + gap;
    });
};

const openDoors = (car: Car) => {
    car.phase = "opening";
    car.timer = DOOR_OPEN_MS;
    car.actionCd = 0;
    car.dwell = 0;
};

const stepIdle = (sim: Sim, car: Car) => {
    const targets = carTargets(sim, car);
    if (!targets.length) {
        return;
    }
    const floor = Math.round(car.pos);
    if (targets.includes(floor)) {
        openDoors(car);
        return;
    }
    const up = targets.filter(t => t > car.pos);
    const down = targets.filter(t => t < car.pos);
    if (car.dir === "up" && up.length) {
        car.dir = "up";
    } else if (car.dir === "down" && down.length) {
        car.dir = "down";
    } else {
        // nearest target decides
        const nearest = targets.reduce((a, b) =>
            Math.abs(a - car.pos) <= Math.abs(b - car.pos) ? a : b
        );
        car.dir = nearest > car.pos ? "up" : "down";
    }
    car.phase = "moving";
};

const stepMoving = (sim: Sim, car: Car, dt: number) => {
    if (car.pos > sim.floors - 1 + EPS && car.dir === "up") {
        car.dir = "down"; // the roof moved down while we were going up
    }
    const sign = car.dir === "up" ? 1 : -1;
    const brake = (car.vel * car.vel) / (2 * accelOf(sim));
    const targets = carTargets(sim, car);
    const seconds = dt / 1000;

    // Nearest stop we are still able to brake for. Braking may be up to three
    // times stronger than the nominal deceleration (see below), so a stop is
    // reachable down to a third of the nominal braking distance. This margin
    // also absorbs slow frames; without it a single hiccup made the car
    // fly past floors it was about to stop at. The extra 0.01 keeps a stop
    // that is a hair behind us (rounding) from being thrown away.
    const reachable = targets
        .filter(t => {
            const d = sign * (t - car.pos);
            // slow and (nearly) there: just stop on the spot
            return d >= brake / 3 - 0.01 || (d >= -0.03 && car.vel < 1);
        })
        .sort((a, b) => Math.abs(a - car.pos) - Math.abs(b - car.pos));

    let dest: number;
    let soft = false;
    if (reachable.length) {
        dest = reachable[0];
    } else {
        // nothing left in this direction: stop at the next floor and rethink
        soft = true;
        dest =
            sign > 0
                ? Math.ceil(car.pos + brake - EPS)
                : Math.floor(car.pos - brake + EPS);
    }
    dest = Math.max(0, Math.min(sim.floors - 1, dest));

    const dist = Math.max(0, sign * (dest - car.pos));
    let wanted = Math.min(speedOf(sim, car), Math.sqrt(2 * accelOf(sim) * dist));
    wanted = Math.max(wanted, Math.min(0.2, dist / Math.max(seconds, EPS)));
    const dv = accelOf(sim) * seconds;
    // braking may be a little stronger than accelerating to hit the floor
    car.vel += Math.max(-3 * dv, Math.min(dv, wanted - car.vel));

    const move = Math.min(car.vel * seconds, dist);
    if (dist - move < 0.002) {
        car.pos = dest;
        car.vel = 0;
        // an empty car that only came to park does not open its doors
        const parkOnly =
            sim.perks.parking &&
            dest === parkFloor(sim, car) &&
            riding(sim, car.id).length === 0 &&
            !Object.keys(sim.assign).some(k => sim.assign[k] === car.id);
        if (soft || parkOnly) {
            car.phase = "idle";
        } else {
            openDoors(car);
        }
    } else {
        car.pos += sign * move;
    }
};

// ---- the characters of the new surprises (SCENES_PLAN.md) ----------------------------------------------------------------
/** the lost cat is home: the lady takes it in her arms and the people waiting on her floor say "Aww" (a share of their patience back; the lead's number) */
export const CAT_HOME_SOOTHE = 0.3;
export const CAT_HOME_NEAR = 3;
/** the hours of the hush (clock.ts: nobody new comes in): an errand that would bring somebody back then is dropped (he stays at home) */
const hushedClock = (h: number) => h >= 2 && h < 4.5;

/** somebody has got where he was going (by car or on foot): the errands of the characters go on from here */
const arrivedAt = (sim: Sim, p: Passenger, floor: number, onFoot = false) => {
    if (p.role === "plumber" && p.upTo !== undefined && p.upTo > floor) {
        // the plumber got out on the floor of the leak: he walks to the stairs and climbs to the flat above it, where the pipe has burst
        p.state = "leaving";
        p.timer = onFoot ? 300 : LEAVE_MS;
        p.from = floor;
        p.to = p.upTo;
        p.stairPos = floor;
        p.carId = null;
        p.place = null;
        p.slot = null;
        p.viaStairs = true;
        return;
    }
    if (p.role === "sleeper" && p.back && !onFoot) {
        // the sleepwalker does not go into a flat on the wrong floor: he steps out of the car, stands by the doors swaying for a while,
        // and then calls the car again and rides home (SCENES_PLAN.md: the sleepwalker)
        p.state = "waiting";
        p.from = floor;
        p.to = p.back.to;
        p.swayCar = p.carId === null ? undefined : p.carId; // (the drawing: he steps out of this car's doors to the line, he does not walk in from the street)
        p.swayPlace = p.place === null ? 0 : p.place;
        p.carId = null;
        p.place = null;
        p.slot = null;
        p.waitedMs = 0;
        p.arriveMs = 0;
        p.swayMs = p.back.ms;
        p.back = undefined;
        return;
    }
    if (p.back) {
        // out on an errand: he comes back after a while and rides on (the pizza man without the box, the sleepwalker to his own floor)
        // (the plumber comes back down the stairs to the floor of the leak, picks up his bucket there and rides down from it)
        (sim.later = sim.later || []).push({ at: sim.time + EXIT_MS + p.back.ms, from: p.role === "plumber" ? Math.max(0, floor - 1) : floor, to: p.back.to, role: p.back.role, side: p.role === "plumber" ? "left" : p.side });
        p.back = undefined;
    }
    if (p.pet === "cat") {
        // the cat is home: the people waiting here are touched
        sim.passengers
            .filter(q => q !== p && q.state === "waiting" && q.arriveMs <= 0 && q.from === floor && q.kind !== "tech")
            .slice(0, CAT_HOME_NEAR)
            .forEach(q => {
                q.soothedMs += q.patienceMs * CAT_HOME_SOOTHE;
                q.pokeMood = "aww";
                q.pokeMs = 3500;
            });
    }
};

/** the people who come back from an errand walk in now (see Sim.later) */
const comeBack = (sim: Sim) => {
    const isPlumber = (role: string) => role === "plumber" || role === "plumberback";
    // the pipe still drips and nobody is on the way (he left in an alarm...): he is called again, a leak never drips for the rest of the run
    if (sim.leak && !sim.passengers.some(p => isPlumber(p.role)) && !(sim.later || []).some(l => isPlumber(l.role))) {
        const f = sim.leak.floor;
        (sim.later = sim.later || []).push({ at: sim.time + 5000, from: 0, to: f, role: "plumber", side: "left", upTo: f + 1, workMs: sim.leak.workMs });
    }
    if (!sim.later || !sim.later.length) {
        return;
    }
    const due = sim.later.filter(l => l.at <= sim.time);
    if (!due.length) {
        return;
    }
    sim.later = sim.later.filter(l => l.at > sim.time);
    due.forEach(l => {
        if (sim.alarmMs > 0) {
            sim.later!.push({ ...l, at: sim.time + 5000 }); // nobody comes back into a building with the alarm on
            return;
        }
        if (sim.clockH >= 0 && hushedClock(sim.clockH) && !isPlumber(l.role)) {
            return; // the night has come: he stays where he is
        }
        const before = sim.passengers.length;
        if (!spawn(sim, Math.min(l.from, sim.floors - 1), Math.min(l.to, sim.floors - 1), 1)) {
            if (isPlumber(l.role)) {
                sim.later!.push({ ...l, at: sim.time + 5000 }); // the lobby is full: he tries again
            }
            return;
        }
        dressBack(sim.passengers[before], l);
        if (l.role === "plumberback") {
            sim.leak = undefined; // the pipe is fixed
        }
    });
};

/** the look and the habits of somebody who comes back from an errand */
export const dressBack = (p: Passenger, l: { role: string; side: Side; upTo?: number; workMs?: number }) => {
    p.role = l.role;
    p.side = l.side;
    p.hopper = false;
    p.phoneAt = -1;
    if (l.role === "sleeper") {
        p.sleeping = true;
        p.patienceMs = SLEEPER_PATIENCE_MS;
    }
    if (l.role === "plumber" && l.upTo !== undefined) {
        // called to the leak: he comes in from the street and takes the stairs up to it (SCENES_PLAN.md: the plumber)
        p.upTo = l.upTo;
        p.back = { to: 0, ms: l.workMs || 0, role: "plumberback" };
        p.patienceMs = SLEEPER_PATIENCE_MS;
        p.climb = true;
    }
};
/** the sleepwalker never runs out of patience: he is asleep (he still leaves if a whole night passes) */
export const SLEEPER_PATIENCE_MS = 600000;

const stepOpen = (sim: Sim, car: Car, dt: number) => {
    const floor = Math.round(car.pos);
    car.actionCd -= dt;
    const boarding = sim.passengers.some(
        p => p.carId === car.id && p.state === "boarding"
    );

    if (car.actionCd <= 0) {
        const out = riding(sim, car.id).filter(p => p.to === floor || (sim.alarmMs > 0 && floor === 0));
        // the one who held hands gets out right after the other one
        const leaving =
            out.find(p => {
                const m = handMate(sim, p);
                return !!m && m.carId === car.id && m.state !== "riding";
            }) || out[0];
        if (leaving) {
            // carId / place stay: they tell where the walk out begins
            if (sim.alarmMs > 0 && leaving.to !== floor) {
                leaving.evac = true; // evacuated: the trip goes on after the alarm
                leaving.dest = leaving.to; // (p.to stays: it is the colour of their floor; the drawing puts an evacuee's exit on the ground floor)
            }
            if (leaving.kind === "tech" && leaving.fixCar >= 0 && !leaving.evac && leaving.to === floor && sim.cars[leaving.fixCar] && sim.cars[leaving.fixCar].oos) {
                // the engineer came up in a free car: he walks to the doors of the broken one and works there
                leaving.state = "repairing";
                leaving.from = floor;
                leaving.stairPos = floor; // (the way home starts from this floor)
                leaving.timer = REPAIR_WALK_MS + repairMs(sim);
                car.actionCd = ACTION_GAP_MS * sim.perks.boardScale;
                car.dwell = 0;
                return;
            }
            leaving.state = "exiting";
            leaving.timer = EXIT_MS;
            if (!leaving.evac && leaving.to === floor) {
                arrivedAt(sim, leaving, floor);
            }
            if (leaving.role === "gas" && car.stinkMs <= 0) {
                // he lets one go on the way out: the smell stays in the car for a while, and so do the people still in it
                car.stinkMs = STINK_MS;
                leaving.pokeMood = "toot"; // 😳 and a green cloud behind him
                leaving.pokeMs = TOOT_MS;
                riding(sim, car.id).forEach(q => {
                    q.pokeMood = "stink";
                    q.pokeMs = STINK_FACE_MS;
                });
            }
            if (sim.collect && sim.alarmMs <= 0 && !offScore(leaving)) {
                sim.log.push({
                    kind: "delivered",
                    time: sim.time,
                    id: leaving.id,
                    waitedMs: leaving.waitedMs,
                    rideMs: leaving.rideMs,
                    vip: leaving.vip
                });
            }
            car.actionCd = ACTION_GAP_MS * sim.perks.boardScale;
            car.dwell = 0;
            return;
        }
        const boarder = pickBoarder(sim, car);
        if (boarder) {
            boarder.state = "boarding";
            boarder.carId = car.id;
            if (car.stinkMs > 0) {
                // into a car that smells
                boarder.pokeMood = "stink";
                boarder.pokeMs = STINK_FACE_MS;
            }
            // the ones who were here first are not amused
            if (boarder.kind === "stroller") {
                boarder.pushyMs = 2800;
                waitingAt(sim, floor).forEach(q => {
                    if (q !== boarder && q.kind !== "santa" && q.id < boarder.id && dirOf(q) === dirOf(boarder)) {
                        q.tease += 0.8;
                        q.pokeMood = "irritated";
                        q.pokeMs = 2800;
                    }
                });
            }
            boarder.slot = freeSlot(sim, car.id, boarder.size);
            // the newcomer takes an end of the cabin, alternately the right and the left one: in front, never behind the others
            const inside = onboard(sim, car.id).filter(q => q !== boarder);
            boarder.ord = !inside.length
                ? 0
                : inside.length % 2 === 1
                ? Math.max(...inside.map(q => q.ord)) + 1
                : Math.min(...inside.map(q => q.ord)) - 1;
            boarder.place = boarder.slot;
            // a wheelchair or a cart takes its time
            boarder.timer = BOARD_MS * sim.perks.boardScale * (boarder.size > 1 || boarder.kind === "elder" ? 1.8 : 1);
            car.actionCd = ACTION_GAP_MS * sim.perks.boardScale;
            car.dwell = 0;
            return;
        }
    }

    // a door sensor sees people who are still walking up to the car
    const walkingIn =
        sim.perks.sensor &&
        sim.passengers.some(
            p => p.state === "waiting" && p.from === floor && p.arriveMs > 0
        );
    if (car.buzz > 0) {
        // the overload buzzer: the doors do not close until it stops
        car.buzz -= dt;
        car.dwell = 0;
        return;
    }
    if (boarding || car.actionCd > 0 || car.hold > 0 || walkingIn) {
        car.dwell = 0;
        return;
    }
    car.dwell += dt;
    if (car.dwell >= MIN_DWELL_MS) {
        // a full car, and somebody tries to squeeze in as the fifth
        const pusher =
            loadOf(sim, car.id) >= CAR_CAPACITY && sim.alarmMs <= 0
                ? waitingAt(sim, floor).find(p => !p.pushed && p.kind !== "santa" && (p.eager || coin(p.id, 17)) && canRide(sim, car, p))
                : undefined;
        if (pusher) {
            // one try per stop: everybody standing here has seen that the car is full, and nobody here tries again
            waitingAt(sim, floor).forEach(q => {
                q.pushed = true;
            });
            pusher.pushyMs = 2800;
            car.buzz = 2200;
            car.dwell = 0;
            return;
        }
        // whoever is still standing here watched the car take others instead
        waitingAt(sim, floor).forEach(p => {
            if (canRide(sim, car, p)) {
                p.snubs++;
                p.reactMs = 3500;
            }
        });
        // a runner who is still on the way watches the doors shut in front of them
        sim.passengers.forEach(p => {
            if (p.late && p.state === "waiting" && p.from === floor && p.arriveMs > 0) {
                p.snubs++;
                p.reactMs = 3500;
            }
        });
        releaseCalls(sim, car);
        car.phase = "closing";
        car.timer = DOOR_CLOSE_MS;
    }
};

const stepCar = (sim: Sim, car: Car, dt: number) => {
    switch (car.phase) {
        case "idle":
            stepIdle(sim, car);
            break;
        case "moving":
            stepMoving(sim, car, dt);
            break;
        case "opening":
            car.timer -= dt;
            if (car.timer <= 0) {
                car.phase = "open";
                car.actionCd = 300;
                car.dwell = 0;
                // a button the kid pressed has been served
                const here = Math.round(car.pos);
                if (car.extra.length) {
                    car.extra = car.extra.filter(f => f !== here);
                }
            }
            break;
        case "open":
            stepOpen(sim, car, dt);
            break;
        case "closing":
            car.timer -= dt;
            if (car.timer <= 0) {
                car.phase = "idle";
            }
            break;
    }
};

/** advance the simulation by dtMs milliseconds */
export const step = (sim: Sim, dtMs: number): Sim => {
    sim.time += dtMs;
    // A car has one job: an express car is never the service elevator (and the other way round). The service elevator is picked among the cars that
    // are not express cars, an express car among those that are not the service elevator (whichever upgrade was bought first keeps its car).
    const lastCarBut = (...skip: number[]) => {
        for (let i = sim.cars.length - 1; i >= 0; i--) {
            if (skip.indexOf(i) < 0) {
                return i;
            }
        }
        return -1;
    };
    // (a saved or older game may have one car doing both: the express car stays, the service elevator is found again)
    if (sim.serviceId >= 0 && (sim.serviceId === sim.expressId || sim.serviceId === sim.express2Id)) {
        sim.serviceId = -1;
    }
    // (one ordinary car always stays: a car takes a job of its own only when there are cars for all the jobs and one more; see carsNeeded)
    const jobs = () => (sim.expressId >= 0 ? 1 : 0) + (sim.express2Id >= 0 ? 1 : 0) + (sim.serviceId >= 0 ? 1 : 0);
    // the express upgrade turns the last free car into the express car, for good
    if (sim.perks.express > 0 && (sim.expressId < 0 || sim.expressId >= sim.cars.length) && sim.cars.length >= Math.max(2, jobs() + 2)) {
        sim.expressId = lastCarBut(sim.serviceId);
    }
    // the second one is the last car that is neither the first express car nor the service elevator
    if (sim.perks.express2 > 0 && (sim.express2Id < 0 || sim.express2Id >= sim.cars.length) && sim.cars.length >= Math.max(3, jobs() + 2)) {
        sim.express2Id = lastCarBut(sim.expressId, sim.serviceId);
    }
    // the service elevator is the last car that is not an express car
    if (sim.perks.service > 0 && (sim.serviceId < 0 || sim.serviceId >= sim.cars.length) && sim.cars.length >= Math.max(3, jobs() + 2)) {
        sim.serviceId = lastCarBut(sim.expressId, sim.express2Id);
    }
    if (sim.alarmMs > 0) {
        sim.alarmMs = Math.max(0, sim.alarmMs - dtMs);
        if (sim.alarmMs <= 0) {
            sim.regroupMs = REGROUP_MS;
        }
    } else if (sim.regroupMs > 0) {
        sim.regroupMs = Math.max(0, sim.regroupMs - dtMs);
    }
    if (!sim.powerHeld) {
        sim.powerMs = Math.max(0, sim.powerMs - dtMs);
    }
    sim.heatMs = Math.max(0, sim.heatMs - dtMs);
    sim.dispatchMs = Math.max(0, sim.dispatchMs - dtMs);
    sim.priorityCd = Math.max(0, sim.priorityCd - dtMs);
    sim.calmMs = Math.max(0, sim.calmMs - dtMs);
    if (sim.priority) {
        const pf = sim.priority.floor;
        sim.priority.ms -= dtMs;
        // answered: a car stands open there
        const served = sim.cars.some(
            c => !c.oos && isAtFloor(c) && Math.round(c.pos) === pf && (c.phase === "opening" || c.phase === "open")
        );
        const sentCar = sim.cars[sim.priority.car];
        if (served || sim.priority.ms <= 0) {
            // carried out: only now the skill starts to recharge
            sim.priorityCd = sim.perks.prioCdMs;
            sim.priority = null;
        } else if (sim.alarmMs > 0 || !sentCar || sentCar.oos) {
            sim.priority = null; // cancelled: the skill is not used up
        }
    }
    sim.cars.forEach(c => {
        c.hold = Math.max(0, c.hold - dtMs);
        if (c.homeRun && (sim.alarmMs > 0 || !homeTech(sim, c))) {
            c.homeRun = 0; // the engineer is home (or evacuated)
        }
        c.holdCd = Math.max(0, c.holdCd - dtMs);
        c.stinkMs = Math.max(0, c.stinkMs - dtMs);
        if (c.stinkMs > 0) {
            // everybody in the car makes a face for as long as the smell is there
            riding(sim, c.id).forEach(q => {
                if (q.role !== "gas" && q.kind !== "tech") {
                    q.pokeMood = "stink";
                    q.pokeMs = Math.max(q.pokeMs, 400);
                }
            });
        }
        // a broken car waits until it is empty, then the engineer is sent
        if (c.oos) {
            c.failMs += dtMs;
            // (not while the call is on: an engineer on his way or at work must not find a car that runs again by itself)
            const awaited = c.called && (!c.tech || sim.passengers.some(p => p.kind === "tech" && p.fixCar === c.id));
            if (c.failMs > 150000 && !awaited) {
                c.oos = false; // nobody can be out of service forever
                c.tech = false;
            } else if (c.called && !c.tech && sim.alarmMs <= 0 && c.phase === "idle" && onboard(sim, c.id).length === 0) {
                c.svcMs -= dtMs;
                if (c.svcMs <= 0) {
                    c.tech = true;
                    sendTech(sim, c);
                }
            }
        }
    });

    // the barking dog: calm for a while after a click, then it barks again and annoys the two people next to the dog walker
    sim.passengers.forEach(d => {
        if (d.role !== "dog" || !isCalling(d)) {
            return;
        }
        if (d.calmMs > 0) {
            d.calmMs -= dtMs;
            return;
        }
        const line = waitingAt(sim, d.from).filter(q => q.side === d.side);
        const k = line.indexOf(d);
        d.scareMs -= dtMs;
        if (d.scareMs <= 0) {
            d.scareMs = DOG_SCARE_MS;
            // the people nearest to the dog go to the stairs, at once; a short line stays
            const near = line
                .map((q, i) => ({ q, d: Math.abs(i - k) }))
                .filter(x => x.q !== d && x.q.kind === "person" && !x.q.vip && x.q.role === "" && x.q.arriveMs <= 0)
                .sort((a, b) => a.d - b.d);
            // it counts as giving up (a penalty for the bar: the user wants the dog to be a way to dent a bar that is too green)
            near.slice(0, Math.max(0, Math.min(DOG_SCARE_MAX, line.length - DOG_SCARE_STAY))).forEach(x => {
                if (sim.collect) {
                    sim.log.push({ kind: "gaveup", time: sim.time, id: x.q.id, vip: false, angry: false, floors: Math.abs(x.q.to - x.q.from), hop: false, stunt: false });
                }
                x.q.state = "leaving";
                x.q.timer = x.q.side === "right" ? LEAVE_FAR_MS : LEAVE_MS;
                sim.gaveUp++;
            });
        }
        [line[k - 1], line[k + 1]].forEach(q => {
            if (q && q.role !== "dog") {
                q.waitedMs += dtMs * DOG_ANNOY;
            }
        });
    });

    // the sniffler sneezes again and again: the others in the same line or the same car show what they think of it, he is embarrassed
    sim.passengers.forEach(p => {
        if (p.role !== "sniffle") {
            return;
        }
        p.sneezeFx = Math.max(0, p.sneezeFx - dtMs);
        const inQueue = p.state === "waiting" && p.arriveMs <= 0;
        if ((!inQueue && p.state !== "riding") || p.held) {
            return;
        }
        p.sneezeMs -= dtMs;
        if (p.sneezeMs > 0) {
            return;
        }
        p.sneezeMs = 4500 + ((p.id * 2654435761 + Math.floor(sim.time / 1000) * 40503) >>> 0) % 3500;
        p.sneezeFx = SNEEZE_FX_MS;
        sim.passengers.forEach(q => {
            const near = inQueue
                ? q.state === "waiting" && q.arriveMs <= 0 && q.from === p.from && q.side === p.side
                : q.state === "riding" && q.carId === p.carId;
            if (q !== p && near && q.role !== "sniffle" && !q.held && q.kind !== "tech") {
                q.pokeMood = "offended";
                q.pokeMs = SNEEZE_REACT_MS;
            }
        });
    });

    // back from an errand (the pizza man, the sleepwalker, the plumber), and the neighbor who drills behind the wall
    comeBack(sim);
    // the line notices a character next to it, once: the sleepwalker ("Shh, don't wake him!"), the pizza ("Mmm, pizza!")
    sim.passengers.forEach(c => {
        const why: Mood | null = c.sleeping ? "whisper" : c.role === "pizza" ? "sniffing" : null;
        if (!why || c.state !== "waiting" || c.arriveMs > 0) {
            return;
        }
        sim.passengers.forEach(q => {
            if (q !== c && q.noticed !== c.id && q.state === "waiting" && q.arriveMs <= 0 && q.from === c.from && q.side === c.side && q.kind === "person" && !q.role && !q.held && q.pokeMs <= 0) {
                q.noticed = c.id;
                q.pokeMood = why;
                q.pokeMs = 3500;
            }
        });
    });
    if (sim.drill) {
        const d = sim.drill;
        d.ms -= dtMs;
        sim.passengers.forEach(q => {
            if (q.state === "waiting" && q.arriveMs <= 0 && q.from === d.floor && q.side === d.side && q.coffeeMs <= 0 && !offScore(q)) {
                q.waitedMs += (q.patienceMs * d.share * dtMs) / d.total;
                if (!q.held && q.kind !== "santa" && (q.pokeMs <= 0 || q.pokeMood === "drilled")) {
                    q.pokeMood = "drilled"; // hands over the ears for as long as it lasts
                    q.pokeMs = 600;
                }
            }
        });
        if (d.ms <= 0 || sim.alarmMs > 0) {
            sim.drill = undefined;
        }
    }
    sim.passengers.forEach(p => {
        // the other one is gone (gave up alone, was carried away, went home): the hand lets go and this one is an ordinary guest again
        if (p.hand !== undefined && p.state === "waiting" && !stillPaired(sim, p)) {
            p.hand = undefined;
        }
        if (p.arriveMs > 0) {
            p.arriveMs -= dtMs;
        }
        if (p.swayMs !== undefined && p.swayMs > 0) {
            p.swayMs -= dtMs; // the sleepwalker sways on the wrong floor
        }
        if (p.climb && p.state === "waiting" && p.arriveMs <= 0) {
            // the plumber is in: on to the stairs (he never waits for a car on the way up)
            p.climb = false;
            p.state = "leaving";
            p.timer = LEAVE_MS;
        }
        if (p.state === "waiting" && p.arriveMs <= 0) {
            if (p.coffeeMs > 0) {
                // on a coffee break: not waiting for the elevator now, the
                // waiting time stands still and the coffee does its work
                p.coffeeMs -= dtMs;
                if (p.coffeeMs <= 0) {
                    p.coffeeMs = 0;
                    if (p.charging) {
                        p.charging = false; // a charged phone does not calm anybody: the waiting time only stood still
                    } else {
                        p.soothedMs += p.patienceMs * (0.45 + 0.1 * sim.perks.coffee);
                        p.tease = 0;
                    }
                }
            } else {
                p.waitedMs += dtMs;
                if (p.quarrelMs > 0) {
                    const mate = quarrelMate(sim, p);
                    p.quarrelMs = mate && mate.state === "riding" ? 0 : Math.max(0, p.quarrelMs - dtMs); // (nobody argues with a car that has left)
                }
                if (p.jokeMs > 0) {
                    const mate = jokeMate(sim, p);
                    p.jokeMs = mate && mate.state === "riding" ? 0 : Math.max(0, p.jokeMs - dtMs); // (nobody talks to a car that has left)
                }
                // bored and alone: out comes the phone, and the waiting does not feel so long
                if (p.phoneMs > 0) {
                    p.phoneMs -= dtMs;
                    p.soothedMs += dtMs * PHONE_SOOTHE;
                } else if (
                    !p.phoned &&
                    p.phoneAt > 0 &&
                    effectiveWait(p) >= p.phoneAt &&
                    patienceLeft(p, sim) > 0.3 &&
                    !p.held &&
                    !friendsWaiting(sim, p)
                ) {
                    p.phoned = true;
                    p.phoneMs = PHONE_MS;
                }
                // a coffee corner at the far end of the lobby: the most
                // fed-up person goes for a coffee (instead of the stairs),
                // as long as no car is about to take them anyway
                if (
                    !p.coffeed &&
                    p.kind !== "santa" && // Santa does not stop for a coffee (SANTA_FORBIDDEN in tools.ts)
                    sim.perks.coffee > 0 &&
                    coffeeAt(sim.perks.coffee, p.from) &&
                    patienceLeft(p, sim) < 0.4 &&
                    coffeeFree(sim, p) &&
                    !sim.cars.some(
                        c =>
                            Math.abs(c.pos - p.from) < 2.5 &&
                            (c.phase === "moving" ||
                                c.phase === "opening" ||
                                c.phase === "open")
                    )
                ) {
                    p.coffeed = true;
                    p.coffeeMs = COFFEE_MS;
                }
            }
            if (sim.perks.indicator > 0 && sim.assign[callKey(p.from, dirOf(p))] !== undefined) {
                p.soothedMs += dtMs * [0, 0.15, 0.3, 0.4][Math.min(3, sim.perks.indicator)];
            }
        } else if (p.state === "boarding") {
            p.timer -= dtMs;
            if (p.timer <= 0) {
                p.state = "riding";
                if (p.kind === "kid") {
                    const kc = sim.cars[p.carId === null ? -1 : p.carId];
                    if (kc) {
                        kidPress(sim, kc, p);
                    }
                }
            }
        } else if (p.state === "riding") {
            p.rideMs += dtMs;
            if (p.quarrelMs > 0) {
                // like a joke: the quarrel goes on in the cabin while the two ride together; parted, it is over
                const mate = quarrelMate(sim, p);
                if (!mate || mate.carId !== p.carId) {
                    p.quarrelMs = 0;
                } else if (mate.state === "riding" && p.quarrelRole === 0) {
                    // one clock for the two: whoever got in first would otherwise talk over the other
                    p.quarrelMs = mate.quarrelMs = Math.max(0, Math.min(p.quarrelMs, mate.quarrelMs) - dtMs);
                }
            }
            if (p.jokeMs > 0) {
                // the joke goes on in the cabin while the two ride together; parted (only one got in), it is over
                const mate = jokeMate(sim, p);
                if (!mate || mate.carId !== p.carId) {
                    p.jokeMs = 0;
                } else if (mate.state === "riding") {
                    p.jokeMs = Math.max(0, p.jokeMs - dtMs);
                }
            }
        } else if (p.state === "exiting" || p.state === "leaving") {
            p.jokeMs = 0; // getting out or giving up ends the joke: no words are left hanging over somebody who walks away
            p.quarrelMs = 0;
            p.timer -= dtMs;
            if (p.state === "leaving" && p.timer <= 0) {
                if (p.hop) {
                    // over the railing: one floor down in one jump, and out of the building dizzy
                    p.state = "exiting";
                    p.from = 0;
                    p.to = 0;
                    p.exitSide = "left";
                    p.viaStairs = true;
                    p.stairFloors = 0;
                    p.timer = EXIT_MS;
                } else {
                    // at the stairs: start walking
                    p.state = "stairs";
                    p.viaStairs = true;
                    p.stairPos = p.from;
                }
            }
        } else if (p.state === "repairing") {
            p.timer -= dtMs;
            if (p.timer <= 0) {
                const car = sim.cars[p.fixCar];
                if (car) {
                    car.oos = false;
                    car.tech = false;
                    car.svcMs = 0;
                    car.homeRun = p.id;
                    sim.calmMs = CALM_AFTER_REPAIR_MS;
                }
                // the elevator runs again: he goes down in it like anybody else, alone
                // (or with whoever waits to go down too) and non-stop
                p.fixCar = -1;
                p.from = Math.max(0, Math.min(sim.floors - 1, Math.round(p.stairPos)));
                p.to = 0;
                p.dest = 0;
                if (p.from === 0) {
                    p.state = "exiting";
                    p.exitSide = "left";
                    p.timer = EXIT_MS;
                } else {
                    p.state = "waiting";
                    p.side = "left";
                    p.arriveMs = 0;
                    p.waitedMs = 0;
                    p.soothedMs = 0;
                    p.patienceMs = techWaitMs(p.dest >= 0 ? p.dest : p.to); // no elevator for long: the stairs (see the give-up below)
                    p.carId = null;
                }
            }
        } else if (p.state === "stairs") {
            const up = p.to > p.from;
            const move =
                (((up ? STAIRS_UP_SPEED : STAIRS_DOWN_SPEED) * dtMs) / 1000) *
                (p.kind === "tech" ? 1.8 : 1);
            p.stairFloors += move;
            p.stairPos = up
                ? Math.min(p.to, p.stairPos + move)
                : Math.max(p.to, p.stairPos - move);
            if (p.stairPos === p.to) {
                if (p.kind === "tech" && p.fixCar >= 0 && !p.evac) {
                    // at the elevator: get to work
                    p.state = "repairing";
                    p.from = p.to; // he stands on the floor of the broken car
                    p.timer = REPAIR_WALK_MS + repairMs(sim);
                } else {
                    // arrived on foot: the stairs end on the left side
                    p.state = "exiting";
                    p.exitSide = "left";
                    p.timer = EXIT_MS;
                    if (!p.evac) {
                        arrivedAt(sim, p, p.to, true);
                    }
                }
            }
        }
        if (p.reactMs > 0) {
            p.reactMs -= dtMs;
        }
        if (p.pushyMs > 0) {
            p.pushyMs -= dtMs;
        }
        if (p.pokeMs > 0) {
            p.pokeMs -= dtMs;
        }
        // the user's teasing is remembered for a while, then forgotten
        if (p.tease > 0) {
            p.tease = Math.max(0, p.tease - dtMs / TEASE_FADE_MS);
        }
        if (p.held) {
            p.heldMs += dtMs;
            if (p.heldMs > MAX_HELD_MS) {
                p.held = false; // nobody can be held up forever
            }
        }
        // every missed car and every poke makes people give up sooner
        if (
            p.state === "waiting" &&
            p.arriveMs <= 0 &&
            p.coffeeMs <= 0 &&
            !p.held &&
            !p.sleeping &&
            (effectiveWait(p) + (p.snubs * 10000 + p.tease * 5000) * sim.perks.calm >=
                p.patienceMs ||
                p.tease >= STORM_OFF_TEASE ||
                mateGaveUp(sim, p))
        ) {
            if (p.size > 1 && p.kind !== "santa" && p.role !== "cyclist") {
                // nobody on wheels takes the stairs (the cyclist does: the bike on his shoulder): they stay, and complain
                if (!p.complained) {
                    p.complained = true;
                    if (sim.collect) {
                        sim.log.push({ kind: "complaint", time: sim.time, id: p.id });
                    }
                }
            } else if (p.kind === "santa") {
                // Santa has waited long enough: "it is nothing, I will take the stairs". Nothing is counted (no give-up, no complaint, no bad face: see StickMan.tsx "santastairs")
                p.state = "leaving";
                p.timer = LEAVE_MS;
            } else if (offScore(p)) {
                // the engineer (or the plumber) has waited long enough: he climbs the stairs to the broken car (he is at work, not a guest who gives up: nothing is counted)
                p.state = "leaving";
                p.timer = LEAVE_MS;
            } else {
                // over the railing only for somebody on the first floor who is going DOWN to the ground floor: nobody changes where they go
                const jumps = p.hopper && p.from === 1 && p.to === 0 && !p.vip;
                if (sim.collect) {
                    sim.log.push({
                        kind: "gaveup",
                        time: sim.time,
                        id: p.id,
                        vip: p.vip,
                        angry: p.snubs >= 2 || p.tease >= 4,
                        floors: Math.abs(p.to - p.from),
                        hop: jumps,
                        stunt: !!p.stunt && jumps
                    });
                }
                p.hop = jumps;
                p.state = "leaving";
                // the stairs are on the left: from the right it is a longer walk
                p.timer = (p.side === "right" ? LEAVE_FAR_MS : LEAVE_MS) + (p.hop ? JUMP_MS : 0);
                sim.gaveUp++;
            }
        }
    });
    // the alarm is over: whoever is still on the way down goes on to the elevator
    // right where they are; whoever got out waits outside and comes back
    const rejoin = (p: Passenger, floor: number, to: number) => {
        p.state = "waiting";
        p.from = floor;
        p.to = to;
        p.dest = -1;
        p.evac = false;
        p.carId = null;
        p.place = null;
        p.slot = null;
        // those who come back from outside trickle in, they do not all arrive at once
        p.arriveMs = floor === 0 ? ARRIVE_MS + ((p.id * 7919) % 9000) : 0;
        // the cars stay in the lobby until the last one of them has walked in
        if (floor === 0) {
            sim.regroupMs = Math.max(sim.regroupMs, p.arriveMs + 2500);
        }
        p.waitedMs = 0;
        p.soothedMs = 0;
        p.snubs = 0;
        p.tease = 0;
        p.reactMs = 0;
        p.coffeed = false;
        p.coffeeMs = 0;
        p.charging = false;
        p.late = false;
        p.viaStairs = false;
        p.stairFloors = 0;
        p.stairPos = floor;
        p.side = coin(p.id, 3) ? "right" : "left";
    };
    sim.passengers.forEach(p => {
        if (p.evac && p.state === "exiting" && p.timer <= 0) {
            p.evac = false;
            if (p.dest > 0) {
                p.state = "outside";
            }
        }
        if (sim.alarmMs > 0) {
            return;
        }
        if (p.kind === "tech" && p.evac && p.fixCar >= 0 && p.state === "stairs") {
            // the alarm is over: the engineer turns round and climbs up again
            p.evac = false;
            p.from = Math.max(0, Math.round(p.stairPos));
            p.to = p.dest;
            if (p.from === p.to) {
                p.state = "repairing";
                p.timer = repairMs(sim);
            }
        } else if (p.kind === "tech" && p.state === "outside") {
            p.state = "leaving";
            p.from = 0;
            p.to = p.dest;
            p.stairPos = 0;
            p.timer = LEAVE_MS;
            p.evac = false;
        } else if (p.evac && (p.state === "leaving" || p.state === "stairs")) {
            // somebody halfway down the stairs: back to the elevator on this floor
            const floor =
                p.state === "stairs"
                    ? Math.max(0, Math.min(sim.floors - 1, Math.floor(p.stairPos + 1e-6)))
                    : p.from;
            const to = Math.min(p.dest, sim.floors - 1);
            if (to === floor) {
                // they are where they wanted to be
                p.evac = false;
                p.state = "exiting";
                p.viaStairs = true;
                p.exitSide = "left";
                p.to = floor;
                p.timer = EXIT_MS;
            } else {
                rejoin(p, floor, to);
            }
        } else if (p.state === "outside") {
            const to = Math.min(p.dest, sim.floors - 1);
            if (to <= 0) {
                p.state = "exiting"; // their floor is gone: they just go home
                p.timer = 0;
            } else {
                rejoin(p, 0, to);
            }
        }
    });
    sim.passengers = sim.passengers.filter(
        p => !(p.state === "exiting" && p.timer <= 0)
    );

    if (sim.powerMs > 0) {
        // the doors of a dead car that are still open (or half closed): whoever is inside runs out and takes the
        // stairs (people on wheels cannot, they stay and panic)
        sim.cars.forEach(car => {
            const floor = Math.round(car.pos);
            // the doors are the last thing that still works: a door that is moving finishes its move
            if (car.phase === "closing") {
                car.timer -= dtMs;
                if (car.timer <= 0) {
                    car.phase = "idle";
                }
                return;
            }
            if (car.phase === "opening") {
                car.timer -= dtMs;
                if (car.timer <= 0) {
                    car.phase = "open";
                    car.actionCd = 300;
                    car.dwell = 0;
                }
                return;
            }
            if (Math.abs(car.pos - floor) > 0.05 || car.phase !== "open") {
                return; // doors closed: whoever is inside stays and panics
            }
            sim.passengers.forEach(p => {
                if ((p.state === "riding" || p.state === "boarding") && p.carId === car.id && p.size <= 1 && p.kind !== "tech") {
                    p.state = "leaving";
                    p.fled = true;
                    p.fleeCar = car.id;
                    p.fleePlace = p.place || 0;
                    p.carId = null;
                    p.place = null;
                    p.slot = null;
                    p.from = floor;
                    p.stairPos = floor;
                    p.side = "left";
                    p.timer = LEAVE_FAR_MS; // a run across the lobby: it takes a while
                    p.viaStairs = true;
                }
            });
            // somebody who cannot get out (a wheelchair, the engineer) stays: nobody is left trapped behind open doors, they close
            if (sim.passengers.some(p => (p.state === "riding" || p.state === "boarding") && p.carId === car.id)) {
                car.phase = "closing";
                car.timer = DOOR_CLOSE_MS;
            }
        });
    }
    dispatch(sim);
    if (sim.powerMs <= 0) {
        sim.cars.forEach(car => (sim.egg && sim.egg.car === car.id ? undefined : stepCar(sim, car, dtMs)));
    }
    sim.cars.forEach(car => layoutCar(sim, car));

    return sim;
};

/** how much a car has on its plate: people inside count most */
const busyness = (sim: Sim, car: Car) => {
    const calls = Object.keys(sim.assign).filter(k => sim.assign[k] === car.id)
        .length;
    return (
        loadOf(sim, car.id) * 3 +
        calls +
        (car.phase === "idle" ? 0 : 0.5)
    );
};

const leastBusyCar = (sim: Sim, working = false): number => {
    let best = sim.cars.length - 1;
    let bestScore = Infinity;
    for (let i = sim.cars.length - 1; i >= 0; i--) {
        if (working && sim.cars[i].oos) {
            continue;
        }
        const score = busyness(sim, sim.cars[i]);
        if (score < bestScore) {
            best = i;
            bestScore = score;
        }
    }
    return best;
};

/** take a car out at once; passengers inside vanish with it, ids stay dense */
const removeCar = (sim: Sim, index: number) => {
    sim.passengers = sim.passengers.filter(
        p =>
            !(
                p.carId === index &&
                (p.state === "riding" || p.state === "boarding")
            )
    );
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === index) {
            delete sim.assign[key]; // dispatch gives these calls to others
        } else if (sim.assign[key] > index) {
            sim.assign[key]--;
        }
    });
    sim.passengers.forEach(p => {
        if (p.carId === index) {
            p.carId = null; // only the walk out of a gone car is left
        } else if (p.carId !== null && p.carId > index) {
            p.carId--;
        }
    });
    sim.passengers.forEach(p => {
        if (p.fixCar === index) {
            p.fixCar = -1;
        } else if (p.fixCar > index) {
            p.fixCar--;
        }
    });
    if (sim.expressId === index) {
        sim.expressId = -1;
    } else if (sim.expressId > index) {
        sim.expressId--;
    }
    if (sim.serviceId === index) {
        sim.serviceId = -1;
    } else if (sim.serviceId > index) {
        sim.serviceId--;
    }
    if (sim.express2Id === index) {
        sim.express2Id = -1;
    } else if (sim.express2Id > index) {
        sim.express2Id--;
    }
    sim.cars.splice(index, 1);
    sim.cars.forEach((c, i) => {
        c.id = i;
    });
};

/**
 * Change the size of the building while it is running.
 * Surplus cars disappear immediately (with their passengers), cars above a
 * new roof come down, people on removed floors walk away.
 */
export const resize = (sim: Sim, floors: number, numberOfCars: number) => {
    if (floors !== sim.floors) {
        sim.floors = floors;
        const top = floors - 1;
        sim.passengers = sim.passengers.filter(p => {
            if (p.from > top && (p.state === "waiting" || p.state === "boarding")) {
                return false;
            }
            if (p.state === "stairs") {
                p.to = Math.min(p.to, top);
                p.stairPos = Math.min(p.stairPos, top);
                return true;
            }
            if (p.state === "waiting" || p.state === "riding" || p.state === "boarding") {
                p.to = Math.min(p.to, top);
                if (p.state === "waiting" && p.to === p.from) {
                    return false;
                }
            }
            return true;
        });
        Object.keys(sim.assign).forEach(key => {
            if (parseKey(key).floor > top) {
                delete sim.assign[key];
            }
        });
    }

    // cars: new ones start on the ground floor, surplus ones are removed
    // right away: the least busy first, together with whoever is inside
    // and whatever calls were waiting for them
    while (sim.cars.length < numberOfCars) {
        sim.cars.push({
            id: sim.cars.length,
            pos: 0,
            vel: 0,
            dir: null,
            phase: "idle",
            timer: 0,
            actionCd: 0,
            dwell: 0,
            hold: 0,
            holdCd: 0,
            buzz: 0,
            oos: false,
            extra: [],
            called: false,
            svcTotal: 1,
            svcMs: 0,
            tech: false,
            failMs: 0,
            stinkMs: 0,
            homeRun: 0
        });
    }
    while (sim.cars.length > numberOfCars) {
        removeCar(sim, leastBusyCar(sim));
    }
};

/** put `count` new people on `from`, all heading to `to`; returns how many fit */
export const spawn = (
    sim: Sim,
    from: number,
    to: number,
    count: number,
    vip = false,
    kind: Kind = "person"
): number => {
    if (
        (!!sim.egg && kind !== "tech") ||
        (sim.alarmMs > 0 && kind !== "tech") ||
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= sim.floors ||
        to >= sim.floors
    ) {
        return 0;
    }
    const room =
        kind === "tech"
            ? 1
            : MAX_WAITING_PER_FLOOR -
        sim.passengers.filter(p => p.state === "waiting" && p.from === from)
            .length;
    const n = Math.max(0, Math.min(count, room));
    const groupId = sim.nextId;
    let hopperInGroup = false;
    for (let i = 0; i < n; i++) {
        sim.passengers.push({
            id: sim.nextId,
            kind,
            size: SIZE_OF[kind],
            complained: false,
            pushed: false,
            pushyMs: 0,
            // about one in four guests is the kind who reaches for the phone when kept waiting (decided by the id)
            phoneAt: kind === "person" && !vip && ((sim.nextId * 2654435761) >>> 0) % 100 < 26 ? 6000 + ((((sim.nextId * 2654435761) >>> 0) >>> 8) % 6000) : -1,
            phoneMs: 0,
            // only those heading to the ground floor jump (see the give-up), so the share is above the old 18%: as many jumps as before.
            // One jumper to a group at most (a group is fed up together: all of it over the railing would be a crowd)
            hopper: kind === "person" && !vip && !hopperInGroup && ((sim.nextId * 40503) >>> 0) % 100 < 21,
            phoned: false,
            bags: false,
            parcel: false,
            party: false,
            role: "",
            cleaner: false,
            paint: false,
            quarrelMs: 0,
            calmMs: 0,
            quarrelRole: 0,
            quarrelIdx: 0,
            jokeMs: 0,
            jokeTotal: 0,
            jokeIdx: 0,
            jokeRole: 0,
            sneezeMs: 0,
            scareMs: 0,
            sneezeFx: 0,
            quarrelled: false,
            fixCar: -1,
            evac: false,
            dest: -1,
            from,
            to,
            state: "waiting",
            carId: null,
            place: null,
            slot: null,
            ord: 0,
            timer: 0,
            waitedMs: 0,
            soothedMs: 0,
            coffeeMs: 0,
            coffeed: false,
            charging: false,
            arriveMs: ARRIVE_MS,
            late: false,
            // 60 - 109 s, different for everybody but reproducible
            // far trips make the stairs unattractive: wait longer for the elevator
            patienceMs:
                (PATIENCE_BASE_MS +
                    PATIENCE_PER_FLOOR_MS * Math.abs(to - from) +
                    (7000 + (((sim.nextId * 7919) % 15) - 7) * 3000)) *
                sim.patienceScale *
                sim.perks.patience *
                (vip ? 0.7 : 1) *
                (kind === "elder" ? 1.5 : 1) *
                (sim.heatMs > 0 ? 0.8 : 1) *
                (SIZE_OF[kind] > 1 ? 1.3 : shortHop(Math.abs(to - from))),
            rideMs: 0,
            group: groupId,
            snubs: 0,
            reactMs: 0,
            // a group stands together on one side and leaves together towards one side (a group of one: the same rule)
            side: coin(groupId, 3) ? "right" : "left",
            exitSide: coin(groupId, 11) ? "right" : "left",
            viaStairs: false,
            vip,
            cheers: 0,
            stairPos: from,
            stairFloors: 0,
            held: false,
            heldMs: 0,
            tease: 0,
            pokes: 0,
            pokeMood: null,
            pokeMs: 0
        });
        if (sim.passengers[sim.passengers.length - 1].hopper) {
            hopperInGroup = true;
        }
        sim.nextId++;
    }
    return n;
};

/**
 * A latecomer: somebody appears in sight of a car that stands open and runs
 * for it. Doors close a second after the last action, so without a hand on
 * the door (or polite riders) the car leaves and they watch it go.
 * Returns false when no car is open right now.
 */
export const spawnLatecomer = (sim: Sim, rnd: () => number = Math.random): boolean => {
    const open = sim.cars.filter(
        c =>
            c.phase === "open" &&
            Math.abs(c.pos - Math.round(c.pos)) < 0.05 &&
            !c.oos &&
            sim.alarmMs <= 0 &&
            loadOf(sim, c.id) < CAR_CAPACITY - 1
    );
    if (sim.floors < 2 || open.length === 0) {
        return false;
    }
    const car = open[Math.floor(rnd() * open.length)];
    const from = Math.round(car.pos);
    let to = Math.floor(rnd() * (sim.floors - 1));
    if (to >= from) {
        to++;
    }
    const id = sim.nextId;
    if (spawn(sim, from, to, 1) === 0) {
        return false;
    }
    const p = sim.passengers.find(x => x.id === id);
    if (p) {
        p.late = true;
        p.arriveMs = 700 + rnd() * 700; // some make it, some just miss it
        p.patienceMs *= LATE_PATIENCE; // he is in such a hurry that he has hardly any patience
    }
    return true;
};

/** an elderly guest waits in a lobby and says "no rush": the people next to him calm down. Returns how many. */
export const sayNoRush = (sim: Sim, elder: Passenger): number => {
    const line = waitingAt(sim, elder.from).filter(q => q.side === elder.side);
    const k = line.indexOf(elder);
    const near = line
        .map((q, i) => ({ q, d: Math.abs(i - k) }))
        .filter(x => x.q !== elder && x.q.arriveMs <= 0)
        .sort((a, b) => a.d - b.d)
        .slice(0, NO_RUSH_MAX);
    near.forEach(x => {
        x.q.soothedMs += x.q.patienceMs * NO_RUSH_SHARE;
    });
    return near.length;
};

/** put a person with a wheelchair, a stroller or a cart (or a naughty kid) on a floor */
export const spawnSpecial = (sim: Sim, kind: Kind, rnd: () => number = Math.random): boolean => {
    if (sim.floors < 2) {
        return false;
    }
    // wheels like the lobby: most of them come from or go to the ground floor
    let from = Math.floor(rnd() * sim.floors);
    let to = Math.floor(rnd() * sim.floors);
    if (rnd() < 0.6) {
        if (rnd() < 0.5) {
            from = 0;
        } else {
            to = 0;
        }
    }
    if (from === to) {
        to = (from + 1 + Math.floor(rnd() * (sim.floors - 1))) % sim.floors;
    }
    return spawn(sim, from, to, 1, false, kind) > 0;
};

/**
 * A car goes out of service for a while (inspection, stuck doors). It first
 * delivers whoever is inside. Never the only car. Returns its id or null.
 */
export const CALM_AFTER_REPAIR_MS = 60000;

export const breakDown = (sim: Sim, force = false, extra = false): number | null => {
    if (
        sim.cars.length < 2 ||
        (extra ? sim.cars.filter(c => c.oos).length >= sim.cars.length - 1 : sim.cars.some(c => c.oos || c.homeRun)) ||
        sim.alarmMs > 0 ||
        (sim.calmMs > 0 && !force)
    ) {
        return null;
    }
    const car = sim.cars[leastBusyCar(sim, extra)];
    car.oos = true;
    car.tech = false;
    car.called = false;
    car.failMs = 0;
    // with a maintenance contract the engineer sits in the building;
    // otherwise somebody has to be called out first
    car.svcMs = 0;
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === car.id) {
            delete sim.assign[key];
        }
    });
    return car.id;
};

/** the manager's job: click a broken car to call the engineer */
/** a car that has been taken out of service has finished its trip: empty and standing still */
/** The moment for a power cut: a car is on the move between floors with people inside (so that somebody is shut in a dead car, and the cut is seen and felt). */
export const powerReady = (sim: Sim): boolean =>
    sim.powerMs <= 0 &&
    sim.cars.some(c => c.phase === "moving" && !c.oos && sim.passengers.some(p => p.state === "riding" && p.carId === c.id && p.kind !== "tech"));

/** the player clicks the fuse box (ground floor, by the stairs): the breaker goes back in and the power is on again. false: there was no cut to end */
export const restorePower = (sim: Sim): boolean => {
    if (sim.powerMs <= 0 && !sim.powerHeld) {
        return false;
    }
    sim.powerHeld = false;
    sim.powerMs = 0;
    return true;
};

export const isDown = (sim: Sim, car: Car): boolean =>
    car.oos && !car.asleep && car.phase === "idle" && onboard(sim, car.id).length === 0;

export const callEngineer = (sim: Sim, carId: number): boolean => {
    const car = sim.cars[carId];
    if (!car || !isDown(sim, car) || car.called) {
        return false;
    }
    car.called = true;
    if (sim.collect && sim.perks.maintenance < 1) {
        sim.log.push({ kind: "callout", time: sim.time, id: carId });
    }
    // with a maintenance contract the engineer is in the building: he arrives much sooner
    car.svcTotal = car.svcMs = sim.perks.maintenance >= 1 ? 4000 : 14000;
    return true;
};

/** how long the engineer works at the car */
export const repairMs = (sim: Sim) => (sim.perks.maintenance >= 2 ? 6000 : 10000);

/**
 * The engineer comes from the lobby, climbs the stairs to the floor where the
 * car stands and repairs it. Then he goes back down.
 */
const sendTech = (sim: Sim, car: Car) => {
    const floor = Math.round(car.pos);
    spawn(sim, 0, floor > 0 ? floor : 1, 1, false, "tech");
    const p = sim.passengers[sim.passengers.length - 1];
    p.side = "left";
    p.arriveMs = 0;
    p.fixCar = car.id;
    if (floor > 0 && sim.cars.some(c => !c.oos && c.id !== car.id)) {
        // there is a free lift: he waits for it in the lobby like anybody else and rides up (no stairs)
        p.patienceMs = techWaitMs(floor); // no elevator for long: he takes the stairs (see the give-up in step: no penalty for him)
    } else if (floor > 0) {
        p.state = "leaving";
        p.timer = LEAVE_MS;
    } else {
        p.to = 0;
        p.state = "repairing";
        p.timer = REPAIR_WALK_MS + repairMs(sim); // he walks to the doors of the car first
    }
};

/** fire alarm: every car goes down, the waiting leave by the stairs */
export const startAlarm = (sim: Sim, ms = 18000) => {
    sim.alarmMs = ms;
    sim.assign = {};
    sim.cars.forEach(c => (c.extra = []));
    sim.passengers.forEach(p => {
        // the engineer goes down with everybody else and comes back afterwards
        if (
            p.kind === "tech" &&
            p.fixCar >= 0 &&
            (p.state === "stairs" || p.state === "repairing" || p.state === "leaving")
        ) {
            const floor =
                p.state === "stairs"
                    ? Math.max(0, Math.round(p.stairPos))
                    : p.state === "repairing"
                    ? p.from
                    : 0;
            p.dest = Math.max(1, Math.round(sim.cars[p.fixCar] ? sim.cars[p.fixCar].pos : floor));
            p.evac = true;
            if (floor === 0) {
                p.state = "exiting";
                p.exitSide = "left";
                p.timer = EXIT_MS;
            } else {
                if (p.state !== "stairs") {
                    p.stairPos = floor;
                }
                p.from = floor;
                p.to = 0;
                p.state = "stairs";
                p.viaStairs = true;
            }
            return;
        }
        if (p.state !== "waiting") {
            return;
        }
        p.coffeeMs = 0;
        p.charging = false;
        p.evac = true;
        p.dest = p.to;
        if (p.from === 0) {
            p.state = "exiting";
            p.carId = null;
            p.timer = EXIT_MS;
        } else {
            p.to = 0;
            p.state = "leaving";
            p.timer = p.side === "right" ? LEAVE_FAR_MS : LEAVE_MS;
        }
    });
    // the little scenes of the building (the cleaner, the painter, the caretaker ...) hear it too: see components/floor/scenes.tsx
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("lift-alarm-start"));
    }
};

/** somebody from a little scene (the cleaner, the painter, the caretaker ...) goes down with everybody else; he goes home, and the scene comes back later */
export const evacuateWorker = (sim: Sim, floor: number, kit: "paint" | "mop" | "plain") => {
    const alarm = sim.alarmMs;
    sim.alarmMs = 0; // (spawn refuses everybody but the engineer during an alarm)
    const n = spawn(sim, floor > 0 ? floor : 1, 0, 1);
    sim.alarmMs = alarm;
    if (!n) {
        return;
    }
    const p = sim.passengers[sim.passengers.length - 1];
    p.paint = kit === "paint";
    p.cleaner = kit === "mop";
    p.evac = true;
    p.dest = 0;
    p.arriveMs = 0;
    p.carId = null;
    if (floor === 0) {
        p.from = 0;
        p.state = "exiting";
        p.exitSide = "left";
        p.timer = EXIT_MS;
    } else {
        p.state = "leaving";
        p.to = 0;
        p.timer = LEAVE_MS;
    }
};

/**
 * The player sends a car to a floor. It is carried out as soon as possible:
 * the car that gets there first (an empty one at once, a loaded one after it
 * has delivered its riders, taking nobody new) runs there without stopping for
 * anything else. Only one at a time; the pause before the next one starts
 * when this one has been carried out.
 */
/** the car that already stands at this floor and serves it (doors open or closed, not moving), or -1 */
export const carStandingAt = (sim: Sim, floor: number): number => {
    const c = sim.cars.find(
        c => !c.oos && c.phase !== "moving" && Math.abs(c.pos - floor) < 0.05 && (expressLineOf(sim, c.id) === 0 || expressStops(sim, floor, expressLineOf(sim, c.id)))
    );
    return c ? c.id : -1;
};

export const prioritize = (sim: Sim, floor: number): boolean => {
    if (
        sim.alarmMs > 0 ||
        sim.priority ||
        sim.priorityCd > 0 ||
        floor < 0 ||
        floor >= sim.floors
    ) {
        return false;
    }
    // a car already stands at this floor: nothing to send, and the skill is not used up
    if (carStandingAt(sim, floor) >= 0) {
        return false;
    }
    // the car that would be there first
    let best = -1;
    let bestCost = Infinity;
    sim.cars.forEach(c => {
        if (c.oos) {
            return;
        }
        // the service elevator is not sent for the guests of ordinary cars
        if (c.id === serviceCarId(sim)) {
            return;
        }
        // the express car does not stop between the lobby and its hub
        if (expressLineOf(sim, c.id) > 0 && !expressStops(sim, floor, expressLineOf(sim, c.id))) {
            return;
        }
        const riders = riding(sim, c.id);
        let cost = Math.abs(c.pos - floor);
        if (onboard(sim, c.id).length > 0) {
            // first it has to deliver: its farthest rider, then on to the floor
            const far = riders.reduce((t, p) => (Math.abs(p.to - c.pos) > Math.abs(t - c.pos) ? p.to : t), c.pos);
            cost = Math.abs(far - c.pos) + Math.abs(far - floor) + 3;
        }
        if (cost < bestCost) {
            best = c.id;
            bestCost = cost;
        }
    });
    if (best < 0) {
        return false;
    }
    sim.priority = { floor, ms: PRIORITY_MS, car: best };
    // the car drops the calls it was going to answer
    Object.keys(sim.assign).forEach(key => {
        if (sim.assign[key] === best) {
            delete sim.assign[key];
        }
    });
    return true;
};

/** immutable copy that is safe to hand to React */
export const snapshot = (sim: Sim): Sim => ({
    ...sim,
    cars: sim.cars.map(c => ({ ...c })),
    passengers: sim.passengers.map(p => ({ ...p })),
    assign: { ...sim.assign }
});

export const passengerDirection = dirOf;


export type Mood =
    | "calm"
    | "bored"
    | "impatient"
    | "annoyed"
    | "angry"
    | "hopeful" // the car is almost here
    | "chatting" // waiting together with friends
    | "disappointed" // the car came but has no room / goes the other way
    | "frustrated" // second time in a row
    | "furious" // third time, or more
    | "happy"
    | "relieved"
    | "squeezed" // standing in a full car
    | "sleepy" // long ride
    | "tired" // out of breath after the stairs
    | "cheered" // the user said something kind and it helped
    | "scolding" // fed up with being bothered: tells the user off
    | "cursing" // really fed up: swears
    | "quitting" // gave up waiting and sighs: "stairs, then"
    | "stormoff" // gave up and is furious about it
    | "leaving"
    // reactions to the user poking them
    | "lifted"
    | "surprised"
    | "curious"
    | "playful"
    | "flattered"
    | "amused"
    | "confused"
    | "unamused"
    | "eyeroll"
    | "irritated"
    | "dizzy"
    | "rushing"
    | "coffee" // a coffee break in the lobby
    | "pushy" // trying to squeeze into a full car
    | "working" // the engineer
    | "naughty" // a kid who has pressed a handful of buttons
    | "balloon" // a kid whose balloon has just flown away
    | "shush" // the dog walker hushes the dog
    | "complaining" // somebody on wheels out of patience: stays and complains
    | "arguing" // a quarrel in line: this one is speaking
    | "glaring" // a quarrel in line: listening
    | "makeup" // a quarrel in line: making up
    | "jumper" // fed up on the first floor, on the way to the railing
    | "jumping" // in the air
    | "stink" // gets into a car that smells
    | "worried" // a little impatient: not annoyed yet, only worried (half of the people)
    | "yawning" // a long ride
    | "crying" // stuck in a dead car, in tears
    | "cool" // has just jumped into a car in the last second
    | "yum" // a coffee, with relish
    | "joking" // a joke in line: this one is speaking
    | "laughing" // the end of the joke
    | "sneezing" // the sniffler: the sneeze
    | "embarrassed" // the sniffler: after the sneeze
    | "offended" // the people around a sneeze
    | "toot" // the smelly guest, the moment he lets one go
    | "fleeing" // ran out of a dead car and takes the stairs (not the same as being stuck inside)
    | "phone" // looking at the phone while waiting or riding
    | "panic" // stuck in a dead car, or running from it
    | "cutting" // a parent with a stroller pushing to the front // sprinting for a car that is about to leave
    // the new surprises (SCENES_PLAN.md)
    | "sleepwalk" // the sleepwalker: eyes shut, mumbling in his sleep
    | "whisper" // next to the sleepwalker: "Shh, don't wake him!"
    | "aww" // the lost cat is home
    | "catspot" // a cat runs past the line
    | "sniffing" // a pizza goes past: "Mmm, pizza!"
    | "drilled" // the neighbor drills behind the wall
    | "drip" // it drips from the ceiling
    | "bell" // the cyclist rings his bell
    | "woke"; // the sleepwalker, woken up: "Where... am I?"

// The music lover (big headphones) does not care: the wait, the line and the empty patience bar do not move him. Only a real reason
// (the power cut, a smell, a sneeze...) shows on his face, and now and then (rarely) he is annoyed like everybody else.
const MUSIC_NEGATIVE: Mood[] = [
    "impatient", "annoyed", "angry", "frustrated", "furious", "disappointed", "irritated", "worried", "quitting", "stormoff", "cursing",
    "scolding", "jumper", "complaining", "glaring", "arguing", "unamused", "eyeroll", "tired", "squeezed", "confused", "dizzy"
];
const MUSIC_GRUMP_PERCENT = 5; // the share of his time (in slices of 6 s) in which he is as annoyed as anybody
const musicMood = (sim: Sim, p: Passenger, mood: Mood): Mood => {
    if (p.role !== "music" || MUSIC_NEGATIVE.indexOf(mood) < 0) {
        return mood;
    }
    const slice = Math.floor(sim.time / 6000);
    if (((Math.imul(p.id + 1, 2654435761) ^ Math.imul(slice + 1, 40503)) >>> 0) % 100 < MUSIC_GRUMP_PERCENT) {
        return mood;
    }
    return p.id % 3 === 0 ? "happy" : "calm"; // he nods to the beat
};

/** how a person feels right now; drives faces and body language */
export const moodOf = (sim: Sim, p: Passenger): Mood => yawnMood(p, santaMood(p, musicMood(sim, p, plainMoodOf(sim, p))));

/** a person who feels like this may yawn; whoever is cross or busy keeps his face. A yawn is only for the eyes: it changes no patience and no time */
export const YAWNABLE: Mood[] = ["calm", "bored", "chatting", "tired", "sleepy", "worried", "impatient"];
const yawnMood = (p: Passenger, mood: Mood): Mood => (p.yawnMs !== undefined && p.yawnMs > 0 && YAWNABLE.indexOf(mood) >= 0 ? "yawning" : mood);

// Santa is never shown with a negative face: whatever the wait or the ride would do to anybody else, he stays cheerful or at least calm.
// ("quitting"/"stormoff" stay: StickMan.tsx draws them as the smiling "santastairs")
const SANTA_NEGATIVE: Mood[] = MUSIC_NEGATIVE.concat(["frustrated", "furious", "sleepy", "yawning", "offended", "arguing", "glaring", "pushy", "cutting", "naughty", "panic", "crying", "fleeing", "stink", "toot", "embarrassed", "lifted", "balloon"] as Mood[]).filter(m => m !== "quitting" && m !== "stormoff");
const santaMood = (p: Passenger, mood: Mood): Mood =>
    p.kind === "santa" && SANTA_NEGATIVE.indexOf(mood) >= 0 ? (p.id % 2 === 0 ? "happy" : "calm") : mood;

/** the other one of the two who are talking */
const jokeMate = (sim: Sim, p: Passenger): Passenger | undefined => sim.passengers.find(q => q !== p && q.jokeMs > 0 && q.jokeIdx === p.jokeIdx && q.jokeRole !== p.jokeRole);

const quarrelMate = (sim: Sim, p: Passenger): Passenger | undefined => sim.passengers.find(q => q !== p && q.quarrelMs > 0 && q.quarrelIdx === p.quarrelIdx && q.quarrelRole !== p.quarrelRole);

// an argument with the neighbor: they speak by turns, then they make up
const quarrelMood = (p: Passenger): Mood => {
    const stage = quarrelStage(p);
    return stage.peace ? "makeup" : stage.speaking ? "arguing" : "glaring";
};

// a joke told in line: they speak by turns (the one who is not speaking just listens), at the end both laugh
const jokeMood = (p: Passenger): Mood => {
    const stage = jokeStage(p.jokeIdx, p.jokeTotal - p.jokeMs);
    const talk = isChat(p.jokeIdx); // an ordinary talk: a friendly face for the one who speaks, nobody laughs at the end
    return stage.laugh ? (talk ? "calm" : "laughing") : stage.k % 2 === p.jokeRole ? (talk ? "chatting" : "joking") : "calm";
};

const plainMoodOf = (sim: Sim, p: Passenger): Mood => {
    if (p.role === "gas" && p.pokeMood === "toot" && p.pokeMs > 0) {
        return "toot";
    }
    if (p.role === "sniffle" && p.sneezeFx > 0 && !p.held && (p.state === "waiting" || p.state === "riding")) {
        return p.sneezeFx > SNEEZE_FX_MS - 1000 ? "sneezing" : "embarrassed";
    }
    if ((p.kind === "tech" && (p.state === "repairing" || p.state === "stairs" || p.state === "leaving")) || (p.role === "plumber" && (p.state === "stairs" || p.state === "leaving"))) {
        return "working";
    }
    if (p.sleeping && !p.held && (p.pokeMs <= 0 || !p.pokeMood) && (p.state === "waiting" || p.state === "riding" || p.state === "boarding" || p.state === "exiting")) {
        return "sleepwalk";
    }
    // the engineer is on his way to work, not a guest on a long ride: no boredom, no yawning, no sleep
    const techBusy = p.kind === "tech" && p.state !== "outside";
    if (
        p.state !== "leaving" &&
        p.state !== "exiting" &&
        p.state !== "stairs"
    ) {
        if (p.held) {
            return p.kind === "santa" ? "laughing" : p.role === "sleeper" ? "panic" : "lifted"; // Santa laughs when he is picked up; the sleepwalker wakes up in the air, frightened
        }
        if (p.pokeMs > 0 && p.pokeMood) {
            return p.pokeMood;
        }
    }
    if (techBusy && p.reactMs <= 0 && p.arriveMs <= 0) {
        return "working";
    }
    // a power cut: the people in the dead cars panic, and the ones who run out are still frightened
    if (p.fled && (p.state === "leaving" || p.state === "stairs") && p.stairFloors < 2) {
        return "fleeing";
    }
    if (sim.powerMs > 0 && (p.state === "riding" || p.state === "boarding") && p.kind !== "tech") {
        return p.id % 3 === 0 ? "crying" : "panic"; // some of them cry
    }
    switch (p.state) {
        case "leaving":
            if (p.hop) {
                return p.timer <= JUMP_MS ? "jumping" : "jumper";
            }
            return p.snubs >= 2 || p.tease >= 4 ? "stormoff" : "quitting";
        case "boarding":
            if (p.late) {
                return "cool"; // made it just in time
            }
            return p.waitedMs > 30000 ? "relieved" : "happy";
        case "stairs":
            return p.stairFloors >= 3 ? "tired" : "calm";
        case "exiting":
            if (p.kind === "kid" && p.balloonGone) {
                return "balloon";
            }
            if (p.hop) {
                return "dizzy";
            }
            if (p.viaStairs) {
                return p.stairFloors >= 4 ? "tired" : "relieved";
            }
            {
                // getting out shows what the trip was like; every fifth person just walks off with a plain face
                const r = p.id % 5;
                if (r === 0) {
                    return "calm";
                }
                if (p.late) {
                    return "cool"; // the latecomer who made it
                }
                if (p.snubs >= 2 || p.tease >= 3) {
                    return "annoyed";
                }
                if (p.rideMs > 25000) {
                    return r === 1 ? "yawning" : "tired";
                }
                if (p.waitedMs > 30000) {
                    return r === 1 ? "relieved" : "annoyed";
                }
                return r <= 2 ? "calm" : "happy";
            }
        case "riding": {
            const car = sim.cars[p.carId === null ? -1 : p.carId];
            if (p.kind === "kid" && car && car.extra.length > 0) {
                return "naughty";
            }
            if (p.quarrelMs > 0) {
                return quarrelMood(p);
            }
            if (p.jokeMs > 0) {
                return jokeMood(p); // the two have boarded together: the joke goes on in the cabin
            }
            if (p.late && p.rideMs < 4500) {
                return "cool";
            }
            if (car && loadOf(sim, car.id) >= CAR_CAPACITY) {
                return "squeezed";
            }
            if (p.rideMs > 35000) {
                return "impatient";
            }
            if (p.phoneAt > 0 && p.rideMs > 10000 && p.rideMs <= 40000) {
                return "phone"; // nobody to talk to: the phone, instead of sleeping
            }
            // a long ride: mostly plain boredom, a yawn only now and then, a real sleep is rare
            return p.rideMs > 18000 ? (p.id % 4 === 0 ? "sleepy" : p.id % 4 === 1 ? "yawning" : "bored") : "calm";
        }
        default:
            break;
    }

    // still walking in from outside
    if (p.arriveMs > 0) {
        return p.late && p.reactMs <= 0 ? "rushing" : p.reactMs > 0 ? "disappointed" : "calm";
    }

    // squeezing into a full car
    if (p.pushyMs > 0) {
        return p.kind === "stroller" ? "cutting" : "pushy";
    }

    // a coffee break
    if (p.coffeeMs > 0 && p.reactMs <= 0) {
        return p.charging ? "calm" : p.id % 3 === 0 ? "yum" : "coffee"; // at the outlet the phone in the hand is the one on the cable
    }

    // somebody on wheels who has run out of patience: no stairs for them, so they stay and complain, loudly, until a car comes
    if (p.complained && p.state === "waiting") {
        return "complaining";
    }

    // a car has just left without this person
    if (p.reactMs > 0) {
        return p.snubs >= 3
            ? "furious"
            : p.snubs === 2
            ? "frustrated"
            : "disappointed";
    }

    const carHere = sim.cars.find(
        c =>
            (c.phase === "opening" || c.phase === "open") &&
            Math.round(c.pos) === p.from
    );
    if (carHere) {
        const full = loadOf(sim, carHere.id) >= CAR_CAPACITY;
        const wrongWay =
            riding(sim, carHere.id).length > 0 && carHere.dir !== dirOf(p);
        if (full || wrongWay) {
            return "disappointed";
        }
        return "happy"; // the car is here and it will take me
    }

    // the assigned car is close and coming
    const coming = sim.assign[callKey(p.from, dirOf(p))];
    if (coming !== undefined && sim.cars[coming]) {
        const c = sim.cars[coming];
        if (c.phase === "moving" && Math.abs(c.pos - p.from) <= 2.5) {
            return "hopeful";
        }
    }

    if (p.quarrelMs > 0) {
        return quarrelMood(p);
    }

    if (p.jokeMs > 0) {
        return jokeMood(p);
    }

    // looking at the phone while waiting
    if (p.phoneMs > 0) {
        return "phone";
    }

    // annoyance follows the same patience bar the player sees: the face is
    // calm while the bar is full and furious as it runs out, whatever this
    // person's own patience is
    const used = 1 - patienceLeft(p, sim);
    if (used < 0.12) {
        return friendsWaiting(sim, p) ? "chatting" : "calm";
    }
    if (used < 0.3) {
        return friendsWaiting(sim, p) ? "chatting" : "bored";
    }
    if (used < 0.55) {
        // half of them are only worried at this point (the face 😒 was too common)
        return p.id % 2 === 0 ? "worried" : "impatient";
    }
    if (used < 0.8) {
        return "annoyed";
    }
    return "angry";
};

const friendsWaiting = (sim: Sim, p: Passenger) =>
    sim.passengers.some(
        q => q.id !== p.id && q.group === p.group && q.state === "waiting"
    );


/**
 * the user holds the doors of a car: they stay open a while longer (or open
 * again if they were just closing). Returns false while it cools down.
 */
export const holdDoors = (sim: Sim, carId: number): boolean => {
    const car = sim.cars[carId];
    if (
        !car ||
        car.holdCd > 0 ||
        !(
            car.phase === "open" ||
            car.phase === "opening" ||
            car.phase === "closing"
        )
    ) {
        return false;
    }
    if (car.phase === "closing") {
        car.phase = "opening";
        car.timer = DOOR_OPEN_MS;
    }
    car.hold = sim.perks.holdMs;
    car.holdCd = sim.perks.holdCooldownMs;
    return true;
};

export const ALL_MOODS: Mood[] = [
    "calm", "bored", "impatient", "annoyed", "angry", "hopeful", "chatting",
    "disappointed", "frustrated", "furious", "happy", "relieved", "squeezed",
    "sleepy", "tired", "cheered", "scolding", "cursing", "quitting", "stormoff", "lifted", "surprised", "curious",
    "playful", "flattered", "amused", "confused", "unamused", "eyeroll",
    "irritated", "dizzy", "rushing", "coffee", "pushy", "working", "naughty", "cutting", "panic", "fleeing", "phone",
    "arguing", "glaring", "makeup", "jumper", "jumping", "balloon", "complaining", "stink", "toot",
    "worried", "yawning", "crying", "cool", "yum", "joking", "laughing", "sneezing", "embarrassed", "offended"
];

export type PokeAction = "click" | "lift" | "drop";

// What a person answers to being bothered. The first pokes are met with
// curiosity or humour; the more recently and the more often someone was
// teased, the grumpier the answer gets.
const POKE_PLAIN: Mood[][] = [
    ["surprised", "curious", "playful", "flattered", "amused"],
    ["confused", "unamused", "amused", "eyeroll"],
    ["irritated", "eyeroll", "annoyed"],
    ["angry", "frustrated", "annoyed"],
    ["furious"]
];
const POKE_DROP: Mood[][] = [
    ["dizzy", "amused", "playful"],
    ["dizzy", "unamused", "confused"],
    ["irritated", "dizzy"],
    ["angry", "frustrated"],
    ["furious"]
];
const CHEERED: Mood[] = ["cheered", "flattered", "cheered", "playful"];
const SCOLDED: Mood[][] = [
    ["scolding", "eyeroll"],
    ["scolding", "eyeroll"],
    ["scolding", "irritated"],
    ["cursing", "angry"],
    ["cursing", "furious"]
];
const REACTION_MS = 2400;

/** how much of their patience a waiting person has left, 0..1 */
export const patienceLeft = (p: Passenger, sim: Sim): number =>
    Math.max(
        0,
        Math.min(
            1,
            1 -
                (effectiveWait(p) +
                    (p.snubs * 10000 + p.tease * 5000) * sim.perks.calm) /
                    p.patienceMs
        )
    );

/** kind words this person would still accept (not counting a bad moment) */
export const cheersLeft = (p: Passenger): number =>
    Math.max(0, MAX_CHEERS - p.cheers);

const teaseLevel = (tease: number) =>
    tease < 1.6 ? 0 : tease < 3.2 ? 1 : tease < 5 ? 2 : tease < 7 ? 3 : 4;

/** the user clicked, picked up or put down somebody */
const SANTA_POKE_MOODS: Mood[] = ["laughing", "cheered", "flattered", "laughing"];
export const poke = (sim: Sim, id: number, action: PokeAction): Mood | null => {
    const p = sim.passengers.find(q => q.id === id);
    if (
        !p ||
        p.role.indexOf("egg") === 0 ||
        p.state === "exiting" ||
        p.state === "leaving" ||
        p.state === "stairs"
    ) {
        return null;
    }
    // Santa takes everything with a laugh and a kind word: teasing never touches his patience (only the waiting does), nobody scolds him, he is not cheered up either (nothing to soothe)
    if (p.kind === "santa") {
        p.pokes++;
        p.held = action === "lift";
        p.heldMs = 0;
        p.pokeMood = action === "lift" ? null : SANTA_POKE_MOODS[(p.id * 3 + p.pokes) % SANTA_POKE_MOODS.length];
        p.pokeMs = action === "lift" ? 0 : REACTION_MS;
        return action === "lift" ? "laughing" : p.pokeMood;
    }
    if (p.sleeping) {
        // the sleepwalker wakes up (a click or a lift): ashamed, and he goes straight home now. It is no kind word and no teasing.
        p.sleeping = false;
        p.swayMs = 0; // woken on the wrong floor: no more swaying, he calls the car home at once
        if (p.back && p.state === "waiting" && p.from !== p.back.to) {
            p.to = p.back.to;
        } else if (p.back && p.state === "waiting" && action === "click") {
            // woken on his own floor before the ride: he walks straight back into his flat
            p.state = "exiting";
            p.to = p.from;
            p.timer = EXIT_MS;
            p.exitSide = p.side;
        }
        // (lifted on his own floor before the ride, he keeps the way home: put down, he goes in, see the drop below)
        if (p.back && (p.to === p.back.to || p.state === "exiting")) {
            p.back = undefined;
        }
        p.held = action === "lift";
        p.heldMs = 0;
        p.pokeMood = action === "lift" ? null : "woke";
        p.pokeMs = action === "lift" ? 0 : REACTION_MS;
        p.pokes++;
        return action === "lift" ? "panic" : "woke";
    }
    if (p.role === "sleeper" && action === "drop") {
        // put down after the fright: ashamed ("Where... am I?")
        p.held = false;
        if (p.back && p.state === "waiting" && p.from === p.back.to) {
            // he was still on his own floor: he walks back into his flat
            p.state = "exiting";
            p.to = p.from;
            p.timer = EXIT_MS;
            p.exitSide = p.side;
            p.back = undefined;
        }
        p.pokeMood = "woke";
        p.pokeMs = REACTION_MS;
        return "woke";
    }
    if (action === "lift") {
        p.held = true;
        p.heldMs = 0;
        p.tease += 1.2;
        p.pokes++;
        p.pokeMood = null;
        p.pokeMs = 0;
        if (p.hand !== undefined) {
            // the two who held hands: the hands let go, and the other one reaches after the one in the air
            sim.passengers.forEach(q => {
                if (q !== p && q.group === p.group && q.hand !== undefined && q.state === "waiting") {
                    q.pokeMood = "surprised";
                    q.pokeMs = REACTION_MS;
                }
            });
        }
        return "lifted";
    }
    // a click on the lost cat (or the one in the lady's arms) gets a meow and a heart (SCENES_PLAN.md): neither a kind word nor teasing
    if (action === "click" && p.pet) {
        p.held = false;
        p.pokeMood = "aww";
        p.pokeMs = REACTION_MS;
        return p.pokeMood;
    }
    // a click on the dog walker is for the dog, never a kind word for the owner: it calms the dog, and while the dog is quiet
    // a click does nothing at all
    if (action === "click" && p.role === "dog" && p.state === "waiting") {
        if (p.calmMs > 0) {
            return null;
        }
        p.held = false;
        p.calmMs = DOG_CALM_MS;
        p.pokeMood = "shush";
        p.pokeMs = REACTION_MS;
        return p.pokeMood;
    }
    p.held = false;
    // a kid counts his own clicks: the first two use up his kind words, the next one only annoys him as usual,
    // and the fourth click makes him let go of the balloon (his reaction is the lost-balloon one)
    if (action === "click" && p.kind === "kid" && !p.balloonGone) {
        p.kidClicks = (p.kidClicks || 0) + 1;
        if (p.kidClicks === 4) {
            p.balloonDue = true;
            p.pokes++;
            p.pokeMood = "balloon";
            p.pokeMs = REACTION_MS;
            return p.pokeMood;
        }
    }
    const waiting = action === "click" && p.state === "waiting";
    // a friendly word to somebody who is not yet fed up: waits a little longer
    const cheered =
        waiting && p.tease < CHEER_TEASE_LIMIT && p.cheers < MAX_CHEERS;
    if (cheered) {
        p.cheers++;
        p.soothedMs += Math.max(CHEER_BONUS_MS, p.patienceMs * CHEER_BONUS_SHARE);
    }
    // a kind word is not teasing: it does not eat into the patience it just gave
    if (!cheered) {
        p.tease += (action === "drop" ? 0.6 : 1) * sim.perks.calm;
    }
    p.pokes++;
    const level = teaseLevel(p.tease);
    // it worked: thankful. It did not (used up or too soon): they tell the user off
    const pool = cheered
        ? CHEERED
        : waiting
        ? SCOLDED[level]
        : (action === "drop" ? POKE_DROP : POKE_PLAIN)[level];
    // the cyclist is cheered like anybody (twice at most), and says thank you with two rings of his bell
    p.pokeMood = cheered && p.role === "cyclist" ? "bell" : pool[(p.id * 3 + p.pokes) % pool.length];
    p.pokeMs = REACTION_MS;
    return p.pokeMood;
};
