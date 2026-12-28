import { createSim, spawn, step, poke, Sim } from "../simulation/engine";
import { EGG_MEET, clearForEgg, eggLine, setEggOff, startEgg, stepEgg } from "./easteregg";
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

test("the easter egg is played only in Polish", () => {
    setLang("en");
    expect(startEgg(createSim(6, 2))).toBe(false);
});

test("turned off in the catalog it does not come by itself (the lab still plays it)", () => {
    setEggOff(true);
    expect(startEgg(createSim(6, 2))).toBe(false);
    expect(startEgg(createSim(6, 2), true)).toBe(true);
    setEggOff(false);
});

test("it needs an empty building, and nobody comes in while it lasts", () => {
    const sim = createSim(6, 2);
    spawn(sim, 0, 3, 1);
    expect(startEgg(sim)).toBe(false);
    clearForEgg(sim);
    expect(startEgg(sim)).toBe(true);
    expect(spawn(sim, 0, 3, 1)).toBe(0);
});

test.each([3, 6, 13])("Adaś gets in on the ground floor, the neighbour from the right on the first, three lines, both ride up and leave (%i floors)", floors => {
    const sim = createSim(floors, 2);
    sim.collect = true;
    expect(startEgg(sim)).toBe(true);
    const lines: number[] = [];
    let second = "";
    let walkedIn = false;
    let top = 0;
    run(sim, 60000, () => {
        const i = sim.egg ? eggLine(sim.egg) : -1;
        if (i >= 0 && lines[lines.length - 1] !== i) {
            lines.push(i);
            const car = sim.cars[sim.egg!.car];
            expect(car.phase).toBe("open");
            expect(car.pos).toBe(EGG_MEET);
        }
        const p1 = sim.passengers.find(p => p.role === "egg1");
        // he is not in the car from the start: he stands on the ground floor first
        walkedIn = walkedIn || (!!p1 && p1.state === "waiting" && p1.from === 0);
        if (p1 && p1.state === "exiting") {
            top = sim.cars[0].pos;
        }
        const p2 = sim.passengers.find(p => p.role === "egg2");
        if (p2) {
            second = p2.side;
            expect(poke(sim, p2.id, "click")).toBeNull();
            // he is inside from the second line on
            if (i >= 1) {
                expect(p2.state).toBe("riding");
            }
        }
    });
    expect(lines).toEqual([0, 1, 2]);
    expect(second).toBe("right");
    expect(walkedIn).toBe(true);
    expect(Math.max(top, ...sim.cars.map(c => c.pos))).toBe(floors - 1);
    expect(sim.egg).toBeUndefined();
    expect(sim.passengers).toEqual([]);
    expect(sim.cars.some(c => c.oos || c.asleep)).toBe(false);
    expect(sim.log).toEqual([]);
    expect(spawn(sim, 0, 1, 1)).toBe(1);
});
