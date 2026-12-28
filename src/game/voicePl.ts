// How a Polish word is said, sound by sound, for the babble of voice.ts. Polish is read almost as it is written, so it takes a few rules only:
// the letter pairs (sz, cz, rz, dz, ch), the soft consonants (ś, ci, ń...), the nasal ą and ę, voiced consonants losing their voice, and the
// stress on the syllable before the last one.
import { Syl } from "./voice";

const VOWELS = "aeiouyąęó";
const isVowelLetter = (c: string | undefined) => !!c && VOWELS.indexOf(c) >= 0;

/** what one vowel letter sounds like (names of SOUNDS in voice.ts): y is the English short i */
const VOWEL: { [c: string]: string } = { a: "a", e: "e", i: "i", o: "O", u: "u", ó: "u", y: "I", ą: "O", ę: "e" };

const PAIRS: { [s: string]: string } = { sz: "sh", cz: "ch", rz: "zh", ch: "h", dz: "dz", dż: "j", dź: "jj" };
const SINGLE: { [c: string]: string } = {
    b: "b", c: "ts", ć: "chj", d: "d", f: "f", g: "g", h: "h", j: "y", k: "k", l: "l", ł: "w", m: "m", n: "n", ń: "ny",
    p: "p", q: "k", r: "rr", s: "s", ś: "sj", t: "t", v: "v", w: "v", z: "z", ź: "zj", ż: "zh"
};
/** a consonant followed by an "i" that softens it */
const SOFTENED: { [ph: string]: string } = { s: "sj", z: "zj", ts: "chj", dz: "jj", n: "ny" };

/** every voiced consonant that has a voiceless twin, and the twin */
const VOICELESS: { [ph: string]: string } = { b: "p", d: "t", g: "k", v: "f", z: "s", zh: "sh", zj: "sj", dz: "ts", j: "ch", jj: "chj" };
const UNVOICED = new Set(["p", "t", "k", "f", "s", "sh", "sj", "ts", "ch", "chj", "h"]);

/** the little words: never stressed */
export const WEAK_PL = new Set(
    "a i o u w z na do po za od bo że to się nie ci mu mi go ja ty on we ze co jak czy już by no ale tu tam mnie cię".split(" ")
);

interface Ph {
    ph: string;
    vowel: boolean;
}

/** the letters of a word as a run of sounds */
const soundsOf = (word: string): Ph[] => {
    const out: Ph[] = [];
    const cons = (ph: string) => out.push({ ph, vowel: false });
    const vowel = (ph: string) => out.push({ ph, vowel: true });
    let i = 0;
    while (i < word.length) {
        const c = word[i];
        if (isVowelLetter(c)) {
            const next = word[i + 1] || "";
            if (c === "u" && /[ae]/.test(word[i - 1] || "") && !/^(na|za|po)u/.test(word.slice(Math.max(0, i - 2)))) {
                cons("w"); // "au-to", "Eu-ro-pa", but "na-u-ka"
            } else {
                vowel(VOWEL[c]);
                if (c === "ą" || c === "ę") {
                    // the nose: an m before p and b, an n before t and d, the back of the mouth before k and g
                    if (/[pb]/.test(next)) {
                        cons("m");
                    } else if (/[tdc]/.test(next)) {
                        cons("n");
                    } else if (/[kg]/.test(next)) {
                        cons("ng");
                    } else if (c === "ą" || next) {
                        cons("w");
                    }
                }
            }
            i++;
            continue;
        }
        if (c === "x") {
            cons("k");
            cons("s");
            i++;
            continue;
        }
        const pair = PAIRS[word.slice(i, i + 2)];
        const ph = pair || SINGLE[c];
        i += pair ? 2 : 1;
        if (!ph) {
            continue;
        }
        if (word[i] === "i") {
            // "si", "ni", "ci": the i softens the consonant; before another vowel it is not said itself ("siano", "pies")
            const soft = SOFTENED[ph];
            cons(soft || ph);
            if (isVowelLetter(word[i + 1])) {
                if (!soft) {
                    cons("y");
                }
                i++;
            }
            continue;
        }
        cons(ph);
    }
    return out;
};

/** w and rz lose their voice after a voiceless sound ("kwiat", "trzy"); any voiced one does at the end of a word and before a voiceless one */
const devoice = (s: Ph[]): Ph[] => {
    s.forEach((x, k) => {
        if (k > 0 && (x.ph === "v" || x.ph === "zh") && UNVOICED.has(s[k - 1].ph)) {
            x.ph = VOICELESS[x.ph];
        }
    });
    for (let k = s.length - 1; k >= 0; k--) {
        if (VOICELESS[s[k].ph] && (k === s.length - 1 || UNVOICED.has(s[k + 1].ph))) {
            s[k].ph = VOICELESS[s[k].ph];
        }
    }
    return s;
};

/** how a written Polish word is said: its syllables, sound by sound. A word without a vowel ("w", "z") has none */
export const phonemesOfPl = (word: string): Syl[] => {
    const s = devoice(soundsOf(word));
    const nuclei: number[] = [];
    s.forEach((x, k) => x.vowel && nuclei.push(k));
    // between two vowels the last consonant starts the next syllable, two of them when the last is an r, an l or an ł ("do-bry")
    const starts = nuclei.map((at, n) => {
        if (n === 0) {
            return 0;
        }
        const between = at - nuclei[n - 1] - 1;
        const two = between >= 2 && /^(rr|l|w)$/.test(s[at - 1].ph);
        return at - Math.min(between, two ? 2 : 1);
    });
    const strongAt = Math.max(0, nuclei.length - 2);
    const laughter = /^(h[aeiouy]){2,}h?$/.test(word);
    return nuclei.map((at, n) => ({
        on: s.slice(starts[n], at).map(x => x.ph),
        nuc: s[at].ph,
        coda: s.slice(at + 1, n + 1 < nuclei.length ? starts[n + 1] : s.length).map(x => x.ph),
        strong: laughter || (n === strongAt && !WEAK_PL.has(word))
    }));
};
