import { DAY_S, WEEK_DAYS, WEEK_END_S, dayIndexAt, dayStars, nightAt, NIGHT_H, reportOf, starLine } from "./week";
import { hourAt, isHushed } from "./clock";
import { GROWTH_AT } from "./runplan";
import { REF_BUILDING, admitDemand, buildingThroughput, maxPeople, refThroughput } from "./throughput";

test("a day is a level: from 05:00 to 05:00, and its night comes at 02:30, inside the empty night", () => {
    expect(DAY_S).toBe(240);
    expect(hourAt(0)).toBeCloseTo(5);
    for (let d = 0; d < WEEK_DAYS; d++) {
        expect(dayIndexAt(d * DAY_S)).toBe(d);
        expect(dayIndexAt(nightAt(d))).toBe(d);
        expect(hourAt(nightAt(d))).toBeCloseTo(NIGHT_H);
        expect(isHushed(hourAt(nightAt(d)))).toBe(true);
    }
    expect(WEEK_END_S).toBe(nightAt(6)); // Sunday night wins the week
    // the tower grows in the nights of Monday to Saturday
    expect(GROWTH_AT).toEqual([0, 1, 2, 3, 4, 5].map(nightAt));
});

test("the stars of a day: one for getting through, two at 50%, three at 75%", () => {
    expect(dayStars(10)).toBe(1);
    expect(dayStars(50)).toBe(2);
    expect(dayStars(74.9)).toBe(2);
    expect(dayStars(75)).toBe(3);
    expect(dayStars(90, false)).toBe(0);
    expect(starLine(2)).toBe("★★☆");
    const start = { delivered: 10, gaveUp: 1, waitTotalMs: 100000, vipDelivered: 0, vipLost: 0 };
    const r = reportOf(2, { delivered: 30, gaveUp: 4, waitTotalMs: 500000, vipDelivered: 2, vipLost: 1, satisfaction: 77, coins: 120.7 }, start, 8, true);
    expect(r).toMatchObject({ day: 2, stars: 3, delivered: 20, gaveUp: 3, avgWaitS: 20, vipOk: 2, vipLost: 1, coins: 120, floors: 8, newFloor: true });
});

test("the demand follows the reference building, not the player's own: a better building has room to spare, a weaker one is capped", () => {
    expect(REF_BUILDING).toHaveLength(WEEK_DAYS);
    // the reference grows through the week
    for (let d = 1; d < WEEK_DAYS; d++) {
        expect(refThroughput(d, 8)).toBeGreaterThanOrEqual(refThroughput(d - 1, 8));
    }
    const ref = refThroughput(3, 8);
    const strong = buildingThroughput(4, 8, 2, 0.64);
    const weak = buildingThroughput(1, 8, 0, 1);
    const far = 9999; // far from the night
    // the strong building gets the same people as the reference (its own cars do not bring a crowd of their own)
    const n = Math.floor(maxPeople(ref)) - 1;
    expect(admitDemand(n, ref, strong, far)).toBe(true);
    expect(admitDemand(Math.ceil(maxPeople(ref)), ref, strong, far)).toBe(false);
    // the weak one gets more than its cars are built for, but never more than the safety cap
    expect(admitDemand(Math.ceil(maxPeople(weak)), ref, weak, far)).toBe(true);
    expect(admitDemand(Math.ceil(1.6 * maxPeople(weak)) + 1, ref, weak, far)).toBe(false);
    // the night: nobody comes in when the player's own cars could not carry him away in time
    expect(admitDemand(0, ref, weak, 0)).toBe(false);
    expect(admitDemand(5, ref, weak, 20)).toBe(false);
});
