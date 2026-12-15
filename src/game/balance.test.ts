import {
    createSim,
    step,
    spawn,
    spawnLatecomer,
    spawnSpecial,
    breakDown,
    startAlarm,
    poke,
    patienceLeft,
    resize,
    Sim,
    Kind
} from "../simulation/engine";
import { LEVELS } from "./levels";
import {
    newGame,
    applyEvent,
    checkEnd,
    newArrival,
    perksFor,
    priceOf,
    UPGRADES,
    crowdAt,
    netPerSecond,
    DIFFICULTIES,
    Difficulty,
    GameState
} from "./game";

// A headless player: the same rules as Game.tsx, with three kinds of players.
// It is a balance probe more than a test: set BALANCE=1 to see the table.

const seeded = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
};

type Skill = "passive" | "shopper" | "active";
const BUY_ORDER = ["car", "doors", "indicator", "coffee", "sensor", "music", "maintenance", "parking", "vipkey"];

const STRATS: { [k: string]: string[] } = {
    lifts: ["car", "car", "doors", "car", "doors", "doors", "parking", "maintenance", "maintenance"],
    lobby: ["coffee", "music", "indicator", "coffee", "music", "sensor", "indicator", "coffee", "indicator"],
    mixed: ["car", "indicator", "coffee", "doors", "car", "music", "sensor", "coffee", "maintenance", "car", "doors", "parking", "indicator"]
};

const play = (levelIndex: number, diff: Difficulty, skill: Skill, seed: number, strat = "mixed") => {
    const level = LEVELS[levelIndex];
    const rnd = seeded(seed);
    const sim: Sim = createSim(level.floors, level.cars);
    sim.patienceScale = level.patienceScale * DIFFICULTIES[diff].patience;
    sim.collect = true;
    const g: GameState = newGame(level, diff);
    sim.perks = perksFor(g.bought);
    const queue = STRATS[strat].slice();
    let alarmDone = false;
    let lastCheer = -9999;
    const limit = (level.durationS || 900) * 1000;
    const TICK = 250;
    for (let ms = 0; ms < limit && g.status === "playing"; ms += TICK) {
        for (let k = 0; k < TICK; k += 50) {
            step(sim, 50);
        }
        const t = sim.time / 1000;
        sim.log.splice(0).forEach(e => applyEvent(g, e));
        const perTick = ((crowdAt(level, t) * DIFFICULTIES[diff].crowd) / 60000) * TICK;
        if (t < 0.6 || rnd() < perTick) {
            const a = newArrival(level, rnd, t);
            spawn(sim, a.from, a.to, a.count);
        }
        if (level.vipEveryS && t > 12 && rnd() < TICK / (level.vipEveryS * 1000)) {
            const a = newArrival(level, rnd);
            spawn(sim, a.from, a.to, 1, true);
        }
        sim.cars.forEach(c => {
            if (c.phase === "open" && t > 6 && rnd() < 0.02) {
                spawnLatecomer(sim, rnd);
            }
        });
        if (levelIndex >= 1 && rnd() < TICK / 38000) {
            const kinds: Kind[] = levelIndex >= 2 ? ["wheelchair", "stroller", "cart"] : ["wheelchair", "stroller"];
            spawnSpecial(sim, kinds[Math.floor(rnd() * kinds.length)], rnd);
        }
        if (levelIndex >= 2 && rnd() < TICK / 70000) {
            spawnSpecial(sim, "kid", rnd);
        }
        if (levelIndex >= 2 && rnd() < TICK / (75000 * (1 + 0.5 * (g.bought.maintenance || 0)))) {
            breakDown(sim);
        }
        if (levelIndex >= 4 && !alarmDone && t > 30 && rnd() < TICK / 100000) {
            startAlarm(sim);
            alarmDone = level.durationS > 0;
        }
        g.coins = Math.max(0, g.coins + (netPerSecond(g, sim.cars.length) * TICK) / 1000);

        if (skill !== "passive") {
            // a shopping list, strictly in order: save up for the head of it
            while (queue.length) {
                const up = UPGRADES.find(u => u.id === queue[0])!;
                const price = priceOf(g, up, sim.cars.length, 6);
                if (price === null) {
                    queue.shift();
                    continue;
                }
                if (g.coins >= price) {
                    g.coins -= price;
                    g.bought[up.id] = (g.bought[up.id] || 0) + 1;
                    sim.perks = perksFor(g.bought);
                    if (up.id === "car") {
                        resize(sim, level.floors, sim.cars.length + 1);
                    }
                    queue.shift();
                    continue;
                }
                break;
            }
        }
        if (skill === "active" && ms - lastCheer > 1200) {
            const p = sim.passengers
                .filter(q => q.state === "waiting" && q.arriveMs <= 0 && patienceLeft(q, sim) < 0.3 && q.cheers < 2)
                .sort((a, b) => patienceLeft(a, sim) - patienceLeft(b, sim))[0];
            if (p) {
                poke(sim, p.id, "click");
                lastCheer = ms;
            }
        }
        checkEnd(g, level, t);
    }
    return { g, t: sim.time / 1000, cars: sim.cars.length };
};

// slow (minutes): run with BALANCE=1
(process.env.BALANCE ? test : test.skip)("balance probe: passive, shopping and active players on every level", () => {
    const rows: string[] = [];
    const wins: { [k: string]: number } = {};
    LEVELS.forEach((level, li) => {
        (["easy", "normal", "hard"] as Difficulty[]).forEach(diff => {
            (["passive", "shopper", "active"] as Skill[]).forEach(skill => {
                let won = 0;
                let sat = 0;
                let stars = 0;
                let surv = 0;
                const N = 3;
                for (let s = 1; s <= N; s++) {
                    const r = play(li, diff, skill, s * 977 + li);
                    won += r.g.status === "won" ? 1 : 0;
                    sat += r.g.satisfaction;
                    stars += r.g.stars;
                    surv += r.t;
                }
                wins[`${li}-${diff}-${skill}`] = won / N;
                rows.push(
                    `${level.id.padEnd(13)} ${diff.padEnd(6)} ${skill.padEnd(8)} win ${won}/${N}  sat ${(sat / N).toFixed(0).padStart(3)}  stars ${(stars / N).toFixed(1)}  ${level.durationS ? "" : "survived " + (surv / N).toFixed(0) + "s"}`
                );
            });
        });
    });
    if (process.env.BALANCE) {
        // eslint-disable-next-line no-console
        console.log(rows.join("\n"));
    }
    expect(rows.length).toBe(LEVELS.length * 9);
}, 600000);

test("balance debug", () => {
    if (!process.env.DBG) {
        return;
    }
    const out: string[] = [];
    [1, 2, 4].forEach(li => {
        (["passive", "shopper", "active"] as Skill[]).forEach(skill => {
            const r = play(li, "normal", skill, 5);
            out.push(`${LEVELS[li].id} ${skill} delivered ${r.g.delivered}/${LEVELS[li].goal} gaveUp ${r.g.gaveUp} cars ${r.cars} coins ${Math.round(r.g.coins)} bought ${JSON.stringify(r.g.bought)}`);
        });
    });
    // eslint-disable-next-line no-console
    console.log(out.join("|"));
}, 300000);

test("strategy probe", () => {
    if (!process.env.STRAT) {
        return;
    }
    const out: string[] = [];
    [1, 2, 3, 5].forEach(li => {
        Object.keys(STRATS).forEach(st => {
            let d = 0, sat = 0, w = 0;
            for (let sd = 1; sd <= 4; sd++) {
                const r = play(li, "normal", "active", sd * 31 + li, st);
                d += r.g.delivered; sat += r.g.satisfaction; w += r.g.status === "won" ? 1 : 0;
            }
            out.push(`${LEVELS[li].id} ${st} delivered ${d / 4}/${LEVELS[li].goal} sat ${Math.round(sat / 4)} wins ${w}/4`);
        });
    });
    // eslint-disable-next-line no-console
    console.log(out.join("|"));
}, 500000);
