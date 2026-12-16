import { planTick, DayState } from "./director";
import { makeRunPlan } from "./runplan";
import { newPace, PaceState, ANY_GAP_FROM } from "./pacing";

const rngOf = (seed: number) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

// plays 30 minutes of ticks and lists the notable guests that were handed out
const run = (seed: number, paced: boolean) => {
    const rnd = rngOf(seed);
    const plan = { ...makeRunPlan(seed), events: [] };
    const pace: PaceState | undefined = paced ? newPace() : undefined;
    const out: Array<{ t: number; kind: string }> = [];
    for (let t = 0; t < 1800; t += 0.25) {
        const s: DayState = { t, tickMs: 250, crowd: 1, broken: false, alarmActive: false, lastAlarmAt: -9999, maintenance: 0, plan, eventIdx: 0, pace };
        const p = planTick(s, rnd);
        if (p.special) {
            out.push({ t, kind: p.special });
        }
        if (p.kid) {
            out.push({ t, kind: "kid" });
        }
        if (p.guest) {
            out.push({ t, kind: p.guest });
        }
        if (p.vip) {
            out.push({ t, kind: "vip" });
        }
    }
    return out;
};

const stats = (seeds: number[], paced: boolean) => {
    let triples = 0;
    let doubles = 0;
    let tooClose = 0;
    let total = 0;
    const gaps: number[] = [];
    seeds.forEach(seed => {
        const list = run(seed, paced);
        total += list.length;
        list.forEach((e, i) => {
            if (i > 0) {
                const gap = e.t - list[i - 1].t;
                gaps.push(gap);
                if (gap < ANY_GAP_FROM - 0.01) {
                    tooClose++;
                }
                if (e.kind === list[i - 1].kind) {
                    doubles++;
                }
            }
            if (i > 1 && e.kind === list[i - 1].kind && e.kind === list[i - 2].kind) {
                triples++;
            }
        });
    });
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) * (b - mean), 0) / gaps.length);
    return { perRun: total / seeds.length, triples, doubles, tooClose, mean, cv: sd / mean, longest: Math.max(...gaps) };
};

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

test("the pacer: no three of a kind in a row, no two notable guests close together, irregular gaps", () => {
    const on = stats(SEEDS, true);
    const off = stats(SEEDS, false);
    // eslint-disable-next-line no-console
    console.log("pacer on ", JSON.stringify(on), "\npacer off", JSON.stringify(off));
    expect(on.triples).toBe(0);
    expect(on.tooClose).toBe(0);
    expect(on.cv).toBeGreaterThan(0.45); // irregular: the gaps differ
    expect(on.doubles).toBeLessThan(off.doubles);
    // about as many guests as before: the pacer shapes the rhythm, it does not take the content away
    expect(on.perRun).toBeGreaterThan(off.perRun * 0.45);
    expect(on.perRun).toBeLessThan(off.perRun * 0.95); // the old dice clumped: 100 triples and 800 pairs within 6 s over 12 runs
});

test("the same seed gives the same sequence", () => {
    expect(run(7, true)).toEqual(run(7, true));
});
