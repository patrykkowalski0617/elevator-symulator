import { intense, setSayOwner, sayEdge } from "./sayOrder";

test("the edge of a bubble is the owner's colour, more intense", () => {
    expect(intense("hsla(120, 30%, 30%, 0.7)")).toBe("hsl(120, 57%, 46%)");
    expect(intense("#e8791c")).toMatch(/^hsl\(27, /);
    setSayOwner(7, "hsla(200, 30%, 30%, 0.7)");
    expect(sayEdge(7)).toEqual({ "--say-edge": "hsl(200, 57%, 46%)" });
    expect(sayEdge(99)).toEqual({});
});
import { lively } from "./sayOrder"; test("people are lively", () => expect(lively("hsla(90, 30%, 30%, 0.7)")).toBe("hsl(90, 52%, 40%)"));

import { stampSay, resetSays, tierOf } from "./sayOrder";

describe("the dialogue manager", () => {
    beforeEach(() => resetSays());
    test("tiers: surprises first, ordinary remarks last", () => {
        expect(tierOf({ mood: "arguing" })).toBe(1);
        expect(tierOf({ mood: "stink" })).toBe(1);
        expect(tierOf({ mood: "greeting", look: "dog" })).toBe(1);
        expect(tierOf({ mood: "panic" })).toBe(2);
        expect(tierOf({ mood: "rushing" })).toBe(3);
        expect(tierOf({ mood: "greeting", kind: "elder" })).toBe(3);
        expect(tierOf({ mood: "greeting", kind: "kid" })).toBe(1);
        expect(tierOf({ mood: "greeting", look: "music" })).toBe(1); // the headphones
        expect(tierOf({ mood: "calm", look: "sniffle" })).toBe(1);
        expect(tierOf({ mood: "toot", look: "gas" })).toBe(1);
        expect(tierOf({ mood: "rushing", kind: "kid" })).toBe(1);
    });
    test("one floor has room for one remark, a building for two", () => {
        expect(stampSay(1, "Wait!", false, { mood: "rushing" }, "floor1")).toBe("Wait!");
        expect(stampSay(2, "Seriously?", false, { mood: "irritated" }, "floor1")).toBeUndefined();
        expect(stampSay(3, "Made it!", false, { mood: "cool" }, "floor2")).toBe("Made it!");
        expect(stampSay(4, "Hold the door!", false, { mood: "rushing" }, "floor3")).toBeUndefined();
        // the one that is on stays
        expect(stampSay(1, "Wait!", false, { mood: "rushing" }, "floor1")).toBe("Wait!");
    });
    test("no remarks while a scene is on, but the scene always gets in", () => {
        expect(stampSay(10, "Rude!", true, { mood: "arguing" }, "floor1")).toBe("Rude!");
        expect(stampSay(11, "Wait!", false, { mood: "rushing" }, "floor4")).toBeUndefined();
        expect(stampSay(12, "Ew!", false, { mood: "stink" }, "floor4")).toBe("Ew!");
    });
});
