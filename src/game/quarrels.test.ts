import { createSim, spawn, step } from "../simulation/engine";
import { applyCuriosity } from "./curiosities";
import { jokeLineMs } from "./jokes";
import { QUARRELS, quarrelLine, quarrelTotalMs } from "./quarrels";

describe("the quarrels of the line", () => {
    it("says every line once, by turns, from the first to the making up", () => {
        QUARRELS.forEach((q, idx) => {
            expect(q.words).toHaveLength(6);
            const heard: string[] = [];
            const who: number[] = [];
            const total = quarrelTotalMs(idx);
            for (let ms = total; ms > 0; ms -= 100) {
                [0, 1].forEach(role => {
                    const line = quarrelLine({ state: "waiting", arriveMs: 0, quarrelMs: ms, quarrelIdx: idx, quarrelRole: role });
                    if (line && heard[heard.length - 1] !== line) {
                        heard.push(line);
                        who.push(role);
                    }
                });
            }
            expect(heard).toEqual(q.words.concat(q.peace));
            expect(who).toEqual([0, 1, 0, 1, 0, 1, 0, 1]);
            expect(total).toBe(heard.reduce((t, l) => t + jokeLineMs(l), 0));
        });
    });
});

describe("a quarrel in the line", () => {
    const listen = (carBroken: boolean): { heard: string[]; all: string[] } => {
        const sim = createSim(4, 1);
        spawn(sim, 1, 0, 1);
        spawn(sim, 1, 0, 1);
        sim.passengers.forEach(p => {
            p.arriveMs = 0;
            p.patienceMs = 90000;
            p.side = "right";
            p.phoneAt = -1;
        });
        sim.cars[0].oos = carBroken;
        expect(applyCuriosity(sim, "quarrel")).toBe(true);
        const q = QUARRELS[sim.passengers[0].quarrelIdx];
        const heard: string[] = [];
        for (let i = 0; i < 1200; i++) {
            const now = sim.passengers.map(p => quarrelLine(p)).filter(Boolean) as string[];
            expect(now.length).toBeLessThan(2); // never one over the other
            if (now.length && heard[heard.length - 1] !== now[0]) {
                heard.push(now[0]);
            }
            step(sim, 33);
        }
        return { heard, all: q.words.concat(q.peace) };
    };

    it("is heard to the last word while the two wait", () => {
        const { heard, all } = listen(true);
        expect(heard).toEqual(all);
    });

    it("goes on in the cabin without a line said twice, until they arrive", () => {
        const { heard, all } = listen(false);
        expect(heard.length).toBeGreaterThan(1);
        expect(heard).toEqual(all.slice(0, heard.length));
    });
});
