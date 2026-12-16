import { createSim, step } from "../simulation/engine";
import { CATALOG } from "./catalog";
import { DEMOS } from "./demos";
import { perksFor } from "./game";

// entries with no scene on purpose: a number or a rule rather than something to watch
const NO_SCENE = ["flow", "shop", "growth", "picks", "ambient", "curiosities"];

test("every catalog entry has a scene, except the ones that are only a rule", () => {
    CATALOG.filter(e => e.cat !== "faces").forEach(e => {
        if (!NO_SCENE.includes(e.id)) {
            expect(DEMOS[e.id]).toBeDefined();
        }
    });
    Object.keys(DEMOS).forEach(id => expect(CATALOG.some(e => e.id === id)).toBe(true));
});

test("every scene plays on the real engine without trouble", () => {
    Object.keys(DEMOS).forEach(id => {
        const d = DEMOS[id];
        const sim = createSim(d.floors, d.cars);
        sim.perks = perksFor(d.bought || {});
        const st: { [k: string]: any } = {};
        d.setup(sim, st);
        let ms = 0;
        for (let t = 0; t < 25000; t += 33) {
            step(sim, 33);
            ms += 33;
            if (d.tick && ms % 264 < 33) {
                d.tick(sim, ms, st);
            }
        }
        expect(sim.passengers.length + sim.cars.length).toBeGreaterThan(0);
    });
});
