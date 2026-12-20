import { createSim, spawn, poke, step, moodOf } from "../simulation/engine";

test("teasing never wears Santa's patience down and never makes him cross", () => {
    const sim = createSim(5, 1);
    spawn(sim, 0, 3, 1, false, "santa");
    const p = sim.passengers[sim.passengers.length - 1];
    expect(p.kind).toBe("santa");
    for (let i = 0; i < 30; i++) {
        const m = poke(sim, p.id, i % 3 === 0 ? "click" : i % 3 === 1 ? "drop" : "lift");
        expect(["laughing", "cheered", "flattered"]).toContain(m);
        poke(sim, p.id, "drop");
    }
    expect(p.tease).toBe(0);
    expect(p.soothedMs).toBe(0);
    expect(["laughing", "cheered", "flattered", "calm", "bored"]).toContain(moodOf(sim, p));
});
