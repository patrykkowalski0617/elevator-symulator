import { planGarden, gardenStops, gardenFloorAt, gardenLeft, FADE_S } from "./gardener";

const m = { lobbyW: 330, shaftW: 88, stairX: 4, stairW: 40 };

describe("the gardener's route", () => {
    // the catalog building: plants in 1 right, 2 left, 2 right
    const stops = gardenStops({ floor: 1, side: "right" }, 4, 4, true);
    const plan = planGarden(stops, m, true);

    it("goes from plant to plant, up the building", () => {
        expect(stops).toEqual([
            { floor: 1, side: "right" },
            { floor: 2, side: "left" },
            { floor: 2, side: "right" }
        ]);
        expect(plan.pours.length).toBe(3);
    });
    it("is one unbroken walk: visible from the first moment he stands there to the last, time only goes forward", () => {
        const p = plan.points;
        expect(p[0].o).toBe(0);
        expect(p[p.length - 1].o).toBe(0);
        expect(p.slice(1, -1).every(x => x.o === 1)).toBe(true);
        for (let i = 1; i < p.length; i++) {
            expect(p[i].t).toBeGreaterThanOrEqual(p[i - 1].t);
        }
        expect(p[1].t).toBe(FADE_S);
        expect(plan.total).toBe(p[p.length - 1].t);
    });
    it("climbs the flight of the floor, to the next floor", () => {
        const ys = plan.points.map(x => x.y);
        expect(Math.min(...ys)).toBe(1);
        expect(Math.max(...ys)).toBe(2);
        expect(gardenFloorAt(plan, 0)).toBe(1);
        expect(gardenFloorAt(plan, plan.total)).toBe(2);
    });
    it("goes on after a fire alarm with the plants not watered yet", () => {
        expect(gardenLeft(plan, stops, 0).length).toBe(3);
        expect(gardenLeft(plan, stops, plan.pours[1].t + 1).length).toBe(2);
        expect(gardenLeft(plan, stops, plan.total).length).toBe(0);
    });
});
