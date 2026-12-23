import { personColor, hueOf } from "./palette";

test("a person wears exactly the hue of the wall of their floor, only saturated", () => {
    for (let f = 0; f < 7; f++) {
        expect(personColor(hueOf(7, f))).toBe(`hsl(${Math.round(hueOf(7, f))}, 85%, 50%)`);
    }
});
