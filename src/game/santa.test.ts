import { BEHAVIOURS, SANTA_FORBIDDEN, santaMay } from "./tools";
import { SIZE_OF } from "../simulation/engine";

test("Santa takes two places and does none of the behaviours of the guests", () => {
    expect(SIZE_OF.santa).toBe(2);
    BEHAVIOURS.forEach(b => expect([b.id, santaMay(b.id)]).toEqual([b.id, false]));
    expect(SANTA_FORBIDDEN.length).toBeGreaterThan(10);
});
