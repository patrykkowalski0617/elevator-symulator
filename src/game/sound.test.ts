import { SOUNDS, WANTED, play, setMusic, setMotion, setCrowd, hush } from "./sound";

// a stand-in for the browser's audio: every call answers with another stand-in, so a sound can be "played" without a speaker
const fake: any = new Proxy(function() {}, {
    get: (_t, k) => (k === "length" || k === "sampleRate" ? 0 : fake),
    set: () => true,
    apply: () => fake
});

describe("sound", () => {
    it("has unique ids, and every synthesized sound can be played", () => {
        const ids = SOUNDS.map(s => s.id as string).concat(WANTED.map(w => w.id));
        // a wanted sample may replace a synthesized sound (same id), but each list has its own ids once
        expect(new Set(SOUNDS.map(s => s.id)).size).toBe(SOUNDS.length);
        expect(new Set(WANTED.map(w => w.id)).size).toBe(WANTED.length);
        expect(ids.length).toBeGreaterThan(SOUNDS.length);
        SOUNDS.forEach(s => expect(() => s.play({ c: fake, out: fake, t: 0 })).not.toThrow());
    });

    it("is silent and harmless where there is no audio (tests, old browsers)", () => {
        expect(() => {
            play("ding");
            setMusic(1);
            setMotion(2);
            setCrowd(1);
            hush();
        }).not.toThrow();
    });
});
