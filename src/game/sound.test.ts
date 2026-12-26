import { MASTER, SOUNDS, WANTED, makeupDb, play, setMusic, setMotion, setCrowd, hush } from "./sound";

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

    it("knows the makeup gain of a compressor as the browser adds it (measured in Chrome)", () => {
        // threshold, knee, ratio -> dB measured on a steady quiet tone through a DynamicsCompressorNode
        const measured: Array<[number, number, number, number]> = [
            [-12, 6, 4, 4.249],
            [-14, 6, 4, 5.152],
            [-16, 6, 4, 6.051],
            [-2, 0, 20, 1.14],
            [-1.5, 0, 20, 0.853],
            [-24, 30, 12, 3.66]
        ];
        measured.forEach(([t, k, r, db]) => expect(Math.abs(makeupDb(t, k, r) - db)).toBeLessThan(0.01));
    });

    it("keeps the master section sane: the compressor before the limiter, both under the top", () => {
        expect(MASTER.comp.threshold).toBeLessThan(MASTER.limit.threshold);
        expect(MASTER.limit.threshold).toBeLessThan(0);
        expect(MASTER.limit.ratio).toBeGreaterThanOrEqual(MASTER.comp.ratio);
    });
});
