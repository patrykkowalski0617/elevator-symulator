import { createSim, spawn, step, moodOf, Sim } from "../simulation/engine";
import { applyCuriosity, canApplyCuriosity, dressArrivals, fairness, newCuriosities, planCuriosity, recordShown } from "./curiosities";

// what the showrunner promises: what is drawn gets seen, and nobody is given two things at once

const lone = (sim: Sim, from: number, to: number) => {
    spawn(sim, from, to, 1);
    const p = sim.passengers[sim.passengers.length - 1];
    p.arriveMs = 0;
    p.hopper = false;
    p.phoneAt = -1;
    return p;
};

test("a surprise that could not happen for a while is drawn more often than one that always can", () => {
    const st = newCuriosities();
    st.due = { railing: 5, phone: 5 };
    recordShown(st, "phone");
    recordShown(st, "phone");
    recordShown(st, "phone");
    recordShown(st, "phone");
    recordShown(st, "phone");
    expect(fairness(st, "railing")).toBeGreaterThan(3 * fairness(st, "phone"));
});

test("every draw adds to what the others are owed, whether they can happen or not", () => {
    const st = newCuriosities();
    expect(planCuriosity(st, 200, false, () => 0, 0, id => id === "phone", () => false, 70, 12)).toBe("phone");
    expect(st.due.joke).toBeGreaterThan(0);
    expect(st.shown.phone).toBeUndefined(); // drawn is not yet seen
});

test("a part that waits for its actor holds up no other part, and is put on only in its hours", () => {
    const sim = createSim(5, 1);
    sim.clockH = 19;
    expect(applyCuriosity(sim, "pizza")).toBe(true);
    expect(canApplyCuriosity(sim, "pizza")).toBe(false);
    expect(canApplyCuriosity(sim, "courier")).toBe(true);
    sim.clockH = 9; // nobody orders a pizza in the morning: it waits
    spawn(sim, 0, 3, 1);
    sim.passengers[0].hopper = false;
    expect(dressArrivals(sim)).toBeNull();
    sim.clockH = 19;
    sim.time += 600000;
    expect(dressArrivals(sim)).toBe("pizza");
});

test("a rare one that is ahead of its share waits", () => {
    const st = newCuriosities();
    st.due = { drill: 0.4 };
    st.shown = { drill: 1 };
    expect(planCuriosity(st, 200, false, () => 0, 0, id => id === "drill", () => false, 70, 12)).toBeNull();
});

test("shopping and a parcel are not put on somebody who already has a part", () => {
    const sim = createSim(5, 1);
    sim.clockH = -1;
    lone(sim, 0, 3).role = "plumber";
    expect(applyCuriosity(sim, "courier")).toBe(false);
    expect(applyCuriosity(sim, "shopper")).toBe(false);
});

test("nobody sneezes with a phone in his hand or at the outlet", () => {
    const sim = createSim(5, 1);
    sim.clockH = 12;
    const p = lone(sim, 0, 3);
    p.phoneMs = 5000;
    expect(applyCuriosity(sim, "sniffle")).toBe(false);
    expect(applyCuriosity(sim, "headphones")).toBe(true); // the one pair that goes together
    const q = createSim(5, 1);
    lone(q, 0, 3).coffeeMs = 5000;
    expect(applyCuriosity(q, "headphones")).toBe(false);
    expect(applyCuriosity(q, "gas")).toBe(false);
});

test("a joke goes on in the cabin when both get in", () => {
    const sim = createSim(5, 1);
    sim.clockH = -1;
    const a = lone(sim, 0, 3);
    const b = lone(sim, 0, 3);
    expect(applyCuriosity(sim, "joke")).toBe(true);
    [a, b].forEach((p, i) => Object.assign(p, { state: "riding", carId: 0, place: i }));
    const left = a.jokeMs;
    step(sim, 100);
    if (a.state === "riding" && b.state === "riding") {
        expect(a.jokeMs).toBeLessThan(left);
        expect(moodOf(sim, a)).toBe("joking");
    } else {
        throw new Error("the car let them out at once");
    }
});

test("who gets out in the middle of a joke does not carry its words away", () => {
    const sim = createSim(5, 1);
    sim.clockH = -1;
    const a = lone(sim, 0, 3);
    lone(sim, 0, 3);
    expect(applyCuriosity(sim, "joke")).toBe(true);
    Object.assign(a, { state: "leaving", timer: 5000 });
    step(sim, 100);
    expect(a.jokeMs).toBe(0);
});
