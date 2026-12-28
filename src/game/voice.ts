import { getLang, Lang, t as translate } from "../i18n";
import { Kit, gate, noise, panOf, panOfPerson, stage, tone } from "./sound";
import { phonemesOfPl, WEAK_PL } from "./voicePl";

// The people do not talk, but their speech bubbles babble: the words of the bubble said by a little synthesized cartoon mouth (see TOON),
// so that the babble sounds like the English of the bubble without being words. Every word is read as English is said (not as it is written: "made" is one
// syllable with a long a, "the" is a quick "thuh"), sound by sound: the vowels are shapes of the mouth (three resonances that glide from one
// sound to the next), the consonants are hisses (s, sh, f, h), stops (a silence and a burst, a puff after p, t, k) and murmurs (m, n, l, r).
// The rhythm is the rhythm of English: the stressed syllable is long and loud, the little words are quick, the end of a phrase is drawn
// out, a comma is a breath. The MELODY follows the punctuation (a question rises, an exclamation begins with a stress, three dots fall
// away), the way of speaking follows the MOOD (the angry one is low, short and harsh; the crying one slow, soft and trembling; the one in a
// panic high, quick and shaky; the one who is cool flat). Who speaks decides the register (a kid is high, an elder low and quavering, the
// VIP deep and slow, and everybody else has a voice of their own from their number). The stressed syllables sit on notes of the C major
// pentatonic scale, so the babble goes well with the rest of the sounds. The same words in the same mouth always sound the same.
// In a language with a mouth of its own (MOUTHS: Polish, voicePl.ts) the words of the bubble as the player reads it are babbled instead.
// phonemesOf() reads a word, plan() times the sounds of a line (no audio, so both can be tested); speak() plays them.

export interface Voice {
    id?: number;
    kind?: string;
    look?: string;
    vip?: boolean;
    /** the mood the words are said in, or "greeting" (a role line when somebody walks in), or "talking" (a joke or a chat in line) */
    mood?: string;
    side?: string;
    /** a quarrel: it is heard even over somebody else's words */
    priority?: boolean;
}

type Shape = "fall" | "rise" | "flat" | "bounce" | "wobble" | "stair" | "laugh";

interface Prosody {
    /** ms per syllable */
    rate: number;
    /** shift of the whole line, in steps of the scale */
    shift: number;
    /** how much the melody moves, in steps */
    range: number;
    shape: Shape;
    wave: OscillatorType;
    /** vibrato depth in cents (0: none) */
    vib: number;
    gain: number;
    /** how much of the syllable sounds (the rest is a gap): short is clipped, long runs together */
    gate: number;
    /** below 1 the mouth is bigger (lower formants), above 1 smaller */
    formant: number;
    /** a whisper: noise instead of a voice */
    whisper?: boolean;
}

const P = (rate: number, shift: number, range: number, shape: Shape, wave: OscillatorType, vib: number, gain: number, gate: number, formant = 1, whisper = false): Prosody => ({
    rate,
    shift,
    range,
    shape,
    wave,
    vib,
    gain,
    gate,
    formant,
    whisper
});

/** every mood that has words (see SAYS in StickMan.tsx), and the two that are not moods: "greeting" and "talking" */
export const PROSODY: { [mood: string]: Prosody } = {
    talking: P(112, 0, 3, "bounce", "triangle", 0, 1, 0.8),
    greeting: P(115, 1, 3, "fall", "triangle", 0, 1, 0.8),
    panic: P(78, 5, 4, "wobble", "sawtooth", 45, 1.1, 0.6, 1.1),
    fleeing: P(78, 3, 3, "stair", "sawtooth", 0, 1.05, 0.6, 1.05),
    rushing: P(74, 2, 3, "rise", "sawtooth", 0, 1, 0.65),
    naughty: P(92, 3, 3, "bounce", "triangle", 0, 1, 0.55, 1.1),
    balloon: P(135, 3, 3, "fall", "triangle", 30, 0.9, 0.9, 1.1),
    sleepwalk: P(112, 0, 3, "bounce", "triangle", 0, 1.35, 0.8), // his mumbling: the everyday voice, 35% louder (the user)
    shush: P(105, -2, 1, "flat", "sawtooth", 0, 1.1, 0.9, 1, true),
    complaining: P(95, 1, 3, "stair", "sawtooth", 0, 1.2, 0.65, 0.95),
    cutting: P(100, 1, 2, "fall", "triangle", 0, 1, 0.85),
    irritated: P(100, -1, 2, "flat", "sawtooth", 0, 1, 0.6),
    pushy: P(92, 0, 3, "bounce", "sawtooth", 0, 1, 0.6),
    arguing: P(84, 1, 3, "stair", "sawtooth", 0, 1.2, 0.6, 0.95),
    makeup: P(130, -1, 2, "fall", "triangle", 0, 0.8, 0.9),
    crying: P(165, 2, 3, "fall", "triangle", 55, 0.85, 0.95, 1.1),
    laughing: P(100, 2, 4, "laugh", "triangle", 0, 1, 0.55, 1.05),
    embarrassed: P(112, 1, 2, "fall", "triangle", 0, 0.8, 0.85),
    offended: P(80, 4, 3, "stair", "sawtooth", 0, 1.2, 0.5),
    stink: P(82, 3, 3, "stair", "sawtooth", 0, 1.1, 0.5, 0.9),
    cool: P(112, -1, 1, "flat", "triangle", 0, 0.9, 0.85),
    jumper: P(90, 2, 3, "stair", "sawtooth", 0, 1.1, 0.6),
    jumping: P(100, 4, 4, "rise", "triangle", 0, 1.1, 0.9),
    dizzy: P(145, 0, 4, "wobble", "triangle", 60, 0.9, 0.95),
    quitting: P(135, -2, 2, "fall", "triangle", 0, 0.8, 0.9),
    stormoff: P(80, 0, 2, "stair", "sawtooth", 0, 1.2, 0.5, 0.9),
    cheered: P(100, 2, 3, "bounce", "triangle", 0, 1, 0.8),
    flattered: P(120, 3, 3, "rise", "triangle", 0, 0.9, 0.9),
    scolding: P(90, 0, 2, "stair", "sawtooth", 0, 1.1, 0.55),
    cursing: P(85, -1, 2, "stair", "sawtooth", 0, 1.2, 0.5, 0.9),
    joking: P(105, 1, 3, "bounce", "triangle", 0, 1, 0.8)
};

/** the register of a speaker: the scale step the voice rests on (20 is the C below middle C), the size of the mouth, the speed, and a quaver */
interface Person {
    base: number;
    formant: number;
    speed: number;
    vib: number;
    range: number;
}

const REGISTERS: Person[] = [
    { base: 20, formant: 1, speed: 1, vib: 0, range: 1 }, // C3, a low voice
    { base: 23, formant: 0.98, speed: 1, vib: 0, range: 1 }, // G3
    { base: 25, formant: 0.92, speed: 0.95, vib: 0, range: 1 } // C4, a high one
];

/** the roles: the characters have a voice of their own */
const PERSONS: { [who: string]: Person } = {
    kid: { base: 28, formant: 0.8, speed: 0.85, vib: 0, range: 1.3 },
    elder: { base: 20, formant: 1.05, speed: 1.3, vib: 35, range: 0.8 },
    vip: { base: 19, formant: 1.12, speed: 1.2, vib: 0, range: 0.7 },
    tourlead: { base: 25, formant: 0.9, speed: 0.85, vib: 0, range: 1.3 },
    courier: { base: 22, formant: 1, speed: 0.8, vib: 0, range: 1 },
    night: { base: 20, formant: 1.05, speed: 1.4, vib: 0, range: 0.6 },
    dog: { base: 23, formant: 1, speed: 0.95, vib: 0, range: 1.1 },
    inspector: { base: 19, formant: 1.1, speed: 1.15, vib: 0, range: 0.4 },
    music: { base: 24, formant: 0.95, speed: 1.05, vib: 20, range: 1.2 },
    party: { base: 26, formant: 0.9, speed: 0.85, vib: 0, range: 1.4 },
    cart: { base: 19, formant: 1.1, speed: 1.1, vib: 0, range: 0.6 },
    shopper: { base: 24, formant: 0.95, speed: 0.9, vib: 0, range: 1.1 }
};

const personOf = (v: Voice): Person => {
    const who = v.vip
        ? "vip"
        : v.kind === "elder" || v.kind === "kid" || v.kind === "cart"
        ? v.kind
        : v.look === "night"
        ? "night"
        : v.look && PERSONS[v.look]
        ? v.look
        : v.look === "shop"
        ? "shopper"
        : undefined;
    if (who && PERSONS[who]) {
        return PERSONS[who];
    }
    const id = Math.abs(v.id === undefined ? 0 : v.id);
    // every person has a voice of their own: one of three registers, a step or two up or down, a little quicker or slower
    const r = REGISTERS[id % REGISTERS.length];
    const step = (Math.floor(id / 3) % 5) - 2;
    return { ...r, base: r.base + step, speed: r.speed * (0.92 + 0.04 * (Math.floor(id / 15) % 5)) };
};

// ---- the scale: C major pentatonic (C D E G A), counted in steps ---------------------------------------------------------------
const PENT = [0, 2, 4, 7, 9];
export const midiOfStep = (i: number): number => 12 * Math.floor(i / 5) + PENT[((i % 5) + 5) % 5];
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** words whose last "e" is said (the rule below would swallow it) */
const SAID_E = ["maybe", "recipe", "cafe", "karaoke", "ukulele", "apostrophe", "catastrophe", "sesame", "simile", "adobe", "coyote", "karate"];
/** endings after which an "e" in the middle of a word is silent: "lonely", "careful", "homeless", "excitement" */
const AFTER_SILENT_E = /^(ly|ful|fully|ment|ments|ness|less)$/;

/**
 * The syllables of an English word, as they are said: one for every group of vowels, except an "e" that is not said. A final "e" after a
 * consonant is silent ("made", "time", "are", "cheese"), but not in "table" or "little"; so is the "e" of "-es" ("makes", but "boxes",
 * "places") and of "-ed" ("baked", but "wanted"), and the "e" before "-ly", "-ful", "-ness"... ("lonely"). A silent syllable joins the one
 * before it, so its consonants stay at the end of that one.
 */
export const syllablesOf = (word: string): string[] => {
    if (/[aeouy]ing$/.test(word) && word.length > 4) {
        return [...syllablesOf(word.slice(0, -3)), "ing"];
    }
    const parts = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?|[^aeiouy]+$/g) || [word];
    if (parts.length < 2 || SAID_E.indexOf(word) >= 0) {
        return parts;
    }
    const silent = (k: number): boolean => {
        const p = parts[k];
        if (k === 0) {
            return false;
        }
        if (k === parts.length - 1) {
            if (/^[^aeiouy]+e$/.test(p)) {
                return !/[^aeiouy]le$/.test(p); // "made", "smile", but "ta-ble"
            }
            if (/^[^aeiouy]+es$/.test(p)) {
                return !/(s|x|z|ch|sh|c|g|[^aeiouy]l)es$/.test(p); // "makes", but "bo-xes", "ta-bles"
            }
            if (/^[^aeiouy]+ed$/.test(p)) {
                return !/[td]ed$/.test(p); // "baked", but "wan-ted"
            }
            return false;
        }
        return /^[^aeiouy]+e$/.test(p) && AFTER_SILENT_E.test(parts.slice(k + 1).join(""));
    };
    const out: string[] = [];
    parts.forEach((p, k) => {
        if (out.length && silent(k)) {
            out[out.length - 1] += p;
        } else {
            out.push(p);
        }
    });
    return out;
};

// ---- the sounds of English ------------------------------------------------------------------------------------------------------
// A vowel is the shape of the mouth: its three lowest resonances (Hz, an adult voice); a diphthong glides from one shape to another.
// A consonant is a voiced murmur (m, n, l, r, w, y: a shape of their own), a hiss (s, sh, f, th, h: noise of a color), or a stop (p, t, k,
// b, d, g: a silence and a little burst, with a puff of air after p, t, k). The second resonance of a stop starts at a place of its own
// (the lips, the teeth ridge, the palate, the soft palate): the glide from there into the vowel is how the ear tells "ba", "da" and "ga".

type Kind = "vowel" | "stop" | "fric" | "aff" | "h" | "nasal" | "liquid";
interface Hiss {
    f: number;
    q: number;
    type: BiquadFilterType;
    /** loudness of the noise (the noise of a hiss, the burst of a stop) */
    v: number;
}
interface Sound {
    kind: Kind;
    voiced: boolean;
    F: number[];
    /** a diphthong: the shape it glides to */
    to?: number[];
    hiss?: Hiss;
}

const Vw = (F: number[], to?: number[]): Sound => ({ kind: "vowel", voiced: true, F, to });
const Cn = (kind: Kind, voiced: boolean, F: number[], hiss?: Hiss): Sound => ({ kind, voiced, F, hiss });
const H = (f: number, q: number, type: BiquadFilterType, v: number): Hiss => ({ f, q, type, v });
const LIPS = [300, 900, 2300];
const RIDGE = [300, 1700, 2600];
const PALATE = [300, 2000, 2600];
const VELUM = [300, 2200, 2500];

export const SOUNDS: { [ph: string]: Sound } = {
    i: Vw([280, 2250, 2900]),
    I: Vw([400, 1950, 2600]),
    e: Vw([550, 1800, 2550]),
    ae: Vw([680, 1700, 2450]),
    a: Vw([750, 1150, 2450]),
    O: Vw([580, 880, 2450]),
    o: Vw([480, 900, 2400]),
    U: Vw([450, 1050, 2350]),
    u: Vw([310, 900, 2250]),
    V: Vw([640, 1200, 2400]),
    "@": Vw([500, 1450, 2450]),
    "3": Vw([480, 1350, 1700]),
    eI: Vw([550, 1800, 2550], [330, 2200, 2850]),
    aI: Vw([750, 1200, 2450], [350, 2100, 2750]),
    oU: Vw([500, 950, 2400], [340, 850, 2250]),
    aU: Vw([750, 1150, 2450], [400, 950, 2300]),
    OI: Vw([580, 880, 2450], [350, 2050, 2700]),
    // the p is the faintest burst of all (a low puff from the lips): it gets more, or "party" is heard as "arty"
    p: Cn("stop", false, LIPS, H(750, 0.7, "bandpass", 0.13)),
    b: Cn("stop", true, LIPS, H(750, 0.7, "bandpass", 0.07)),
    t: Cn("stop", false, RIDGE, H(4200, 1, "bandpass", 0.06)),
    d: Cn("stop", true, RIDGE, H(3800, 1, "bandpass", 0.035)),
    k: Cn("stop", false, VELUM, H(2100, 1.5, "bandpass", 0.08)),
    g: Cn("stop", true, VELUM, H(2000, 1.5, "bandpass", 0.045)),
    // a sharp, high s (a dull, low one is heard as a lisp)
    s: Cn("fric", false, RIDGE, H(7000, 1.8, "bandpass", 0.02)),
    z: Cn("fric", true, RIDGE, H(6800, 1.8, "bandpass", 0.011)),
    sh: Cn("fric", false, PALATE, H(2800, 1.3, "bandpass", 0.03)),
    zh: Cn("fric", true, PALATE, H(2700, 1.3, "bandpass", 0.016)),
    f: Cn("fric", false, LIPS, H(3500, 0.5, "highpass", 0.0035)),
    v: Cn("fric", true, LIPS, H(3500, 0.5, "highpass", 0.0025)),
    // th is short and faint: a long one is a lisp
    th: Cn("fric", false, RIDGE, H(4000, 0.5, "highpass", 0.0015)),
    dh: Cn("fric", true, RIDGE, H(4000, 0.5, "highpass", 0.0008)),
    ch: Cn("aff", false, PALATE, H(2900, 1.3, "bandpass", 0.032)),
    j: Cn("aff", true, PALATE, H(2800, 1.3, "bandpass", 0.018)),
    h: Cn("h", false, [500, 1450, 2450]),
    m: Cn("nasal", true, [260, 1000, 2200]),
    n: Cn("nasal", true, [260, 1500, 2500]),
    ng: Cn("nasal", true, [260, 2000, 2600]),
    l: Cn("liquid", true, [360, 1050, 2700]),
    r: Cn("liquid", true, [420, 1150, 1550]),
    w: Cn("liquid", true, [300, 700, 2200]),
    y: Cn("liquid", true, [280, 2200, 2950]),
    // Polish (voicePl.ts): c and dz; the soft ś, ź, ć, dź and ń; the r of the tip of the tongue
    ts: Cn("aff", false, RIDGE, H(6500, 1.6, "bandpass", 0.026)),
    dz: Cn("aff", true, RIDGE, H(6300, 1.6, "bandpass", 0.015)),
    sj: Cn("fric", false, PALATE, H(4600, 1.5, "bandpass", 0.026)),
    zj: Cn("fric", true, PALATE, H(4400, 1.5, "bandpass", 0.014)),
    chj: Cn("aff", false, PALATE, H(4600, 1.5, "bandpass", 0.03)),
    jj: Cn("aff", true, PALATE, H(4400, 1.5, "bandpass", 0.017)),
    ny: Cn("nasal", true, [260, 2200, 2900]),
    rr: Cn("liquid", true, [400, 1500, 2500])
};
const isVowel = (ph: string) => !!SOUNDS[ph] && SOUNDS[ph].kind === "vowel";

/** a syllable as it is said: the consonants before the vowel, the vowel, the consonants after it, and whether it carries the stress */
export interface Syl {
    on: string[];
    nuc: string;
    coda: string[];
    strong: boolean;
}

/** a word said "by heart": its sounds, " . " between the syllables, ' before the stressed one (the first one when none is marked) */
const fromSpec = (spec: string): Syl[] => {
    const marked = spec.indexOf("'") >= 0;
    return spec.split(" . ").map((p, k) => {
        const phs = p.replace("'", "").trim().split(/\s+/);
        const vi = Math.max(0, phs.findIndex(isVowel));
        return { on: phs.slice(0, vi), nuc: phs[vi], coda: phs.slice(vi + 1), strong: marked ? p.trim()[0] === "'" : k === 0 };
    });
};

// English is not said as it is written: the little words are said quickly with a lazy vowel ("the" is "thuh"), and the most common
// words that break the rules are said by heart
const WORDS: { [w: string]: string } = {
    a: "@",
    an: "@ n",
    the: "dh @",
    of: "@ v",
    to: "t @",
    and: "@ n d",
    or: "O r",
    for: "f @ r",
    from: "f r @ m",
    as: "@ z",
    than: "dh @ n",
    but: "b @ t",
    at: "@ t",
    can: "k @ n",
    was: "w @ z",
    are: "a r",
    were: "w 3",
    your: "y O r",
    youre: "y O r",
    them: "dh @ m",
    you: "y u",
    do: "d u",
    who: "h u",
    whose: "h u z",
    two: "t u",
    too: "t u",
    i: "aI",
    im: "aI m",
    ive: "aI v",
    id: "aI d",
    is: "I z",
    his: "h I z",
    has: "h ae z",
    one: "w V n",
    once: "w V n s",
    done: "d V n",
    none: "n V n",
    come: "k V m",
    some: "s V m",
    love: "l V v",
    above: "@ . 'b V v",
    have: "h ae v",
    give: "g I v",
    live: "l I v",
    gone: "g O n",
    there: "dh e r",
    where: "w e r",
    their: "dh e r",
    theyre: "dh e r",
    here: "h i r",
    what: "w V t",
    whats: "w V t s",
    want: "w a n t",
    water: "'w O . t @ r",
    through: "th r u",
    four: "f O r",
    our: "aU r",
    hour: "aU r",
    eight: "eI t",
    could: "k U d",
    would: "w U d",
    should: "sh U d",
    said: "s e d",
    says: "s e z",
    does: "d V z",
    doesnt: "'d V . z @ n t",
    dont: "d oU n t",
    wont: "w oU n t",
    cant: "k ae n t",
    isnt: "'I . z @ n t",
    didnt: "'d I . d @ n t",
    wasnt: "'w V . z @ n t",
    friend: "f r e n d",
    again: "@ . 'g e n",
    any: "'e . n i",
    many: "'m e . n i",
    busy: "'b I . z i",
    people: "'p i . p @ l",
    laugh: "l ae f",
    enough: "@ . 'n V f",
    tough: "t V f",
    great: "g r eI t",
    break: "b r eI k",
    heart: "h a r t",
    been: "b I n",
    eye: "aI",
    buy: "b aI",
    guy: "g aI",
    very: "'v e . r i",
    every: "'e v . r i",
    hello: "h @ . 'l oU",
    okay: "oU . 'k eI",
    ok: "oU . 'k eI",
    oh: "oU",
    ah: "a",
    aah: "a",
    huh: "h V",
    uh: "V",
    um: "V m",
    ugh: "V g",
    hey: "h eI",
    wow: "w aU",
    yay: "y eI",
    oops: "u p s",
    phew: "f y u",
    whoa: "w oU",
    yeah: "y e",
    yes: "y e s",
    no: "n oU",
    so: "s oU",
    go: "g oU",
    hi: "h aI",
    bye: "b aI",
    sorry: "'s a . r i",
    elevator: "'e . l @ . v eI . t @ r",
    manager: "'m ae . n I . j @ r",
    floor: "f l O r",
    door: "d O r",
    minute: "'m I . n I t",
    move: "m u v",
    lose: "l u z",
    women: "'w I . m I n",
    woman: "'w U . m @ n",
    sure: "sh U r",
    money: "'m V . n i",
    mother: "'m V . dh @ r",
    brother: "'b r V . dh @ r",
    other: "'V . dh @ r",
    nothing: "'n V . th I ng",
    month: "m V n th",
    son: "s V n",
    young: "y V ng",
    country: "'k V n . t r i",
    touch: "t V ch",
    double: "'d V . b @ l",
    trouble: "'t r V . b @ l",
    blood: "b l V d",
    pizza: "'p i t . s @",
    idea: "aI . 'd i . @",
    really: "'r i . l i",
    piano: "p i . 'ae . n oU",
    radio: "'r eI . d i . oU",
    video: "'v I . d i . oU",
    police: "p @ . 'l i s",
    machine: "m @ . 'sh i n",
    because: "b I . 'k O z",
    before: "b I . 'f O r",
    together: "t @ . 'g e . dh @ r",
    tomorrow: "t @ . 'm a . r oU",
    today: "t @ . 'd eI",
    tonight: "t @ . 'n aI t",
    always: "'O l . w eI z",
    also: "'O l . s oU",
    half: "h ae f",
    father: "'f a . dh @ r",
    poor: "p U r",
    beautiful: "'b y u . t @ . f @ l",
    coffee: "'k O . f i",
    office: "'O . f I s",
    music: "'m y u . z I k",
    use: "y u z",
    used: "y u z d",
    usually: "'y u . zh u . @ . l i",
    everyone: "'e v . r i . w V n",
    someone: "'s V m . w V n",
    anyone: "'e . n i . w V n",
    something: "'s V m . th I ng",
    anything: "'e . n i . th I ng",
    everything: "'e v . r i . th I ng",
    lift: "l I f t",
    upstairs: "V p . 's t e r z",
    downstairs: "d aU n . 's t e r z",
    excuse: "I k . 's k y u z",
    please: "p l i z",
    thanks: "th ae ng k s",
    thank: "th ae ng k",
    hurry: "'h 3 . r i",
    worry: "'w 3 . r i",
    word: "w 3 d",
    work: "w 3 k",
    world: "w 3 l d",
    worse: "w 3 s",
    worst: "w 3 s t",
    another: "@ . 'n V . dh @ r",
    become: "b I . 'k V m",
    walk: "w O k",
    talk: "t O k",
    calm: "k a m",
    palm: "p a m",
    wolf: "w U l f",
    eyed: "aI d",
    arent: "'a . r @ n t",
    only: "'oU n . l i",
    almost: "'O l . m oU s t",
    already: "O l . 'r e . d i",
    rather: "'r ae . dh @ r",
    monday: "'m V n . d eI",
    complain: "k @ m . 'p l eI n",
    pirate: "'p aI . r @ t",
    family: "'f ae . m @ . l i"
};

/** the little words: never stressed, a little lower and quicker */
const WEAK = new Set(
    (
        "a an the of to and or for from as than but at can was are were your youre them you do is it in on he she we me my his her him its " +
        "with by be been has had did will this that they so if am us our i im ive id there their theyre would could should have does just"
    ).split(" ")
);
const setOf = (s: string) => new Set(s.split(" "));
/** the word is in the list, or a form of a word in it ("schools", "laughing") */
const has = (set: Set<string>, w: string) => set.has(w) || set.has(w.replace(/(es|s|ed|ing)$/, ""));
const DH = setOf("the this that these those they them then there their theyre than though thus with without");
const CH_K = setOf("school chorus christmas character chemistry stomach ache echo chaos technology mechanic");
const F_GH = setOf("laugh laughs laughing laughed enough tough rough cough");
const G_SOFT = setOf(
    "magic danger angel energy engine giant giraffe general gentle imagine ginger original gym germ gem genius gentleman agent legend vegetable emergency"
);
const S_BETWEEN = setOf("basic casino crisis");
const S_WORDS = setOf("us this yes bus gas plus thus bonus chaos its lets whats thats gets");
const Z_SE = setOf("those these cheese please choose rose nose lose close because wise rise raise noise use those whose");
const EA_E = setOf(
    "bread head dead ready heavy weather breakfast sweat sweater health wealth death breath heaven meant deaf instead ahead feather leather measure pleasure treasure spread thread"
);
const EA_EI = setOf("great break steak");
const EAR_E = setOf("bear pear wear swear tear");
const OO_U = setOf("good wood stood foot football hood wool look book took cook hook shook");
const OU_V = setOf("touch young double trouble country cousin couple southern");
const OU_U = setOf("soup group youth route you");
const OU_O = setOf("four pour course court source mourn fourth fourteen");
const OW_OU = setOf("show know low snow slow grow throw blow flow glow own shown known grown bowl row mow tow crow");
const PUT_U = setOf("put push pull full bull bush cushion pudding");
const TO_U = setOf("to do who");
const PREFIX_2 = setOf("a be de re");
const LEGAL2 = setOf("bl br cl cr dr fl fr gl gr pl pr tr th sh ch ph wh qu wr tw sw dw kw");
const LAUGH: { [v: string]: string } = { a: "a", e: "i", i: "i", o: "oU", u: "V" };

/** move the consonants between two vowels to where they are said: "hap-py", "lit-tle", "chil-dren", but "ta-ble", "pa-per" */
const redistribute = (parts: string[]): string[] => {
    const out = parts.slice();
    for (let k = 1; k < out.length; k++) {
        const p = out[k];
        const cluster = (/^[^aeiouy]*/.exec(p) || [""])[0];
        let m = 0;
        if (cluster === "x") {
            m = 1; // "tax-i": the x is two sounds
        } else if (/^(ck|ng|gh)/.test(cluster)) {
            m = 2; // "pock-et", "sing-er", "laugh-ing"
        } else if (k === out.length - 1 && /^[^aeiouy]+les?$/.test(p)) {
            m = Math.max(0, cluster.length - 2); // "lit-tle", "can-dle", but "ta-ble"
        } else if (cluster.length > 2) {
            m = LEGAL2.has(cluster.slice(-2)) ? cluster.length - 2 : cluster.length - 1; // "chil-dren", "hips-ter"
        } else if (cluster.length === 2) {
            m = LEGAL2.has(cluster) ? 0 : 1;
        }
        if (m) {
            out[k - 1] += cluster.slice(0, m);
            out[k] = p.slice(m);
        }
    }
    return out;
};

const VOICED_PH = (ph: string) => !SOUNDS[ph] || SOUNDS[ph].voiced;

/** the sounds of a run of consonant letters */
const consOf = (s: string, o: { start: boolean; onset: boolean; end: boolean; next: string; word: string; softG: boolean; between?: boolean }): string[] => {
    const out: string[] = [];
    let i = 0;
    const word = o.word;
    while (i < s.length) {
        const c = s[i];
        const two = s.slice(i, i + 2);
        const nx = s[i + 1] || o.next;
        const first = o.start && i === 0;
        if (i > 0 && c === s[i - 1]) {
            i++; // a double letter is one sound
            continue;
        }
        if (s.slice(i, i + 3) === "tch") {
            out.push("ch");
            i += 3;
            continue;
        }
        let ph: string[] | null = null;
        switch (two) {
            case "th":
                ph = [DH.has(word) || /[aeiou]th(er|ing)/.test(word) ? "dh" : "th"];
                break;
            case "sh":
                ph = ["sh"];
                break;
            case "ch":
                ph = [has(CH_K, word) ? "k" : "ch"];
                break;
            case "ph":
                ph = ["f"];
                break;
            case "ck":
                ph = ["k"];
                break;
            case "wh":
                ph = ["w"];
                break;
            case "ng":
                ph = o.softG && i + 2 === s.length ? ["n", "j"] : ["ng"];
                break;
            case "nk":
                ph = ["ng", "k"];
                break;
            case "dg":
                ph = ["j"];
                break;
            case "gh":
                ph = first ? ["g"] : has(F_GH, word) ? ["f"] : [];
                break;
            case "kn":
            case "gn":
                ph = first || c === "g" ? ["n"] : null;
                break;
            case "wr":
                ph = first ? ["r"] : null;
                break;
            case "mb":
                ph = o.end && i + 2 === s.length ? ["m"] : null;
                break;
            case "qu":
                ph = ["k", "w"];
                break;
            case "sc":
                ph = /[eiy]/.test(s[i + 2] || o.next) ? ["s"] : null; // "science"
                break;
        }
        if (ph) {
            out.push(...ph);
            i += 2;
            continue;
        }
        switch (c) {
            case "c":
                out.push(/[eiy]/.test(nx) ? "s" : "k");
                break;
            case "g":
                out.push(/[eiy]/.test(nx) && (o.softG || has(G_SOFT, word)) ? "j" : "g");
                break;
            case "x":
                out.push(...(first ? ["z"] : ["k", "s"]));
                break;
            case "q":
                out.push("k");
                break;
            case "s":
                out.push(
                    (o.end && i === s.length - 1 && (out.length ? VOICED_PH(out[out.length - 1]) : !/us$/.test(word)) && !S_WORDS.has(word)) || o.between
                        ? "z"
                        : "s"
                );
                break;
            case "h":
                if (o.onset) {
                    out.push("h");
                }
                break;
            default:
                if (SOUNDS[c] && !isVowel(c)) {
                    out.push(c);
                }
        }
        i++;
    }
    return out;
};

interface Ctx {
    magic: boolean;
    codaL: string;
    open: boolean;
    last: boolean;
    mono: boolean;
    strong: boolean;
    onsetL: string;
    word: string;
    /** the letters of the next syllable */
    nextL: string;
}

/** the vowel of one vowel letter */
const single = (c: string, x: Ctx): string => {
    const r = x.codaL[0] === "r" && x.nextL[0] !== "r";
    if (c === "y") {
        return x.last && !x.mono ? "i" : x.open || x.magic ? "aI" : "I";
    }
    if (!x.strong && !x.mono && x.magic && c === "i") {
        return "I"; // "de-tec-tive", "fa-vo-rite"
    }
    if (!x.strong && !x.mono && !x.magic) {
        // a weak syllable is said with a lazy vowel
        if (x.open && x.last) {
            return c === "o" ? "oU" : c === "i" || c === "e" ? "i" : c === "u" ? "u" : "@";
        }
        if (c === "i" || (c === "e" && x.last && /^[sd]$/.test(x.codaL))) {
            return "I";
        }
        return "@";
    }
    if (r) {
        if (x.magic) {
            return c === "a" ? "e" : c === "e" ? "i" : c === "i" ? "aI" : c === "o" ? "O" : "u";
        }
        return c === "a" ? (/w$/.test(x.onsetL) ? "O" : "a") : c === "o" ? "O" : "3";
    }
    if (x.magic) {
        return ({ a: "eI", e: "i", i: "aI", o: "oU", u: "u" } as { [c: string]: string })[c] || "@";
    }
    if (x.open) {
        if (c === "a") {
            // "pa-per", "ba-by", "ma-king", but "fa-mi-ly", "sa-lad"
            return x.last ? "a" : /^[^aeiouy]+(er|y|ing|or|ous|el|on|ers|ies)$|^[tsc]i(o|a)n/.test(x.nextL) ? "eI" : "ae";
        }
        if (c === "e") {
            return x.last || x.nextL === "ing" ? "i" : "e"; // "me", "be-ing", but "ne-ver", "le-mon"
        }
        if (c === "i") {
            // "hi", "hi-ding", but "ci-ty", "pri-son"
            return x.last && !x.mono ? "i" : x.mono || /^[^aeiouy]+ing$/.test(x.nextL) ? "aI" : "I";
        }
        if (c === "o") {
            return TO_U.has(x.word) ? "u" : "oU";
        }
        return "u";
    }
    switch (c) {
        case "a":
            if (/^l[lkt]/.test(x.codaL) || (x.codaL === "l" && (x.mono || /^(fall|call|ball|tall|wall|small|hall)/.test(x.word)))) {
                return "O"; // "all", "walk", "salt"
            }
            return /(w|qu)$/.test(x.onsetL) && !/^[gkx]/.test(x.codaL) ? "a" : "ae"; // "wash", "squash", but "wag"
        case "e":
            return "e";
        case "i":
            return /^gh/.test(x.codaL) || (x.mono && /^(nd|ld)$/.test(x.codaL)) ? "aI" : "I"; // "night", "find", "child"
        case "o":
            if (/^l(d|t|l)$/.test(x.codaL)) {
                return "oU"; // "old", "roll"
            }
            if (/^(most|post|host|ghost|almost)/.test(x.word)) {
                return "oU";
            }
            return /^(ng|ff|ss|ft|th|g)s?$/.test(x.codaL) ? "O" : "a";
        default:
            return PUT_U.has(x.word) ? "U" : "V";
    }
};

/** the vowel of a group of vowel letters */
const vowelOf = (g: string, x: Ctx): string => {
    if (g.length < 2) {
        return single(g, x);
    }
    const r = x.codaL[0] === "r";
    const two = g.slice(0, 2);
    const w = x.word;
    if (g === "eau") {
        return "oU";
    }
    if (!x.strong && !x.mono && two === "ai" && x.codaL === "n") {
        return "@"; // "moun-tain", "cap-tain"
    }
    switch (two) {
        case "ee":
            return "i";
        case "ea":
            if (r) {
                return has(EAR_E, w) ? "e" : /^rs?$/.test(x.codaL) ? "i" : "3"; // "bear", "near", "learn"
            }
            return EA_E.has(w) ? "e" : EA_EI.has(w) ? "eI" : "i";
        case "oo":
            return has(OO_U, w) ? "U" : r ? "O" : "u";
        case "ou":
            if (/^gh/.test(x.codaL)) {
                return x.codaL === "ght" ? "O" : "oU"; // "thought", "though"
            }
            return OU_V.has(w) ? "V" : OU_U.has(w) ? "u" : OU_O.has(w) ? "O" : "aU";
        case "ow":
            return (x.mono ? has(OW_OU, w) : x.last) ? "oU" : "aU";
        case "oa":
        case "oe":
            return r ? "O" : "oU";
        case "oi":
        case "oy":
            return "OI";
        case "au":
        case "aw":
            return "O";
        case "ai":
        case "ay":
            return r ? "e" : "eI";
        case "ei":
            return /c$/.test(x.onsetL) ? "i" : "eI";
        case "ey":
            return x.mono && w !== "key" ? "eI" : "i";
        case "ie":
            return x.mono && /^[ds]?$/.test(x.codaL) ? "aI" : "i";
        case "ew":
        case "ue":
        case "ui":
        case "eu":
            return "u";
        case "uy":
            return "aI";
    }
    // two vowels said one after the other ("lion", "create"): the first one is heard
    return single(g[0], { ...x, open: true, magic: false });
};

/** how a written English word is said: its syllables, sound by sound */
export const phonemesOf = (word: string): Syl[] => {
    if (WORDS[word]) {
        const s = fromSpec(WORDS[word]);
        if (WEAK.has(word)) {
            s.forEach(x => (x.strong = false));
        }
        return s;
    }
    // "laughing", "moving", "lovely": a word said by heart, and -ing or -ly
    const stem = /ing$/.test(word) ? [word.slice(0, -3), word.slice(0, -3) + "e"].filter(w => WORDS[w])[0] : undefined;
    if (stem) {
        return [...phonemesOf(stem), { on: [], nuc: "I", coda: ["ng"], strong: false }];
    }
    if (/ly$/.test(word) && WORDS[word.slice(0, -2)]) {
        return [...phonemesOf(word.slice(0, -2)), { on: ["l"], nuc: "i", coda: [], strong: false }];
    }
    // "friends", "guys": a word said by heart, and an s
    if (/s$/.test(word) && WORDS[word.slice(0, -1)]) {
        const s = fromSpec(WORDS[word.slice(0, -1)]);
        const last = s[s.length - 1];
        const end = last.coda.length ? last.coda[last.coda.length - 1] : last.nuc;
        last.coda = [...last.coda, VOICED_PH(end) ? "z" : "s"];
        return s;
    }
    // laughter: every "ha" is a "ha"
    if (/^(h[aeiou])+h?$/.test(word) && word.length >= 4) {
        return (word.match(/h[aeiou]/g) || []).map(hv => ({ on: ["h"], nuc: LAUGH[hv[1]], coda: [], strong: true }));
    }
    const parts = redistribute(syllablesOf(word));
    const n = parts.length;
    // the stress: on the first syllable, but "a-BOUT", "be-GIN", "re-PAIR"; before "-tion" ("na-tion", "in-for-MA-tion"), before "-ic"
    let strongAt = 0;
    const tionAt = parts.findIndex((p, k) => k > 0 && /^[tsc]i(o|a|ou)[nl]?s?$/.test(p));
    if (tionAt > 0) {
        strongAt = tionAt - 1;
    } else if (n >= 3 && /ic$/.test(word)) {
        strongAt = n - 2;
    } else if (
        n >= 2 &&
        PREFIX_2.has(parts[0]) &&
        !/^[^aeiouy]*les?$/.test(parts[1]) &&
        !/^any/.test(word) &&
        parts[1] !== "ing" &&
        (parts[0] !== "a" || /[aeiouy]{2}|[aeiouy][^aeiouy]+e[sd]?$|[aeiouy]$|^w|[aeiou]r/.test(parts[1]))
    ) {
        strongAt = 1;
    }
    return parts.map((s, k) => {
        const strong = k === strongAt;
        const last = k === n - 1;
        // "-ble", "-tle": a lazy vowel and an l
        const le = /^([^aeiouy]*)le(s?)$/.exec(s);
        if (last && n > 1 && le) {
            return { on: consOf(le[1], { start: false, onset: true, end: false, next: "l", word, softG: false }), nuc: "@", coda: le[2] ? ["l", "z"] : ["l"], strong };
        }
        // "-tion", "-sion", "-cian", "-tious"
        const tion = /^[tsc]i(o|a|ou)([nl]?)(s?)$/.exec(s);
        if (k > 0 && tion) {
            return { on: ["sh"], nuc: "@", coda: [...(tion[2] ? [tion[2]] : []), ...(tion[3] ? ["s"] : [])], strong: false };
        }
        // "-ture", "-sure"
        const ture = /^([ts])ures?$/.exec(s);
        if (k > 0 && ture) {
            return { on: [ture[1] === "t" ? "ch" : "zh"], nuc: "@", coda: /s$/.test(s) ? ["r", "z"] : ["r"], strong: false };
        }
        let onsetL = (/^[^aeiouy]*/.exec(s) || [""])[0];
        let rest = s.slice(onsetL.length);
        // a y before a vowel is a consonant ("you", "yes"); so is the u of "qu"; the u of "gu" is not said ("guess")
        if (/^y[aeiou]/.test(rest)) {
            onsetL += "y";
            rest = rest.slice(1);
        }
        if (/q$/.test(onsetL) && /^u[aeiouy]/.test(rest)) {
            onsetL += "u";
            rest = rest.slice(1);
        }
        if (/g$/.test(onsetL) && /^u[aeiy]/.test(rest)) {
            rest = rest.slice(1);
        }
        let g = (/^[aeiouy]+/.exec(rest) || ["e"])[0];
        if (/[aoe]$/.test(g) && /^w([^aeiouy]|$)/.test(rest.slice(g.length))) {
            g += "w"; // "own", "saw", "new"
        }
        let after = rest.slice(g.length);
        if (after === "h") {
            after = ""; // "bah", "yeah"
        }
        // a silent e after the consonants: "made", "makes", "baked"
        const tail = /^([^aeiouy]*)e([sd]?)$/.exec(after);
        const silentE = !!tail && /[aeiouy]/.test(after);
        const codaL = silentE && tail ? tail[1] : after.replace(/[aeiouy]/g, "");
        // the silent e makes the vowel long, over one consonant ("made", "time"), not over two ("dance", "since"), except "-ange"
        const magic = silentE && (codaL.length <= 1 || codaL === "th" || (g === "a" && codaL === "ng"));
        const x: Ctx = { magic, codaL, open: !codaL && !silentE, last, mono: n === 1, strong: strong || n === 1, onsetL, word, nextL: parts[k + 1] || "" };
        const nuc = vowelOf(g, x);
        // one s between two vowels is a z ("easy", "music")
        const between = k > 0 && onsetL === "s" && /[aeiouy]$/.test(parts[k - 1]) && !S_BETWEEN.has(word);
        const on = consOf(onsetL, { start: k === 0, onset: true, end: false, next: g[0], word, softG: false, between });
        // a double letter between two syllables is said once ("lit-tle", "hap-py")
        const nextL = parts[k + 1] || "";
        const codaSaid = !silentE && codaL && nextL && codaL.slice(-1) === nextL[0] ? codaL.slice(0, -1) : codaL;
        const coda = consOf(codaSaid, { start: false, onset: false, end: last && !silentE, next: silentE ? "e" : (parts[k + 1] || "")[0] || "", word, softG: silentE });
        if (silentE && tail) {
            if (coda.length && coda[coda.length - 1] === "s" && Z_SE.has(word)) {
                coda[coda.length - 1] = "z";
            }
            const before = coda.length ? coda[coda.length - 1] : nuc;
            if (tail[2] === "s") {
                coda.push(VOICED_PH(before) ? "z" : "s");
            } else if (tail[2] === "d") {
                coda.push(VOICED_PH(before) ? "d" : "t");
            }
        }
        return { on, nuc, coda, strong: x.strong };
    });
};

// ---- the plan of a line ---------------------------------------------------------------------------------------------------------

/** one sound of a syllable, timed from the start of the line */
export interface Seg {
    ph: string;
    at: number;
    d: number;
    /** a p, t or k before a stressed vowel: a puff of air after it */
    puff?: boolean;
}
export interface Syllable {
    at: number; // seconds from the start of the line
    d: number; // how long it sounds
    midi: number;
    end: number; // the pitch it glides to
    v: number;
    strong: boolean;
    /** the index of the vowel in segs */
    nuc: number;
    segs: Seg[];
}
export interface Special {
    kind: "beep" | "scratch" | "sniff" | "hum" | "hush";
    at: number;
    d: number;
    midi: number;
    v: number;
}
export interface Plan {
    syl: Syllable[];
    special: Special[];
    total: number;
    whisper: boolean;
    /** an edgy mood (angry, in a panic, complaining): a brighter, harsher tone; a soft one (crying, cool, joking): a rounder one */
    harsh: boolean;
    vib: number;
    formant: number;
}

/**
 * A CARTOON voice, not a human one: a human voice made by a machine sounds like a machine (a robot, a talking computer), and that is
 * creepy. So the words are said sound by sound as before, but by a voice from a cartoon: higher and with a smaller mouth, a round
 * squeaky tone instead of a buzz, every syllable a little hop (it springs up into the vowel, overshoots and falls), the stressed ones
 * jump higher, the melody is wide and bouncy, the syllables are snappy (a quick attack and a falling tail), and the consonants are soft
 * clicks and short hisses, with no breath in the voice.
 */
export const TOON = {
    /** the whole voice this many scale steps higher (5: an octave) */
    up: 0,
    /** the mouth this much smaller (the resonances higher) */
    mouth: 1,
    /** how much wider the melody is */
    range: 1,
    /** how much higher a stressed syllable jumps, in steps */
    jump: 1,
    /** the hop of a syllable: it springs up from this many semitones below and overshoots by this much */
    scoop: 1,
    overshoot: 0.3,
    /** the fall at the end of a phrase and the rise of a question, in semitones */
    fall: 4,
    rise: 6,
    /** the consonants: how long and how loud, against the human voice */
    consLen: 1,
    hiss: 1,
    click: 1,
    /** the vowel starts this loud and falls to `tail` (a snappy syllable) */
    attack: 1.15,
    tail: 0.62,
    /** the wobble of the pitch: Hz and cents */
    wobHz: 6.5,
    wobCents: 12,
    /** the two tones of the voice are this many cents apart each way (a single exact tone sounds metallic) */
    spread: 4,
    /** the slow drift of the pitch, in cents */
    drift: 5,
    /** how much of the warm low tone is heard besides the resonances */
    body: 0.15,
    /** every mood talks this much slower than its rate in PROSODY (quick talk is a blur) */
    tempo: 1.3,
    /** the shortest syllable time (s): quicker than that the words are a blur */
    minRate: 0.12,
    /** the gap between two words of a phrase, in syllable times */
    gap: 0.25,
    /** a long line is sped up at most this much to fit (what still does not fit is not babbled) */
    squeeze: 0.92
};

/** the longest a line may babble (a long joke is only babbled at the start): the voice does not talk over the next thing */
export const MAX_S = 3;

/** how long a sound lasts, in syllable times of the speaker */
const consDur = (ph: string, coda: boolean): number => {
    const s = SOUNDS[ph];
    switch (s.kind) {
        case "stop":
            return coda ? 0.34 : 0.42;
        case "fric":
            // th and dh are only a touch of the tongue ("thanks", "the"): drawn out, they sound like a lisp
            return /^(s|z|sh|zh|sj|zj)$/.test(ph) ? 0.5 : ph === "th" ? 0.2 : ph === "dh" ? 0.16 : 0.32;
        case "aff":
            return 0.5;
        case "h":
            return 0.32;
        case "nasal":
            return coda ? 0.42 : 0.38;
        default:
            return /^[wy]$/.test(ph) ? 0.28 : 0.3;
    }
};
const vowelDur = (ph: string): number =>
    SOUNDS[ph].to ? 1 : /^(I|e|V|U)$/.test(ph) ? 0.66 : ph === "ae" ? 0.75 : ph === "@" ? 0.5 : 0.88;

interface Item {
    kind: "word" | "bleep" | "hum" | "hush";
    end: string;
    syl: Syl[];
    weak: boolean;
    long: number;
    wheee: boolean;
}

/** the melody: how far from the rest of the voice, in steps, the n-th of `count` syllables is */
const contour = (shape: Shape, i: number, count: number, range: number): number => {
    const t = count <= 1 ? 0 : i / (count - 1);
    switch (shape) {
        case "fall":
            return Math.round(range * (0.6 - t) * 1.6);
        case "rise":
            return Math.round(range * (t - 0.4) * 1.6);
        case "flat":
            return i % 3 === 1 ? 1 : 0;
        case "bounce":
            // a gentle up and down (a leap at every syllable sounds like a random wobble, not like speech)
            return i % 2 === 0 ? Math.round(range / 4) : -Math.round(range / 4);
        case "wobble":
            return Math.round(Math.sin(i * 1.9) * range * 0.6);
        case "stair":
            // falls in steps of two syllables
            return Math.round(range * (0.6 - Math.floor(i / 2) / Math.max(1, Math.floor(count / 2))));
        case "laugh":
            // "ha ha ha": each one a little lower
            return Math.round(range * 0.6 - (i * range) / Math.max(2, count));
    }
};

/** how the words of a language are said */
export interface Mouth {
    phonemes: (word: string) => Syl[];
    /** the little words: a little lower and quicker */
    weak: Set<string>;
    /** what is done to a whole line before it is cut into words */
    prepare: (line: string) => string;
    /** every vowel as long as the others (undefined: as long as the English one of that name) */
    vowel?: number;
}

const ENGLISH: Mouth = { phonemes: phonemesOf, weak: WEAK, prepare: line => line };

/** the languages that babble in their own way; any other one babbles the English of the source */
export const MOUTHS: Partial<Record<Lang, Mouth>> = {
    // a lone "w" or "z" is said together with the word after it ("w domu" is "vdomu")
    pl: { phonemes: phonemesOfPl, weak: WEAK_PL, prepare: line => line.replace(/(^|\s)([wz])\s+(?=\S)/gi, "$1$2"), vowel: 0.76 }
};

/** work out how a line is babbled (undefined: nothing to babble). `text` is the English of the code; `own`: the same line in the player's
 * language, said by the mouth of that language */
export const plan = (text: string, voice: Voice, own?: { line: string; mouth: Mouth }): Plan | undefined => {
    const mouth = own ? own.mouth : ENGLISH;
    const line = mouth.prepare(own ? own.line : text);
    const mood = voice.mood && PROSODY[voice.mood] ? voice.mood : "talking";
    const pr = PROSODY[mood];
    const who = personOf(voice);
    const out: Plan = { syl: [], special: [], total: 0, whisper: !!pr.whisper, harsh: pr.wave === "sawtooth", vib: Math.max(pr.vib, who.vib), formant: pr.formant * who.formant * TOON.mouth };
    const base = who.base + pr.shift + TOON.up;
    const range = pr.range * who.range * TOON.range;

    // sounds that are not words: a hum, a scribble, a censored curse
    if (/[♪♫]|\*hum/i.test(text)) {
        [0, 2, 1, 3].forEach((n, k) => out.special.push({ kind: "hum", at: k * 0.28, d: 0.3, midi: midiOfStep(base + 2 + n), v: 1 }));
        out.total = 1.2;
        return out;
    }
    if (/^\*scribbl/i.test(text)) {
        [0, 0.12, 0.26, 0.4].forEach(at => out.special.push({ kind: "scratch", at, d: 0.09, midi: 0, v: 1 }));
        out.total = 0.55;
        return out;
    }
    if (/^sniff/i.test(text)) {
        [0, 0.22].forEach(at => out.special.push({ kind: "sniff", at, d: 0.1, midi: 0, v: 1 }));
        out.total = 0.4;
        return out;
    }
    const items: Item[] = [];
    line.replace(/(\.{2,}|…)(?=\S)/g, "$1 ")
        .split(/[\s\-–—]+/)
        .filter(Boolean)
        .forEach(w => {
            const end = (/[!?.,;:…]+["')]*$/.exec(w) || [""])[0];
            const it: Item = { kind: "word", end, syl: [], weak: false, long: 1, wheee: false };
            if (/[#@%&]{2,}|^bleep|^pii+p/i.test(w)) {
                // the swearing of this game is bleeped, as on the television
                items.push({ ...it, kind: "bleep" });
                return;
            }
            let letters = w.toLowerCase().replace(/[^a-ząćęłńóśźż]/g, "");
            if (!letters) {
                return;
            }
            // "hm", "mm", "shh": no vowel to speak of: a hum or a hush
            if (!/[aeiouyąęó]/.test(letters)) {
                items.push({ ...it, kind: /s?h{2,}|^sh|^p?s+t?$|^[ćśc][śs]+$/.test(letters) ? "hush" : "hum" });
                return;
            }
            // "wheee": one long syllable gliding up; "nooo", "sooo": a long one
            it.wheee = /^w?h?e{3,}$/.test(letters);
            if (/([a-ząćęłńóśźż])\1\1/.test(letters)) {
                it.long = 1.6;
                letters = letters.replace(/([a-ząćęłńóśźż])\1{2,}/g, "$1");
            }
            it.syl = mouth.phonemes(letters);
            it.weak = mouth.weak.has(letters);
            items.push(it);
        });
    if (!items.length) {
        return undefined;
    }
    const count = items.reduce((n, it) => n + (it.kind === "word" ? it.syl.length : 1), 0);
    // the quickest talker is still clear: no syllable time under TOON.minRate
    const R = Math.max(TOON.minRate, (pr.rate * who.speed * TOON.tempo) / 1000);
    // a clipped mood says its vowels short, a flowing one lets them run
    const gf = 0.65 + 0.45 * pr.gate;
    const question = /\?\s*$/.test(line);
    const exclaim = /!\s*$/.test(line);
    const dots = /(\.\.\.|…)\s*$/.test(line);
    let t = 0;
    let i = 0;
    items.forEach((it, w) => {
        const pause = /[,.!?;:…]/.test(it.end);
        const phraseEnd = pause || w === items.length - 1;
        if (it.kind === "bleep") {
            out.special.push({ kind: "beep", at: t, d: 0.32, midi: midiOfStep(base + 12), v: 1 });
            t += 0.38;
            i++;
        } else if (it.kind !== "word") {
            out.special.push({ kind: it.kind, at: t, d: R * 2.2, midi: midiOfStep(base), v: 1 });
            t += R * 2.4;
            i++;
        } else {
            it.syl.forEach((sy, k) => {
                const finalSyl = phraseEnd && k === it.syl.length - 1;
                // the end of a phrase is drawn out, as in speech
                const fl = finalSyl ? 1.35 : 1;
                const fromEnd = count - 1 - i;
                const at0 = t;
                const segs: Seg[] = [];
                const addC = (ph: string, coda: boolean, n: number) => {
                    if (!SOUNDS[ph]) {
                        return;
                    }
                    const d = R * consDur(ph, coda) * TOON.consLen * (n > 1 ? 0.75 : 1) * (coda ? fl : 1);
                    const puff = !coda && !SOUNDS[ph].voiced && SOUNDS[ph].kind === "stop" && (sy.strong || k === 0) && !(n > 1 && segs.length && segs[segs.length - 1].ph === "s");
                    segs.push({ ph, at: t, d: puff ? d * 1.2 : d, puff });
                    t += puff ? d * 1.2 : d;
                };
                sy.on.forEach(ph => addC(ph, false, sy.on.length));
                const strong = sy.strong && !it.weak;
                const stress = exclaim && i === 0 ? 1.25 : 1;
                const vd = it.wheee
                    ? 0.42
                    : R * (mouth.vowel || vowelDur(sy.nuc)) * (strong ? 1.15 : 0.9) * (it.weak ? 0.9 : 1) * gf * fl * stress * it.long * (dots && fromEnd <= 1 ? 1.4 : 1);
                const nuc = segs.length;
                segs.push({ ph: sy.nuc, at: t, d: vd });
                t += vd;
                sy.coda.forEach(ph => addC(ph, true, sy.coda.length));
                let step = base + contour(pr.shape, i, count, range) + (strong && (it.syl.length > 1 || count <= 3) ? TOON.jump : 0);
                if (it.weak) {
                    step -= 1;
                }
                // an exclamation begins with a stress, a question rises at the end, dots fall away
                if (exclaim && i === 0) {
                    step += 2;
                }
                if (question && fromEnd <= 1) {
                    step += 2 + (1 - fromEnd);
                }
                if (dots && fromEnd <= 1) {
                    step -= 1 + (1 - fromEnd);
                }
                const midi = Math.min(88, Math.max(36, midiOfStep(step)));
                const glide = it.wheee ? midiOfStep(step + 3) - midi : question && fromEnd === 0 ? TOON.rise : finalSyl ? -(dots ? TOON.fall + 1 : TOON.fall) : pr.shape === "rise" ? 1 : -2;
                out.syl.push({
                    at: at0,
                    d: t - at0,
                    midi,
                    end: Math.min(88, Math.max(36, midi + glide)),
                    v: (exclaim && i === 0 ? 1.25 : strong ? 1 : 0.75) * pr.gain,
                    strong,
                    nuc,
                    segs
                });
                i++;
            });
        }
        // words run into one another; a comma or a full stop is a breath
        t += R * (pause ? 1 : TOON.gap);
    });
    // too long: a little quicker, and what still does not fit is not babbled
    if (t > MAX_S) {
        const sc = Math.max(TOON.squeeze, MAX_S / t);
        out.syl.forEach(s => {
            s.at *= sc;
            s.d *= sc;
            s.segs.forEach(g => {
                g.at *= sc;
                g.d *= sc;
            });
        });
        out.special.forEach(s => (s.at *= sc));
        t *= sc;
        out.syl = out.syl.filter(s => s.at + s.d <= MAX_S + 0.05);
        out.special = out.special.filter(s => s.at <= MAX_S);
        t = Math.min(t, Math.max(0, ...out.syl.map(s => s.at + s.d), ...out.special.map(s => s.at + s.d)) + 0.05);
    }
    out.total = t;
    return out;
};

// ---- the playing ---------------------------------------------------------------------------------------------------------------

let busyUntil = 0;

/** the tone of the cartoon voice: its harmonics fall faster than a buzz (1/n^1.6 against 1/n), so it is round and squeaky, but still has enough
 * of them for the vowels to be heard */
const waves = new WeakMap<BaseAudioContext, PeriodicWave>();
const harshWaves = new WeakMap<BaseAudioContext, PeriodicWave>();
const toonWave = (c: AudioContext, harsh: boolean): PeriodicWave => {
    const cache = harsh ? harshWaves : waves;
    let w = cache.get(c);
    if (!w) {
        const N = 32;
        const re = new Float32Array(N);
        const im = new Float32Array(N);
        for (let n = 1; n < N; n++) {
            im[n] = 1 / Math.pow(n, harsh ? 1.05 : 1.25);
        }
        w = c.createPeriodicWave(re, im);
        cache.set(c, w);
    }
    return w;
};

const specialSound = (k: Kit, s: Special, v: number) => {
    const at = s.at;
    switch (s.kind) {
        case "beep":
            // the censor's bleep
            tone(k, { f: hz(s.midi), type: "sine", at, a: 0.01, d: s.d, v: 0.05 * v });
            break;
        case "hum":
            tone(k, { f: hz(s.midi), type: "triangle", at, a: 0.03, d: s.d, v: 0.05 * v });
            tone(k, { f: hz(s.midi) * 2, type: "sine", at, a: 0.03, d: s.d * 0.7, v: 0.015 * v });
            break;
        case "hush":
            noise(k, { f: 4200, q: 0.8, at, a: 0.05, d: s.d, v: 0.06 * v });
            break;
        case "scratch":
            noise(k, { f: 3600, q: 1.5, at, a: 0.01, d: s.d, v: 0.05 * v });
            break;
        case "sniff":
            noise(k, { f: 3200, q: 0.9, type: "highpass", at, a: 0.01, d: s.d, v: 0.05 * v });
            break;
    }
};

/** a held noise of one color (a hiss holds for its whole length, unlike the falling noise of the sound effects) */
const hiss = (c: AudioContext, out: AudioNode, buf: AudioBuffer, at: number, d: number, h: { f: number; q: number; type: BiquadFilterType }, v: number, a = 0.012) => {
    if (d <= 0.004 || v <= 0) {
        return;
    }
    const n = c.createBufferSource();
    n.buffer = buf;
    n.loop = true;
    const bq = c.createBiquadFilter();
    bq.type = h.type;
    bq.frequency.value = h.f;
    bq.Q.value = h.q;
    const g = c.createGain();
    // silent from the start: a gain is 1 until its first event, and a source that starts on the same instant sometimes lets a sample or
    // two through at full loudness (measured: a click in one line of ten)
    g.gain.value = 0;
    // never cut like a knife: at least 4 ms in and out (a sharper edge is heard as a click)
    const atk = Math.min(Math.max(0.004, a), d * 0.4);
    const rel = Math.min(0.02, Math.max(0.006, d * 0.3), d * 0.5);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v, at + atk);
    g.gain.setValueAtTime(v, at + Math.max(atk, d - rel));
    g.gain.linearRampToValueAtTime(0, at + d);
    n.connect(bq);
    bq.connect(g);
    g.connect(out);
    // let go of the nodes once they are done (old phones)
    n.onended = () => [n, bq, g].forEach(x => x.disconnect());
    n.start(at, Math.random());
    n.stop(at + d + 0.02);
};

/** how loud the voice is in each kind of sound (the vowel is 1) */
const LOUD: { [k in Kind]: number } = { vowel: 1, liquid: 0.55, nasal: 0.3, fric: 0.25, stop: 0.08, aff: 0.1, h: 0 };

/** let the speech bubble babble (nothing happens while the page is silent, when somebody else is babbling, or when the voice is just too soon) */
const THOUGHTS = ["fleeing", "quitting", "stormoff", "jumper"];
export const speak = (text: string, voice: Voice) => {
    if (voice.mood === "sneezing") {
        return; // the sneeze has its own sound (sound.ts)
    }
    // whoever is going for the stairs is thinking it, not saying it out loud
    if (voice.mood && THOUGHTS.indexOf(voice.mood) >= 0) {
        return;
    }
    const st = stage();
    if (!st) {
        return;
    }
    const now = st.c.currentTime;
    // one babble at a time: whoever is already talking is let finish (only a quarrel cuts in)
    if (!voice.priority && now < busyUntil - 0.2) {
        return;
    }
    if (!gate("voice", 0.25)) {
        return;
    }
    const mouth = MOUTHS[getLang()];
    const p = plan(text, voice, mouth && { line: translate(text), mouth });
    if (!p) {
        return;
    }
    busyUntil = now + p.total;
    const c = st.c;
    const t0 = now + 0.02;
    // the pan follows where the speaker stands on the screen (the side of the floor is the fallback)
    const where = panOfPerson(voice.id);
    const pan = where !== null ? where : panOf(voice.side);
    let out: AudioNode = st.out;
    if (pan && (c as any).createStereoPanner) {
        const sp = (c as any).createStereoPanner();
        sp.pan.value = pan;
        sp.connect(st.out);
        out = sp;
    }
    const k: Kit = { c, out, t: t0 };
    p.special.forEach(s => specialSound(k, s, s.v));
    // a real mouth is never exact: every syllable is a little early or late, longer or shorter, louder or softer, higher or lower. The
    // wobble comes from the words themselves, so the same words in the same mouth still sound the same.
    let seed = 2166136261;
    for (let i = 0; i < text.length; i++) {
        seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
    }
    seed = (seed ^ Math.imul(Math.abs(voice.id || 0) + 1, 2654435761)) >>> 0;
    const rnd = () => {
        seed = (seed + 0x6d2b79f5) >>> 0;
        let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
        return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
    const wob = (x: number) => (rnd() * 2 - 1) * x;
    const fm = (F: number[]) => F.map(f => f * p.formant);
    // the line sags a little towards its end, as speech does
    const total = Math.max(0.3, p.total);
    p.syl.forEach(s => {
        const a = t0 + s.at + Math.max(0, wob(0.01));
        const stretch = 1 + wob(0.08);
        const T = (x: number) => a + (x - s.at) * stretch;
        const end = T(s.at + s.d);
        const segs = s.segs;
        const vowelSeg = segs[s.nuc];
        const vowelF = fm(SOUNDS[vowelSeg.ph].F);
        const sag = Math.pow(2, (-1.2 * (s.at / total)) / 12);
        const hzOf = (m: number) => hz(m) * sag * Math.pow(2, wob(6) / 1200);
        const peak = 0.128 * s.v * (1 + wob(0.12));

        // the voice: a tone through three resonances that move from sound to sound, and a loudness that follows the sounds
        const g = c.createGain();
        g.gain.value = 0; // silent until the syllable begins (see hiss)
        const soft = c.createBiquadFilter();
        // every node of the syllable, let go of when it is done (old phones)
        const made: AudioNode[] = [g, soft];
        soft.type = "lowpass";
        soft.frequency.value = 5500;
        g.connect(soft);
        soft.connect(out);
        // the source: two tones a hair apart (a single exact one rings like metal), or a whisper
        const src = c.createGain();
        const starts: AudioScheduledSourceNode[] = [];
        made.push(src);
        if (p.whisper) {
            const n = c.createBufferSource();
            n.buffer = st.noise;
            n.loop = true;
            n.connect(src);
            starts.push(n);
        } else {
            const vA = T(vowelSeg.at);
            const lfo = c.createOscillator();
            const depth = c.createGain();
            lfo.frequency.value = TOON.wobHz + rnd();
            const cents = Math.max(p.vib, TOON.wobCents);
            depth.gain.setValueAtTime(0, a);
            depth.gain.linearRampToValueAtTime((hz(s.midi) * (Math.pow(2, cents / 1200) - 1)) | 0, Math.max(a + 0.05, end - 0.02));
            lfo.connect(depth);
            // and a slow drift, never the same: no machine holds a note so still
            const drift = c.createOscillator();
            const dd = c.createGain();
            drift.frequency.value = 1.7 + rnd() * 1.6;
            dd.gain.value = (hz(s.midi) * (Math.pow(2, TOON.drift / 1200) - 1)) | 0;
            drift.connect(dd);
            [-TOON.spread, TOON.spread].forEach(det => {
                const o = c.createOscillator();
                o.setPeriodicWave(toonWave(c, p.harsh));
                o.detune.value = det;
                // the hop: up from below into the vowel, a little over the note, then down along the syllable
                o.frequency.setValueAtTime(hzOf(s.midi - TOON.scoop), a);
                o.frequency.linearRampToValueAtTime(hzOf(s.midi + TOON.overshoot), Math.max(a + 0.01, vA + 0.035));
                o.frequency.linearRampToValueAtTime(hzOf(s.midi), Math.max(a + 0.02, vA + 0.08));
                o.frequency.linearRampToValueAtTime(hzOf(s.end), Math.max(a + 0.03, end));
                depth.connect(o.frequency);
                dd.connect(o.frequency);
                const half = c.createGain();
                half.gain.value = 0.5;
                o.connect(half);
                half.connect(src);
                made.push(half);
                starts.push(o);
            });
            starts.push(lfo, drift);
            made.push(depth, dd);
            // a warm body under the vowels: the low part of the tone as it is, not only through the resonances (that is what sounds hollow)
            const body = c.createBiquadFilter();
            body.type = "lowpass";
            body.frequency.value = 900;
            body.Q.value = 0.5;
            const bg = c.createGain();
            bg.gain.value = TOON.body;
            made.push(body, bg);
            src.connect(body);
            body.connect(bg);
            bg.connect(g);
        }
        // the key frames of the mouth: [time, F1, F2, F3, loudness]
        const kf: number[][] = [];
        const put = (tt: number, F: number[], amp: number) => {
            const prev = kf.length ? kf[kf.length - 1] : [a, 0, 0, 0, 0];
            // a big jump of the loudness takes at least 6 ms (quicker, it clicks)
            const gap = Math.abs(amp - prev[4]) > 0.3 ? 0.006 : 0.001;
            kf.push([Math.max(prev[0] + gap, tt), F[0], F[1], F[2], amp]);
        };
        segs.forEach((sg, j) => {
            const snd = SOUNDS[sg.ph];
            const st0 = T(sg.at);
            const en = T(sg.at + sg.d);
            const dur = en - st0;
            if (snd.kind === "vowel") {
                const tr = Math.min(0.04, dur * 0.35);
                // snappy: loud at once, then falling away
                put(st0 + tr, fm(snd.F), TOON.attack);
                put(en - (snd.to ? 0 : Math.min(0.02, dur * 0.2)), fm(snd.to || snd.F), TOON.tail);
            } else if (snd.kind === "nasal" || snd.kind === "liquid") {
                put(st0 + dur * 0.35, fm(snd.F), LOUD[snd.kind]);
                put(en - dur * 0.25, fm(snd.F), LOUD[snd.kind]);
            } else {
                // a hiss or a stop: the mouth goes to its place, the voice is only a murmur (b, d, z, v) or silent (p, t, s, f, h)
                const F = snd.kind === "h" ? vowelF : fm([snd.F[0], snd.F[1], vowelF[2]]);
                const amp = snd.voiced ? LOUD[snd.kind] : 0;
                put(st0 + Math.min(0.012, dur * 0.3), F, amp);
                put(en - 0.003, F, amp);
            }
            // the noises of the consonants
            const v = s.v;
            const h = snd.hiss;
            if (snd.kind === "fric" && h) {
                hiss(c, out, st.noise, st0, dur * 0.85, h, h.v * v * TOON.hiss, Math.min(0.02, dur * 0.3));
            } else if (snd.kind === "aff" && h) {
                hiss(c, out, st.noise, st0 + dur * 0.35, dur * 0.65, h, h.v * v * TOON.hiss, 0.006);
            } else if (snd.kind === "h") {
                hiss(c, out, st.noise, st0, dur, { f: vowelF[1], q: 1.4, type: "bandpass" }, 0.035 * v * TOON.hiss, 0.02);
                hiss(c, out, st.noise, st0, dur, { f: vowelF[0], q: 1.4, type: "bandpass" }, 0.025 * v * TOON.hiss, 0.02);
            } else if (snd.kind === "stop" && h) {
                const coda = j > s.nuc;
                const close = sg.puff ? 0.5 : snd.voiced ? 0.75 : coda ? 0.75 : 0.62;
                const burst = st0 + dur * close;
                hiss(c, out, st.noise, burst, Math.max(0.015, Math.min(0.025, dur * 0.3)), h, h.v * v * TOON.click * (coda ? 0.6 : 1), 0.004);
                if (sg.puff) {
                    // the puff of a p, a t, a k: air through the mouth of the vowel that comes
                    hiss(c, out, st.noise, burst + 0.012, en - burst - 0.012, { f: vowelF[1], q: 1.2, type: "bandpass" }, (sg.ph === "p" ? 0.045 : 0.03) * v * TOON.hiss, 0.006);
                }
            }
        });
        // wide resonances: narrow ones ring like a metal tube
        const formants: Array<[number, number, number]> = [
            [1, 3, 0.95],
            [2, 4, 0.85],
            [3, 4.5, 0.42]
        ];
        formants.forEach(([idx, q, gv]) => {
            const bp = c.createBiquadFilter();
            bp.type = "bandpass";
            bp.Q.value = q;
            bp.frequency.setValueAtTime(kf.length ? kf[0][idx] : 500, a);
            kf.forEach(f => bp.frequency.linearRampToValueAtTime(f[idx], f[0]));
            const gn = c.createGain();
            gn.gain.value = gv;
            src.connect(bp);
            bp.connect(gn);
            gn.connect(g);
            made.push(bp, gn);
        });
        g.gain.setValueAtTime(0, a);
        kf.forEach(f => g.gain.linearRampToValueAtTime(f[4] * peak, f[0]));
        const last = kf.length ? kf[kf.length - 1][0] : end;
        g.gain.linearRampToValueAtTime(0, Math.max(last, end) + 0.015);
        // no breath in the voice: the air in a machine voice is what makes it creepy
        starts.forEach(n => {
            n.start(a);
            n.stop(end + 0.05);
        });
        if (starts.length) {
            starts[0].onended = () => [...starts, ...made].forEach(x => x.disconnect());
        }
    });
};
