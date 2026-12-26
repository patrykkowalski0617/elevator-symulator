import { createSim, poke, restorePower, step } from "../simulation/engine";
import { CATALOG } from "./catalog";
import { DEMOS } from "./demos";
import { perksFor } from "./game";
import { CURIOSITIES } from "./curiosities";
import { launchSurprise } from "../components/game/surprises";
import { LAB_GUEST_CHIPS } from "../components/game/Panels";
import { hasPortrait } from "../components/game/CatalogPortrait";
import { SCENE_IDS } from "../components/floor/scenes";

// entries with no scene on purpose: a number or a rule rather than something to watch
const NO_SCENE = ["flow", "week", "bedtime", "growth", "picks", "overrun", "santa"]; // Santa: only his portrait moves (like the people), the lab plays him // the overrun lobby is a rule with a counter (a scene for it comes with the counter of the UI)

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
    CATALOG.filter(e => e.cat === "people" || e.cat === "behaviours" || e.cat === "xmas").forEach(e => expect([e.id, hasPortrait(e.id)]).toEqual([e.id, true]));
    // the lamp scene is told by the card of the inspector (the man in the bowler hat), who changes the bulb
    SCENE_IDS.forEach(id => expect([id, CATALOG.some(e => e.id === (id === "bulb" ? "bowler" : id))]).toEqual([id, true]));
});

// the people have no scene in the catalog: the test lab is where each of them is seen in the building, so every one of them must be there
test("every person of the catalog can be called from the test lab", () => {
    const lab = new Set([...LAB_GUEST_CHIPS.map(c => c[0]), ...CURIOSITIES.map(c => (c.id === "inspector" ? "bowler" : c.id))]);
    CATALOG.filter(e => e.cat === "people" || e.cat === "behaviours" || e.cat === "xmas").forEach(e => expect([e.id, lab.has(e.id)]).toEqual([e.id, true]));
});

test("the lab surprises of the guests really bring somebody", () => {
    CURIOSITIES.filter(c => c.kind === "guest" && !(c.manual && c.id !== "stroller" && c.id !== "wheelchair" && c.id !== "cart" && c.id !== "kid" && c.id !== "elder")).forEach(c => {
        if (c.manual) {
            return; // the manual guests (a stroller, a wheelchair, ...) come from the lab's own list (ShaftContext)
        }
        const sim = createSim(5, 2);
        sim.clockH = 12;
        const ok = launchSurprise(sim, c.id, Math.random, true);
        expect([c.id, ok, sim.passengers.length > 0]).toEqual([c.id, true, true]);
    });
});

// the catalog entry shows what the game does: the action "calm the dog" is played by the player, who is asked ("Your turn") and whose click hushes the dog
test("calm the dog: the scene stops for the click, and the click really hushes the dog", () => {
    const d = DEMOS.calmdog;
    expect(d.task).toMatch(/^Your turn/);
    const sim = createSim(d.floors, d.cars);
    const st: { [k: string]: any } = {};
    d.setup(sim, st);
    let ms = 0;
    while (!d.ready!(sim, st, ms)) {
        step(sim, 250);
        ms += 250;
        d.tick && d.tick(sim, ms, st);
    }
    const dog = sim.passengers.find(p => p.role === "dog")!;
    expect(d.done!(sim, st)).toBe(false);
    expect(poke(sim, dog.id, "click")).toBe("shush");
    expect(dog.calmMs).toBeGreaterThan(0);
    expect(d.done!(sim, st)).toBe(true);
    // while the dog is quiet a click does nothing
    expect(poke(sim, dog.id, "click")).toBeNull();
});

// the power cut is the shortest it can be: a group gets into a car, the car starts, the cut comes; nobody is carried about before it
test("power cut: the breaker goes as soon as the first car is on its way with riders", () => {
    const d = DEMOS.power;
    const sim = createSim(d.floors, d.cars);
    const st: { [k: string]: any } = {};
    d.setup(sim, st);
    expect(sim.passengers.length).toBeLessThanOrEqual(3);
    let ms = 0;
    while (!st.power && ms < 20000) {
        step(sim, 250);
        ms += 250;
        d.tick!(sim, ms, st);
    }
    expect(ms).toBeLessThan(9000);
    expect(sim.passengers.some(p => p.state === "riding")).toBe(true);
    expect(sim.passengers.filter(p => p.state === "riding" && p.carId !== null).every(p => p.from === 0)).toBe(true);
});

// the action of the fuse box is played by the player: the power goes, the scene stops, and only the click brings it back
test("fuse box: the scene stops in the dark, and the click on the fuse box brings the power back", () => {
    const d = DEMOS.fusebox;
    expect(d.task).toMatch(/^Your turn/);
    const sim = createSim(d.floors, d.cars);
    const st: { [k: string]: any } = {};
    d.setup(sim, st);
    let ms = 0;
    while (!d.ready!(sim, st, ms) && ms < 40000) {
        step(sim, 250);
        ms += 250;
        d.tick && d.tick(sim, ms, st);
    }
    expect(sim.powerHeld).toBe(true);
    expect(d.done!(sim, st)).toBe(false);
    // nobody clicks it for the player, however long it lasts
    for (let k = 0; k < 120; k++) {
        step(sim, 250);
        ms += 250;
        d.tick!(sim, ms, st);
    }
    expect(sim.powerHeld).toBe(true);
    expect(restorePower(sim)).toBe(true);
    expect(d.done!(sim, st)).toBe(true);
});

test("power cut card: the fuse box is clicked for the player after a while, the scene does not stay dark", () => {
    const d = DEMOS.power;
    const sim = createSim(d.floors, d.cars);
    const st: { [k: string]: any } = {};
    d.setup(sim, st);
    let ms = 0;
    let dark = false;
    for (; ms < 40000; ms += 250) {
        step(sim, 250);
        d.tick!(sim, ms + 250, st);
        dark = dark || sim.powerHeld;
    }
    expect(dark).toBe(true);
    expect(sim.powerHeld).toBe(false);
    expect(sim.powerMs).toBe(0);
});
