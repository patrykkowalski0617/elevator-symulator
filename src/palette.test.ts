import { personColor } from "./palette";

test("the people of the ground floor wear the yellow of the faces, the others their own hue in the same family", () => {
    expect(personColor(60)).toBe("#fad514");
    const all = [0, 1, 2, 3, 4, 5, 6].map(i => personColor(60 + 45 * i));
    expect(new Set(all).size).toBe(7);
    all.forEach(c => expect(c).toMatch(/^#[0-9a-f]{6}$/));
});
