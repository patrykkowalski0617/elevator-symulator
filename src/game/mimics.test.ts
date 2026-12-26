import { FACES } from "../components/stickman/StickMan";
import { HOLD, holdFor, mayCut, newMimic, pauseMimic, showMimic } from "./mimics";

const yawning = () => {
    const m = newMimic("yawning", 0);
    holdFor(m, 3000, 0);
    return m;
};

test("a yawn is yawned to its end: neither joy nor anger cuts it, and then the face follows the feeling", () => {
    const m = yawning();
    ["happy", "hopeful", "calm", "disappointed", "angry"].forEach(x => expect(showMimic(m, x, 1000)).toBe("yawning"));
    expect(showMimic(m, "happy", 2999)).toBe("yawning");
    expect(showMimic(m, "happy", 3000)).toBe("happy");
});

test("the hand of the player and the power cut are answered at once, and the sound of the yawn stops", () => {
    ["lifted", "cheered", "panic", "crying"].forEach(x => {
        const m = yawning();
        const stop = jest.fn();
        m.yawn = { no: 1, at: 0, s: 3, stop };
        expect(showMimic(m, x, 500)).toBe(x);
        expect(stop).toHaveBeenCalledTimes(1);
        expect(m.yawn).toBeUndefined();
    });
});

test("a sneeze is cut only by an alarm; a gesture gives way to a strong feeling, not to a plain face", () => {
    expect(mayCut("cheered", "sneezing")).toBe(false);
    expect(mayCut("lifted", "sneezing")).toBe(true);
    expect(mayCut("furious", "happy")).toBe(true);
    expect(mayCut("calm", "happy")).toBe(false);
});

test("what loops is not held at all", () => {
    const m = newMimic("bored", 0);
    expect(showMimic(m, "impatient", 1)).toBe("impatient");
    expect(showMimic(m, "calm", 2)).toBe("calm");
});

test("the pause stops the clock of a face", () => {
    const m = yawning();
    pauseMimic(m, true, 1000);
    expect(showMimic(m, "happy", 60000)).toBe("yawning");
    pauseMimic(m, false, 60000);
    expect(showMimic(m, "happy", 61900)).toBe("yawning");
    expect(showMimic(m, "happy", 62001)).toBe("happy");
});

test("every face that is held exists", () => {
    Object.keys(HOLD).forEach(k => expect(FACES[k]).toBeTruthy());
});
