import { createSim, spawn, step, poke, Sim } from "../simulation/engine";
import {
    EggSceneId,
    WIERTLA_LOW,
    WINDA_LINES,
    WIERTLA_LINES,
    clearForEgg,
    eggFloors,
    eggSaying,
    nextEgg,
    setEggOff,
    setEggsAllOff,
    startEgg,
    stepEgg
} from "./easteregg";
import { setLang } from "../i18n";

const run = (sim: Sim, ms: number, each?: () => void) => {
    for (let t = 0; t < ms; t += 50) {
        step(sim, 50);
        stepEgg(sim, 50);
        if (each) {
            each();
        }
    }
};
beforeEach(() => setLang("pl"));
afterAll(() => setLang("en"));

test("the easter eggs are played only in Polish", () => {
    setLang("en");
    expect(startEgg(createSim(9, 2), "winda")).toBe(false);
    expect(nextEgg([])).toBeUndefined();
});

test("they wait in a queue: one after another, leaving out those turned off (the lab still plays them)", () => {
    expect(nextEgg([])).toBe("winda");
    expect(nextEgg(["winda"])).toBe("wiertla");
    expect(nextEgg(["winda", "wiertla"])).toBeUndefined();
    setEggOff("winda", true);
    expect(nextEgg([])).toBe("wiertla");
    expect(startEgg(createSim(9, 2), "winda")).toBe(false);
    expect(startEgg(createSim(9, 2), "winda", true)).toBe(true);
    setEggOff("winda", false);
    setEggsAllOff(true);
    expect(nextEgg([])).toBeUndefined();
    expect(startEgg(createSim(9, 2), "wiertla")).toBe(false);
    setEggsAllOff(false);
});

test.each(["winda", "wiertla"] as EggSceneId[])("%s needs a tall enough, empty building, and nobody comes in while it lasts", scene => {
    expect(startEgg(createSim(eggFloors(scene) - 1, 2), scene)).toBe(false);
    const sim = createSim(eggFloors(scene), 2);
    spawn(sim, 0, 2, 1);
    expect(startEgg(sim, scene)).toBe(false);
    clearForEgg(sim);
    expect(startEgg(sim, scene)).toBe(true);
    expect(spawn(sim, 0, 2, 1)).toBe(0);
});

test.each(["winda", "wiertla"] as EggSceneId[])("%s: the car is called only when the man has walked up to it", scene => {
    const sim = createSim(eggFloors(scene), 2);
    sim.cars.forEach(c => (c.pos = 2));
    startEgg(sim, scene);
    let walking = 0;
    run(sim, 30000, () => {
        const p1 = sim.passengers.find(p => p.role === "egg1");
        if (p1 && p1.arriveMs > 0) {
            walking++;
            expect(sim.cars[sim.egg!.car].pos).toBe(2);
        }
    });
    expect(walking).toBeGreaterThan(0);
});

const finished = (sim: Sim) => {
    expect(sim.egg).toBeUndefined();
    expect(sim.passengers).toEqual([]);
    expect(sim.cars.some(c => c.oos || c.asleep)).toBe(false);
    expect(sim.log).toEqual([]);
    expect(spawn(sim, 0, 1, 1)).toBe(1);
};

test.each([3, 6, 13])("winda: Adaś gets in on the ground floor, the neighbour from the right on the first, three lines, both ride up and leave (%i floors)", floors => {
    const sim = createSim(floors, 2);
    sim.collect = true;
    expect(startEgg(sim, "winda")).toBe(true);
    const lines: number[] = [];
    let second = "";
    let top = 0;
    run(sim, 60000, () => {
        const s = sim.egg ? eggSaying(sim.egg) : null;
        if (s && lines[lines.length - 1] !== s.index) {
            lines.push(s.index);
            const car = sim.cars[sim.egg!.car];
            expect(car.phase).toBe("open");
            expect(car.pos).toBe(1);
        }
        const p1 = sim.passengers.find(p => p.role === "egg1");
        if (p1 && p1.state === "exiting") {
            top = sim.cars[0].pos;
        }
        const p2 = sim.passengers.find(p => p.role === "egg2");
        if (p2) {
            second = p2.side;
            expect(poke(sim, p2.id, "click")).toBeNull();
            if (s && s.index >= 1) {
                expect(p2.state).toBe("riding");
            }
        }
    });
    expect(lines).toEqual(WINDA_LINES.map((_, i) => i));
    expect(second).toBe("right");
    expect(Math.max(top, ...sim.cars.map(c => c.pos))).toBe(floors - 1);
    expect(sim.eggDrill).toBeUndefined();
    finished(sim);
});

test.each([eggFloors("wiertla"), 11])("wiertla: both ride up talking all the way, the neighbour leaves one floor below Adaś, then the drill (%i floors)", floors => {
    const sim = createSim(floors, 2);
    sim.collect = true;
    expect(startEgg(sim, "wiertla")).toBe(true);
    const lines: number[] = [];
    const out: { [role: string]: { floor: number; side: string } } = {};
    let drillEarly = false;
    run(sim, 90000, () => {
        const s = sim.egg ? eggSaying(sim.egg) : null;
        // (on the very first tick of the stage the doors have only just shut)
        if (s && sim.egg!.ms > 0) {
            const car = sim.cars[sim.egg!.car];
            expect(car.phase).toBe("moving");
            expect(sim.passengers.map(p => p.state)).toEqual(["riding", "riding"]);
            if (lines[lines.length - 1] !== s.index) {
                lines.push(s.index);
            }
        }
        sim.passengers.forEach(p => {
            if (p.state === "exiting" && !out[p.role]) {
                out[p.role] = { floor: sim.cars.find(c => c.id === p.carId)!.pos, side: p.exitSide! };
            }
        });
        drillEarly = drillEarly || (!!sim.eggDrill && sim.passengers.length > 0);
    });
    expect(lines).toEqual(WIERTLA_LINES.map((_, i) => i));
    expect(out.egg3).toEqual({ floor: WIERTLA_LOW, side: "right" });
    expect(out.egg1).toEqual({ floor: WIERTLA_LOW + 1, side: "right" });
    expect(drillEarly).toBe(false);
    expect(sim.eggDrill).toEqual({ floor: WIERTLA_LOW, side: "right" });
    finished(sim);
});
