import { painterWalk } from "./painter";

const stairs = { stairX: 5, stairW: 40 };

test("he comes in once, and every next flight begins exactly where the last one ended", () => {
    const first = painterWalk(null, 0, 6.5, stairs);
    expect(first[0].o).toBe(0);
    let end = first[first.length - 1];
    for (let floor = 1; floor < 6; floor++) {
        const next = painterWalk(end, floor, 6.5, stairs);
        expect(next[0]).toEqual({ ...end, t: 0 });
        end = next[next.length - 1];
        expect(end.y).toBe(floor + 1);
        expect(end.t).toBe(6.5);
    }
});
