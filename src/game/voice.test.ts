import { CHATS, JOKES } from "./jokes";
import { MAX_S, PROSODY, SOUNDS, phonemesOf, plan, syllablesOf } from "./voice";

const said = (w: string) => phonemesOf(w).map(s => [...s.on, s.nuc, ...s.coda].join(" ")).join(" . ");

describe("the babble has as many syllables as the words are said with", () => {
    const count: Array<[string, number]> = [
        ["made", 1],
        ["time", 1],
        ["smile", 1],
        ["are", 1],
        ["cheese", 1],
        ["the", 1],
        ["table", 2],
        ["little", 2],
        ["makes", 1],
        ["boxes", 2],
        ["places", 2],
        ["baked", 1],
        ["wanted", 2],
        ["lonely", 2],
        ["careful", 2],
        ["maybe", 2],
        ["bicycles", 3],
        ["being", 2],
        ["hahaha", 3],
        ["it", 1]
    ];
    count.forEach(([w, n]) =>
        it(`${w}: ${n}`, () => {
            expect(syllablesOf(w).length).toBe(n);
            expect(phonemesOf(w).length).toBe(n);
        })
    );

    it("the silent e joins the syllable before it", () => {
        expect(syllablesOf("made")).toEqual(["made"]);
        expect(syllablesOf("lonely")).toEqual(["lone", "ly"]);
    });

    it('"made it" is two syllables', () => {
        const p = plan("made it", { id: 1 });
        expect(p && p.syl.length).toBe(2);
    });
});

describe("the words are said as English is said, not as it is written", () => {
    const words: Array<[string, string]> = [
        ["made", "m eI d"],
        ["cat", "k ae t"],
        ["nice", "n aI s"],
        ["time", "t aI m"],
        ["the", "dh @"],
        ["cheese", "ch i z"],
        ["makes", "m eI k s"],
        ["dogs", "d O g z"],
        ["baked", "b eI k t"],
        ["night", "n aI t"],
        ["know", "n oU"],
        ["down", "d aU n"],
        ["phone", "f oU n"],
        ["thanks", "th ae ng k s"],
        ["little", "l I . t @ l"],
        ["happy", "h ae . p i"],
        ["paper", "p eI . p @ r"],
        ["nation", "n eI . sh @ n"],
        ["laughing", "l ae f . I ng"],
        ["friends", "f r e n d z"]
    ];
    words.forEach(([w, ph]) =>
        it(`${w}: ${ph}`, () => {
            expect(said(w)).toBe(ph);
        })
    );

    it("the stress falls where English puts it", () => {
        expect(phonemesOf("about").map(s => s.strong)).toEqual([false, true]);
        expect(phonemesOf("paper").map(s => s.strong)).toEqual([true, false]);
        expect(phonemesOf("information").map(s => s.strong)).toEqual([false, false, true, false]);
    });

    it("every line of the jokes and chats is read into known sounds, in order, and fits in the time of a line", () => {
        [...JOKES, ...CHATS].forEach(lines =>
            lines.forEach(line =>
                Object.keys(PROSODY).forEach(mood => {
                    const p = plan(line, { id: 7, mood });
                    if (!p) {
                        return;
                    }
                    expect(p.total).toBeLessThanOrEqual(MAX_S + 0.1);
                    let t = 0;
                    p.syl.forEach(s => {
                        expect(SOUNDS[s.segs[s.nuc].ph].kind).toBe("vowel");
                        s.segs.forEach(g => {
                            expect(SOUNDS[g.ph]).toBeDefined();
                            expect(g.at).toBeGreaterThanOrEqual(t - 1e-9);
                            expect(g.d).toBeGreaterThan(0);
                            t = g.at + g.d;
                        });
                    });
                })
            )
        );
    });

    it("the stressed syllable is longer than a little word", () => {
        const p = plan("the paper", { id: 3 });
        expect(p).toBeDefined();
        const [the, pa] = p!.syl;
        expect(pa.segs[pa.nuc].d).toBeGreaterThan(the.segs[the.nuc].d * 1.5);
    });

    it("the same words in the same mouth are planned the same", () => {
        expect(plan("Going up?", { id: 5, mood: "talking" })).toEqual(plan("Going up?", { id: 5, mood: "talking" }));
    });
});
