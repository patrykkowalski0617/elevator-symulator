import { wallPicks, resetWalls, bulbOf, SUBTLE_KINDS, LOUDER_KINDS } from "./WallWear";

describe("walls and bulbs", () => {
    it("deals 1-2 very subtle and 0-1 louder things per floor, never the same on neighbouring floors", () => {
        for (let run = 0; run < 30; run++) {
            resetWalls();
            // floors are drawn in any order: top first, like the stack does
            const floors = Array.from({ length: 24 }, (_, i) => 23 - i);
            const picks = floors.map(f => wallPicks(f));
            let prevKinds: string[] = [];
            for (let f = 0; f < 24; f++) {
                const p = wallPicks(f);
                const subtle = p.filter(x => SUBTLE_KINDS.indexOf(x.kind) >= 0).length;
                const louder = p.filter(x => LOUDER_KINDS.indexOf(x.kind) >= 0).length;
                expect(subtle).toBeGreaterThanOrEqual(1);
                expect(subtle).toBeLessThanOrEqual(2);
                expect(louder).toBeLessThanOrEqual(1);
                const kinds = p.map(x => x.kind + x.n);
                expect(new Set(kinds).size).toBe(kinds.length);
                expect(p.every(x => x.kind !== "halo" || x.side === "left")).toBe(true);
                if (f > 0) {
                    expect(kinds.some(k => prevKinds.indexOf(k) >= 0 && LOUDER_KINDS.indexOf(k.replace(/\d+$/, "") as any) >= 0)).toBe(false);
                    expect(bulbOf(f)).not.toBe(bulbOf(f - 1));
                    expect(bulbOf(f, "right")).toBeTruthy();
                }
                prevKinds = kinds;
            }
            expect(picks.length).toBe(24);
        }
    });
});
