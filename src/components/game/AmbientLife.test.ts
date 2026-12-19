import { pickSkyY, skyRange } from "./AmbientLife";
import { BAR } from "./theme";
import { maxFloorPx } from "../building/BuildingStyled";

// nothing flies where the messages are shown
test("a flying thing stays clear of the messages: on the roof (desktop) and under the top bar (phone)", () => {
    for (const floors of [3, 5, 6, 8, 11]) {
        [false, true].forEach(plane => {
            const d = skyRange(floors, 1400, 900, plane);
            const roof = 0.95 * 900 - Math.min(0.95 * 900 - 160, floors * maxFloorPx(floors) + 12) - 17;
            if (floors <= 6) {
                // a low building: plenty of sky, the lowest a thing can be (plus its size and the lower start of a plane) is above the messages
                expect(d.max + 34 + (plane ? 0.06 * 900 : 0)).toBeLessThan(roof);
            }
            expect(d.min).toBeLessThanOrEqual(d.max);
        });
    }
    const p = skyRange(5, 400, 800);
    expect(p.min).toBeGreaterThan(BAR.top + 4 + 2 + 30); // under the message of the phone
});

test("a thing avoids the extreme heights of a wide sky, and uses a narrow one whole", () => {
    expect(pickSkyY(100, 500, 0)).toBe(200);
    expect(pickSkyY(100, 500, 1)).toBe(400);
    expect(pickSkyY(100, 150, 0)).toBe(100);
    expect(pickSkyY(100, 150, 1)).toBe(150);
});
