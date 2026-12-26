import { createSim, moodOf, spawn, step } from "../simulation/engine";
import { BED_END_S, bedtimeDraws, fallsAsleep, giftMusic, isGift, newBedtime, nightsOf, setBedtime, stepBedtime, yawnLoud } from "./bedtime";
import { BED_CHANGE_H, bedChances, bedDayH, bedWeather, resolveBedtime } from "./bedtimeSky";
import { TWILIGHT_BELOW, dayLength, lampsOn, skyHour, DEFAULT_SETTINGS, SEASONS, Settings, chances } from "./weather";
import { hourAt } from "./clock";
import { pickYawn, yawnParts } from "./sound";
import { planTick } from "./director";
import { makeRunPlan, rngFor } from "./runplan";
import { newCuriosities, planCuriosity, CURIOSITIES } from "./curiosities";

afterEach(() => setBedtime(false));

/** a building with people who stand in a lobby */
const crowdSim = (n: number) => {
    const sim = createSim(5, 1);
    for (let i = 0; i < n; i++) {
        spawn(sim, 1, 0, 1);
    }
    sim.passengers.forEach(p => {
        p.arriveMs = 0;
        p.side = "left";
        p.patienceMs = 1e7;
    });
    return sim;
};

test("outside Bedtime nothing changes: every surprise may be drawn, nothing is a present, a yawn is as loud as always", () => {
    CURIOSITIES.forEach(c => expect(bedtimeDraws(c.id)).toBe(true));
    expect(isGift("music")).toBe(false);
    expect(yawnLoud()).toBe(1);
    // no season of the game has a day short enough for the northern twilight
    (["spring", "summer", "autumn", "winter", "wet", "dry"] as any[]).forEach(s => [true, false].forEach(c => expect(dayLength(s, c)).toBeGreaterThanOrEqual(TWILIGHT_BELOW)));
});

test("somebody yawns about every 8-12 s, the yawn is caught, about every third is heard, and patience does not move", () => {
    setBedtime(true);
    const sim = crowdSim(12);
    const waited = sim.passengers.map(p => [p.waitedMs, p.soothedMs, p.patienceMs]);
    const st = newBedtime();
    const rnd = rngFor(7);
    let yawns = 0;
    const was: { [id: number]: boolean } = {};
    const S = 120;
    for (let t = 0; t < S; t += 0.25) {
        stepBedtime(st, sim, t, 250, rnd);
        sim.passengers.forEach(p => {
            const y = moodOf(sim, p) === "yawning";
            if (y && !was[p.id]) {
                yawns++;
            }
            was[p.id] = y;
        });
    }
    expect(yawns).toBeGreaterThanOrEqual(S / 12);
    expect(pickYawn()).toBe(0); // (no recordings here: a yawn has a length all the same)
    expect(yawnParts(0).a + yawnParts(0).b).toBeGreaterThan(2);
    expect(yawns).toBeLessThanOrEqual((S / 8) * 3 + 3);
    expect(sim.passengers.map(p => [p.waitedMs, p.soothedMs, p.patienceMs])).toEqual(waited);
    expect(yawnLoud()).toBeGreaterThan(1); // (over the rain)
});

test("a cross face is never covered by a yawn, and nobody jumps over the railing", () => {
    const sim = crowdSim(1);
    const p = sim.passengers[0];
    p.hopper = true;
    p.waitedMs = p.patienceMs * 0.9;
    p.yawnMs = 2000;
    expect(moodOf(sim, p)).toBe("angry");
    stepBedtime(newBedtime(), sim, 0, 250, rngFor(1));
    expect(p.hopper).toBe(false);
});

test("a sleepwalker comes every night and the gardener every day, on every day of the run", () => {
    const st = newBedtime();
    const sim = createSim(5, 1);
    const rnd = rngFor(3);
    const got: { [k: string]: number[] } = { sleeper: [], plant: [] };
    for (let t = 0; t < BED_END_S; t += 0.25) {
        const { due, done } = stepBedtime(st, sim, t, 250, rnd);
        if (due) {
            got[due].push(t);
            done();
        }
    }
    const days = (l: number[]) => Array.from(new Set(l.map(t => Math.floor(t / 240))));
    expect(days(got.sleeper)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(days(got.plant)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    got.sleeper.forEach(t => expect(hourAt(t) >= 19.5 || hourAt(t) < 1).toBe(true));
    // the gardener who found no quiet lobby does not come at any odd hour
    const late = newBedtime();
    let last = 0;
    for (let t = 0; t < 240; t += 0.25) {
        const r = stepBedtime(late, sim, t, 250, rnd);
        if (r.due === "plant") {
            last = t;
        } else if (r.due) {
            r.done();
        }
    }
    expect(hourAt(last)).toBeLessThanOrEqual(13.6);
});

test("no fire alarm in the gentle game, but cars break down as always; the noisy surprises are not drawn", () => {
    const plan = makeRunPlan(5);
    const day = (gentle: boolean) => {
        const rnd = rngFor(11);
        const n = { breakdown: 0, alarm: 0 };
        for (let t = 240; t < 1600; t += 0.25) {
            const p = planTick({ t, tickMs: 250, crowd: 0.7, broken: false, gentle, alarmActive: false, lastAlarmAt: -9999, maintenance: 0, plan, eventIdx: 999 }, rnd);
            n.breakdown += p.breakdown ? 1 : 0;
            n.alarm += p.alarm ? 1 : 0;
        }
        return n;
    };
    expect(day(false).alarm).toBeGreaterThan(0);
    expect(day(true).alarm).toBe(0);
    expect(day(true).breakdown).toBeGreaterThan(0);
    setBedtime(true);
    const st = newCuriosities();
    const rnd = rngFor(2);
    for (let t = 0; t < 3000; t += 1) {
        const id = planCuriosity(st, t, false, rnd, 0, bedtimeDraws);
        expect(["quarrel", "drill", "railing", "sleeper", "plant"]).not.toContain(id);
    }
});

const DEC = new Date(2026, 11, 26);
const set = (p: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...p });

test("the sky: night most of the time, a day a little darker than the one before, no storm, no blizzard, and nothing jumps", () => {
    for (let h = 0; h < 24; h += 0.05) {
        [4.5, 3.4, 2.5].forEach(d => {
            const jump = Math.abs(skyHour(h + 0.05, d) - skyHour(h, d));
            expect(Math.min(jump, 24 - jump)).toBeLessThan(0.3);
        });
    }
    let light = 0;
    let n = 0;
    for (let t = 0; t < BED_END_S; t += 1, n++) {
        light += lampsOn(hourAt(t), bedDayH(t)) ? 0 : 1;
    }
    expect(light / n).toBeGreaterThan(0.08);
    expect(light / n).toBeLessThan(0.22);
    expect(bedDayH(0)).toBeGreaterThan(bedDayH(900));
    const all = SEASONS.map(x => set({ source: "fixed", fixed: x.id })).concat([set({ source: "real" }), set({ source: "game" }), set({ source: "country", country: "Finland" })]);
    all.forEach(st =>
        [1, 333].forEach(seed => {
            let prev = resolveBedtime(st, 0, seed, DEC);
            const worst = { bolt: 0, wind: 0, jump: 0, wild: 0 };
            for (let t = 0.5; t < BED_END_S + 60; t += 0.5) {
                const r = resolveBedtime(st, t, seed, DEC);
                worst.bolt = Math.max(worst.bolt, r.fx.bolt);
                worst.wind = Math.max(worst.wind, r.fx.wind);
                worst.wild += r.weather === "storm" || r.weather === "blizzard" ? 1 : 0;
                worst.jump = Math.max(worst.jump, ...(Object.keys(r.fx) as Array<keyof typeof r.fx>).map(k => Math.abs(r.fx[k] - prev.fx[k])));
                prev = r;
            }
            expect([worst.bolt, worst.wild]).toEqual([0, 0]);
            expect(worst.wind).toBeLessThanOrEqual(0.41);
            expect(worst.jump).toBeLessThan(0.05);
        })
    );
    expect(BED_CHANGE_H).toBeGreaterThan(1.5);
});

test("the weather is the one the player chose: his season and his blend, with a little more of what hums", () => {
    SEASONS.forEach(s => expect(resolveBedtime(set({ source: "fixed", fixed: s.id }), 700, 5, DEC).season).toBe(s.id));
    expect(resolveBedtime(set({ source: "real" }), 700, 5, DEC).season).toBe("winter");
    const hums = ["showers", "rain", "monsoon", "storm", "wind", "snow", "blizzard"];
    SEASONS.forEach(s => {
        const share = (l: Array<[string, number]>) => l.filter(([id]) => hums.includes(id)).reduce((a, [, p]) => a + p, 0);
        const mine = share(chances(s.id));
        const bed = share(bedChances(s.id, {}));
        expect(bed).toBeGreaterThan(mine + 0.05); // more,
        expect(bed).toBeLessThan(mine + 0.15); // but only a little
        expect(bedChances(s.id, {}).reduce((a, [, p]) => a + p, 0)).toBeCloseTo(1, 6);
    });
    // what he set to never never comes, and what the season does not have is not added
    const noRain = set({ source: "fixed", fixed: "autumn", mix: { rainy: 0 } });
    const dry = set({ source: "fixed", fixed: "dry" });
    for (let seed = 1; seed <= 60; seed++) {
        for (let slot = 0; slot < 16; slot++) {
            expect(["rain", "showers", "monsoon"]).not.toContain(bedWeather(noRain, seed, slot, DEC));
            expect(["sunny", "heat", "dust", "wind"]).toContain(bedWeather(dry, seed, slot, DEC));
        }
    }
});

test("the presents and the end: calmer music after 14 minutes, eight nights, and the tower sleeps only when it is empty", () => {
    setBedtime(true);
    expect(isGift("music")).toBe(true);
    expect([giftMusic(0), giftMusic(839), giftMusic(840)]).toEqual([1, 1, 2]);
    expect(nightsOf(BED_END_S)).toBe(8);
    const sim = crowdSim(1);
    expect(fallsAsleep(sim, BED_END_S)).toBe(false);
    sim.passengers = [];
    step(sim, 33);
    expect(fallsAsleep(sim, BED_END_S - 1)).toBe(false);
    expect(fallsAsleep(sim, BED_END_S)).toBe(true);
});
