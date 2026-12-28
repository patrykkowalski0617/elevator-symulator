import { jokes } from "../i18n/pl/jokes";
import { speech } from "../i18n/pl/speech";
import { MOUTHS, plan, SOUNDS } from "./voice";
import { phonemesOfPl } from "./voicePl";

const said = (w: string) => phonemesOfPl(w).map(s => [...s.on, s.nuc, ...s.coda].join(" ")).join(" . ");

describe("Polish words are said as Polish says them", () => {
    const words: Array<[string, string]> = [
        ["szafa", "sh a . f a"],
        ["cześć", "ch e sj chj"],
        ["siano", "sj a . n O"],
        ["pies", "p y e s"],
        ["nic", "ny i ts"],
        ["dzień", "jj e ny"],
        ["rzeka", "zh e . k a"],
        ["trzy", "t sh I"],
        ["kwiat", "k f y a t"],
        ["chleb", "h l e p"],
        ["sąsiad", "s O w . sj a t"],
        ["zęby", "z e m . b I"],
        ["się", "sj e"],
        ["auto", "a w . t O"],
        ["nauka", "n a . u . k a"],
        ["łódź", "w u chj"]
    ];
    words.forEach(([w, ph]) =>
        it(`${w}: ${ph}`, () => {
            expect(said(w)).toBe(ph);
        })
    );

    it("the stress is on the syllable before the last", () => {
        expect(phonemesOfPl("winda").map(s => s.strong)).toEqual([true, false]);
        expect(phonemesOfPl("sąsiadka").map(s => s.strong)).toEqual([false, true, false]);
    });

    it("every word of every bubble has sounds the mouth knows", () => {
        const lines = [...Object.values(jokes), ...Object.values(speech)].join(" ").toLowerCase();
        (lines.match(/[a-ząćęłńóśźż]+/g) || []).forEach(w =>
            phonemesOfPl(w).forEach(s => [...s.on, s.nuc, ...s.coda].forEach(ph => expect(SOUNDS[ph]).toBeDefined()))
        );
    });

    it("the Polish line is babbled, and the special sounds are still known by the English one", () => {
        const mouth = MOUTHS.pl!;
        const p = plan("made it", { id: 1 }, { line: "W windzie", mouth });
        expect(p && p.syl.length).toBe(2);
        expect(p && p.special.length).toBe(0);
        const sniff = plan("Sniff...", { id: 1 }, { line: "Chlip...", mouth });
        expect(sniff && sniff.special[0].kind).toBe("sniff");
    });
});
