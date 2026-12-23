import { admit, buildingThroughput, carThroughput, drainSeconds, maxPeople, DRAIN_SAFETY, DRAIN_WALK_S } from "./throughput";
import { hourAt, secondsToHush, isHushed } from "./clock";
import { newArrival, INTERFLOOR_SHARE } from "./game";
import { LEVELS } from "./levels";

test("the throughput grows with the cars and the drives, falls with the height, and a broken car is not counted", () => {
    expect(carThroughput(6, 0)).toBeGreaterThan(carThroughput(11, 0));
    expect(carThroughput(8, 3)).toBeGreaterThan(carThroughput(8, 0));
    expect(buildingThroughput(4, 8, 0)).toBeCloseTo(4 * carThroughput(8, 0), 6);
    expect(buildingThroughput(3, 8, 0)).toBeLessThan(buildingThroughput(4, 8, 0));
});

test("one more person comes in only when the cars can serve him (Little's law), and never when the hush is on", () => {
    const mu = buildingThroughput(4, 8, 0);
    const cap = maxPeople(mu);
    expect(admit(0, mu, 9999)).toBe(true);
    expect(admit(Math.floor(cap), mu, 9999)).toBe(false);
    expect(admit(0, mu, 0)).toBe(false);
});

test("before the hush nobody comes in whom the cars cannot carry away in time: the building is empty when the hush starts", () => {
    const mu = buildingThroughput(4, 8, 0);
    const people = 12;
    const need = DRAIN_SAFETY * drainSeconds(people, mu) + DRAIN_WALK_S;
    expect(admit(people - 1, mu, need + 1)).toBe(true);
    expect(admit(people - 1, mu, need - 5)).toBe(false);
    // the clock: the hush is a short stretch of the night and the time to it counts down to zero
    let t = 0;
    while (!isHushed(hourAt(t))) {
        t += 1;
    }
    expect(secondsToHush(t)).toBe(0);
    expect(secondsToHush(t - 10)).toBeCloseTo(10, 0);
});

test("a residential building: nearly every ride starts or ends in the lobby", () => {
    const level = LEVELS[0];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let inter = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
        const a = newArrival({ ...level, floors: 8 }, rnd, 30);
        if (a.from !== 0 && a.to !== 0) {
            inter++;
        }
        expect(a.from).not.toBe(a.to);
    }
    expect(inter / n).toBeGreaterThan(INTERFLOOR_SHARE * 0.6);
    expect(inter / n).toBeLessThan(INTERFLOOR_SHARE * 1.5);
});
