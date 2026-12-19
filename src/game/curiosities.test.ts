import { CURIOSITIES, newCuriosities, planCuriosity } from "./curiosities";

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

const run = (seed: number) => {
    const rnd = rngOf(seed);
    const st = newCuriosities();
    const out: Array<{ t: number; id: string }> = [];
    for (let t = 0; t < 1800; t += 0.25) {
        const id = planCuriosity(st, t, t % 1200 > 900, rnd, 0, () => true);
        if (id) {
            out.push({ t, id });
        }
    }
    return out;
};

test("surprises are front-loaded, irregular and varied", () => {
    let early = 0;
    let late = 0;
    let same = 0;
    const gaps: number[] = [];
    for (let seed = 1; seed <= 10; seed++) {
        const list = run(seed);
        list.forEach((e, i) => {
            if (e.t < 240) {
                early++;
            } else if (e.t >= 900) {
                late++;
            }
            if (i > 0) {
                gaps.push(e.t - list[i - 1].t);
                if (e.id === list[i - 1].id) {
                    same++;
                }
            }
        });
    }
    const perMinEarly = early / 10 / 4;
    const perMinLate = late / 10 / 15;
    expect(perMinEarly).toBeGreaterThanOrEqual(perMinLate * 0.9); // about one in 30-40 s all through the run (the user: "every ~30 s"), the beginning a little denser
    expect(same).toBe(0);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) * (b - mean), 0) / gaps.length);
    expect(sd / mean).toBeGreaterThan(0.4);
});

test("cooldowns hold, nothing starts under load, same seed same list", () => {
    const list = run(3);
    CURIOSITIES.forEach(c => {
        const ts = list.filter(e => e.id === c.id).map(e => e.t);
        ts.forEach((t, i) => i > 0 && expect(t - ts[i - 1]).toBeGreaterThanOrEqual(c.cooldown));
    });
    expect(planCuriosity(newCuriosities(), 100, false, () => 0.5, 99, () => true)).toBeNull();
    expect(run(3)).toEqual(list);
});

test("what is new comes at the beginning; what is known comes back later, only in a dull moment", () => {
    // a first run: nothing is known, so after 5 minutes only the night things may still be new
    const st = newCuriosities();
    const rnd = rngOf(5);
    const late: string[] = [];
    for (let t = 300; t < 900; t += 0.25) {
        const id = planCuriosity(st, t, false, rnd, 0, () => true, () => false);
        if (id) {
            late.push(id);
        }
    }
    // in the day, new ones are shut out after the beginning
    expect(late).toEqual([]);
    // everything known: they come back late, but not when the player is busy
    const known = newCuriosities();
    const busy = planCuriosity(known, 600, false, rngOf(1), 3, () => true, () => true);
    expect(busy).toBeNull();
    const calm = planCuriosity(newCuriosities(), 600, false, rngOf(1), 0.5, () => true, () => true);
    expect(calm).not.toBeNull();
});

test("a player who knows the surprises gets the old ones more often later in the run", () => {
    const count = (known: boolean) => {
        let n = 0;
        for (let seed = 1; seed <= 10; seed++) {
            const rnd = rngOf(seed);
            const st = newCuriosities();
            for (let t = 0; t < 1800; t += 0.25) {
                if (planCuriosity(st, t, t % 1200 > 900, rnd, 0, () => true, () => known) && t >= 600) {
                    n++;
                }
            }
        }
        return n;
    };
    expect(count(true)).toBeGreaterThan(count(false) * 1.2);
});
