import { makeRunPlan } from "./runplan";
import { isNight, ARRIVAL_RATE } from "./game";
import { crowdValve, ERA_S, ERAS, GROWTH_AT, floorsAt, rhythmAt, OPENING_S, RUN_S, crowdLong, eraAt, eraIndexAt, latecomerChance, levelAt, planTick, DayState } from "./director";

// a small deterministic random generator
const seeded = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
};

const state = (t: number, extra: Partial<DayState> = {}): DayState => ({
    t,
    tickMs: 250,
    crowd: 1,
    broken: false,
    alarmActive: false,
    lastAlarmAt: -9999,
    maintenance: 0,
    plan: makeRunPlan(1),
    eventIdx: 0,
    ...extra
});

// everything that happens in `seconds` seconds starting at `from`
const run = (from: number, seconds: number, seed = 1) => {
    const rnd = seeded(seed);
    const total = { arrivals: 0, vip: 0, special: 0, kid: 0, breakdown: 0, alarm: 0 };
    for (let t = from; t < from + seconds; t += 0.25) {
        const p = planTick(state(t), rnd);
        total.arrivals += p.arrival ? 1 : 0;
        total.vip += p.vip ? 1 : 0;
        total.special += p.special ? 1 : 0;
        total.kid += p.kid ? 1 : 0;
        total.breakdown += p.breakdown ? 1 : 0;
        total.alarm += p.alarm ? 1 : 0;
    }
    return total;
};

test("the run is thirty minutes: five eras of six, the building grows by one floor at a time", () => {
    expect(RUN_S).toBe(1800);
    expect(ERAS).toHaveLength(5);
    expect(floorsAt(0)).toBe(5);
    expect(floorsAt(GROWTH_AT[0] - 0.1)).toBe(5);
    expect(floorsAt(GROWTH_AT[0])).toBe(6); // the first after four minutes
    const gaps = GROWTH_AT.map((at, i) => at - (i ? GROWTH_AT[i - 1] : 0));
    expect(gaps[0]).toBe(240);
    expect(gaps[gaps.length - 1]).toBe(300); // the last after five
    gaps.slice(1).forEach((g, i) => expect(g).toBeGreaterThan(gaps[i])); // the gaps only grow
    expect(floorsAt(RUN_S)).toBe(11);
    expect(floorsAt(RUN_S + 600)).toBe(11);
    expect(eraIndexAt(0)).toBe(0);
    expect(eraIndexAt(ERA_S - 0.1)).toBe(0);
    expect(eraIndexAt(ERA_S)).toBe(1);
    expect(eraIndexAt(RUN_S + 600)).toBe(ERAS.length - 1); // after the end the last era goes on
    expect(levelAt(GROWTH_AT[2]).floors).toBe(8);
});

test("the opening is calm: only ordinary people, no VIPs, no special guests, no accidents", () => {
    for (let seed = 1; seed <= 20; seed++) {
        const r = run(0, OPENING_S, seed);
        expect(r.arrivals).toBeGreaterThan(0);
        expect(r.vip + r.special + r.kid + r.breakdown + r.alarm).toBe(0);
    }
    expect(latecomerChance(OPENING_S - 1)).toBe(0);
    expect(latecomerChance(OPENING_S + 1)).toBeGreaterThan(0);
});

test("things come in their era: breakdowns from the second, kids from the third, alarms from the third", () => {
    const sum = (era: number) => {
        let t = { vip: 0, special: 0, kid: 0, breakdown: 0, alarm: 0 };
        for (let seed = 1; seed <= 6; seed++) {
            const r = run(era * ERA_S, ERA_S, seed);
            t = {
                vip: t.vip + r.vip,
                special: t.special + r.special,
                kid: t.kid + r.kid,
                breakdown: t.breakdown + r.breakdown,
                alarm: t.alarm + r.alarm
            };
        }
        return t;
    };
    const first = sum(0);
    expect(first.vip + first.kid + first.breakdown + first.alarm).toBe(0);
    expect(sum(1).breakdown).toBeGreaterThan(0);
    expect(sum(1).kid + sum(1).alarm).toBe(0);
    expect(sum(2).kid).toBeGreaterThan(0);
    expect(sum(1).alarm).toBe(0);
    expect(sum(2).alarm).toBeGreaterThan(0);
    expect(sum(4).vip).toBeGreaterThan(sum(1).vip);
});

test("the crowd follows crowdLong and the multiplier of the difficulty", () => {
    const rnd = seeded(7);
    let n = 0;
    const from = 2 * ERA_S;
    for (let t = from; t < from + 120; t += 0.25) {
        n += planTick(state(t, { crowd: 1 }), rnd).arrival ? 1 : 0;
    }
    let expected = 0;
    for (let t = from; t < from + 120; t += 0.25) {
        expected += (crowdLong(t) * ARRIVAL_RATE * 0.25) / 60;
    }
    expect(n).toBeGreaterThan(expected * 0.7);
    expect(n).toBeLessThan(expected * 1.3);
    let double = 0;
    for (let t = from; t < from + 120; t += 0.25) {
        double += planTick(state(t, { crowd: 2 }), rnd).arrival ? 1 : 0;
    }
    expect(double).toBeGreaterThan(n * 1.5);
});

test("only one car is out of service at a time, and an alarm needs a quiet minute after the last one", () => {
    const rnd = seeded(3);
    for (let t = 3 * ERA_S; t < 3 * ERA_S + 600; t += 0.25) {
        const p = planTick(state(t, { broken: true, alarmActive: true }), rnd);
        expect(p.breakdown).toBe(false);
        expect(p.alarm).toBe(false);
        expect(planTick(state(t, { lastAlarmAt: t - 100 }), rnd).alarm).toBe(false);
    }
    expect(eraAt(3 * ERA_S).alarms).toBe(true);
});

test("the alarm and the power cut keep their distance in every run", () => {
    for (let seed = 1; seed <= 4; seed++) {
        const plan = makeRunPlan(seed);
        const rnd = seeded(seed);
        plan.events.filter(e => e.id === "power").forEach(e => {
            const idx = plan.events.indexOf(e);
            for (let t = e.t - 160; t < e.t + 160; t += 0.25) {
                if (Math.abs(t - e.t) < 150) {
                    expect(planTick(state(t, { plan, eventIdx: idx }), rnd).alarm).toBe(false);
                }
                // right after an alarm the power cut waits
                if (t >= e.t) {
                    expect(planTick(state(t, { plan, eventIdx: idx, lastAlarmAt: t - 20 }), rnd).event).not.toBe("power");
                }
            }
        });
    }
});

test("the night is quiet: from 1:00 to 5:00 there is far less traffic than in the day or the rush hours", () => {
    // the clock starts at 5:00 and a clock hour is ten seconds; a day is 240 seconds
    const at = (h: number) => 3 * 240 + ((h - 5 + 24) % 24) * 10;
    expect([isNight(2), isNight(23), isNight(0.5), isNight(5), isNight(12)]).toEqual([true, false, false, false, false]);
    expect(crowdLong(at(2))).toBeLessThan(crowdLong(at(12)) * 0.5);
    expect(crowdLong(at(2))).toBeLessThan(crowdLong(at(7.5)) * 0.25);
    expect(crowdLong(at(5.5))).toBeGreaterThan(crowdLong(at(2)));
});

test("the run is a week: a weekend morning is quiet, Friday evening is heavier than the other evenings", () => {
    const at = (day: number, hour: number) => 10 * (24 * day + hour - 5);
    expect(rhythmAt(at(0, 7))).toBeGreaterThan(rhythmAt(at(5, 7)) * 1.5); // Monday morning rush against Saturday morning
    expect(rhythmAt(at(4, 16))).toBeGreaterThan(rhythmAt(at(2, 16))); // Friday evening against Wednesday evening
    expect(rhythmAt(at(5, 16))).toBeLessThan(rhythmAt(at(2, 16))); // and a softer evening at the weekend
    expect(rhythmAt(at(5, 12))).toBeGreaterThan(rhythmAt(at(2, 12))); // a steady midday at the weekend
    expect(rhythmAt(at(5, 3))).toBe(rhythmAt(at(1, 3))); // the night is the night
});

test("the valve of the building: nothing changes while the lobbies are not full, then the arrivals thin out and stop", () => {
    expect(crowdValve(0, 1.0)).toBe(1);
    expect(crowdValve(24, 1.0)).toBe(1);
    expect(crowdValve(36, 1.0)).toBeCloseTo(0.5, 5);
    expect(crowdValve(48, 1.0)).toBe(0);
    expect(crowdValve(80, 1.0)).toBe(0);
    expect(crowdValve(12, 0.7)).toBe(1); // Easy: the valve closes much earlier
    expect(crowdValve(32, 0.7)).toBe(0);
    // the harder the level, the fuller the building may be
    expect(crowdValve(28, 1.25)).toBe(1);
    expect(crowdValve(28, 1.0)).toBeLessThan(1);
});
