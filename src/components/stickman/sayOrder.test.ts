import { intense, setSayOwner, sayEdge } from "./sayOrder";

test("the edge of a bubble is the owner's colour, more intense", () => {
    expect(intense("hsla(120, 30%, 30%, 0.7)")).toBe("hsl(120, 57%, 46%)");
    expect(intense("#e8791c")).toMatch(/^hsl\(27, /);
    setSayOwner(7, "hsla(200, 30%, 30%, 0.7)");
    expect(sayEdge(7)).toEqual({ "--say-edge": "hsl(200, 57%, 46%)" });
    expect(sayEdge(99)).toEqual({});
});
import { lively } from "./sayOrder"; test("people are lively", () => expect(lively("hsla(90, 30%, 30%, 0.7)")).toBe("hsl(90, 52%, 40%)"));
