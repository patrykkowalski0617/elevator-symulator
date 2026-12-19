import { TOOLS, gapOf, groupWeight, toolReady, alarmRelief } from "./tools";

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

test("the alarm is rare and the phone is common; the bar picks the group", () => {
    expect(TOOLS.alarm.gap).toBeGreaterThan(TOOLS.phone.gap * 4);
    expect(groupWeight("dogwalker", 90)).toBeGreaterThan(groupWeight("dogwalker", 40));
    expect(groupWeight("oldman", 40)).toBeGreaterThan(groupWeight("oldman", 90));
    expect(alarmRelief(30, 24, 50)).toBeGreaterThan(alarmRelief(5, 24, 50));
});
