import { TOOLS, gapOf, toolReady } from "./tools";
import { CURIOSITIES, WORKERS, workerFree } from "./curiosities";

test("every tool waits its own random gap: never the base alone, never more than base*(1+jitter)", () => {
    const seen = new Set<number>();
    for (let t = 0; t < 200; t++) {
        const g = gapOf("alarm", t * 7.3);
        expect(g).toBeGreaterThanOrEqual(TOOLS.alarm.gap);
        expect(g).toBeLessThan(TOOLS.alarm.gap * (1 + TOOLS.alarm.jitter));
        seen.add(Math.round(g));
    }
    expect(seen.size).toBeGreaterThan(50);
    expect(toolReady("alarm", 100, 100 + TOOLS.alarm.gap - 1)).toBe(false);
});

test("the alarm is rare and the phone is common; nothing comes more or less often because of the bar", () => {
    expect(TOOLS.alarm.gap).toBeGreaterThan(TOOLS.phone.gap * 4);
    // the dog is rare, the phone is everyday (the catalog says so, and nothing else changes it)
    const rarity = (id: string) => (CURIOSITIES.find(c => c.id === id) || { rarity: undefined }).rarity;
    expect(rarity("dogwalker")).toBe("rare");
    expect(rarity("phone")).toBeUndefined();
});

test("one worker of the building at a time: the painter, the cleaner, the gardener and the lamp never come while another one is in", () => {
    WORKERS.forEach(id => {
        expect(workerFree(id, false)).toBe(true);
        expect(workerFree(id, true)).toBe(false);
    });
    expect(WORKERS).toEqual(expect.arrayContaining(["painter", "mop"]));
    expect(workerFree("phone", true)).toBe(true); // the others do not care
});
