import { createSim, step } from "../simulation/engine";
import { CATALOG } from "./catalog";
import { DEMOS } from "./demos";
import { perksFor } from "./game";
import { hasPortrait } from "../components/game/CatalogPortrait";
import { SCENE_IDS } from "../components/floor/scenes";

// entries with no scene on purpose: a number or a rule rather than something to watch
const NO_SCENE = ["flow", "growth", "picks"];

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

// every scene is the same small tower (4 floors): a scene of its own size looks like a different building (the power cut had 5 floors for no
// reason). A scene may be bigger only when it is about the size (the tower grows, the express, the dispatcher...): name it here, with the reason.
const BIGGER_ON_PURPOSE: { [id: string]: string } = {
    growth: "the tower grows from 3 floors",
    tour: "a group of five crosses several floors",
    parking: "needs room for the car park",
    express: "the express takes the upper half, the other car the floors in between",
    dispatcher: "six floors to show the sorting of calls",
    service: "the engineer rides past several floors",
    moving: "the move spans several floors",
    tenants: "a flat changes hands high up",
    party: "the guests come from several floors",
    delegation: "three suits one after another",
    double: "two of three cars fail",
    expressstop: "the express stops in the upper half"
};
test("every scene is the standard 4 floors, unless its size is the point", () => {
    Object.keys(DEMOS).forEach(id => {
        if (!BIGGER_ON_PURPOSE[id]) {
            expect([id, DEMOS[id].floors]).toEqual([id, 4]);
        }
    });
});

// the cards of the catalog: every person has a portrait; every little scene of the building is in the catalog (with its spotlight mark)
test("every person of the catalog has a portrait, and every scene of the building has a card", () => {
    CATALOG.filter(e => e.cat === "people").forEach(e => expect([e.id, hasPortrait(e.id)]).toEqual([e.id, true]));
    SCENE_IDS.forEach(id => expect([id, CATALOG.some(e => e.id === id)]).toEqual([id, true]));
});
