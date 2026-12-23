import { makeRunPlan, GROWTH_AT } from "./runplan";
import { UPGRADES } from "./game";

test("every building level brings about the same number of things to the shop, and one upgrade never opens two levels at once", () => {
    for (let seed = 1; seed <= 60; seed++) {
        const plan = makeRunPlan(seed);
        const slots = [0, ...GROWTH_AT];
        const counts = slots.map(() => 0);
        UPGRADES.forEach(up => {
            const at = plan.levelAt[up.id];
            expect(at).toHaveLength(up.prices.length);
            at.forEach((t, i) => {
                if (i > 0) {
                    expect(t).toBeGreaterThan(at[i - 1]);
                }
                const sl = slots.reduce((b, st, k) => (t >= st ? k : b), 0);
                counts[sl]++;
            });
        });
        const total = counts.reduce((a, b) => a + b, 0);
        expect(total).toBe(UPGRADES.reduce((a, u) => a + u.prices.length, 0));
        if (seed < 4) console.log(counts.join(" "));
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(6);
    }
});
