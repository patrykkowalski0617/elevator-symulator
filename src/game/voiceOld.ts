import { Kit, gate, noise, panOf, panOfPerson, stage, tone } from "./sound";

// THE OLD BABBLE, kept only for the comparison in the sound panel (VoiceDemo: old / new). Remove it once the new one (voice.ts) is chosen.

// The people do not talk, but their speech bubbles babble: a little run of syllables, like the blips of a game character. The syllables
// follow the TEXT (one for every syllable of the words, the vowel of each decides its color, s, t, k and h give it a bit of noise in front),
// the MELODY follows the punctuation (a question rises, an exclamation begins with a stress, three dots fall away), and the
// way of speaking follows the MOOD (the angry one is low, short and harsh; the crying one slow, soft and trembling; the one in a panic high,
// quick and shaky; the one who is cool flat). Who speaks decides the register (a kid is high, an elder low and quavering, the VIP deep and
// slow, and everybody else has a voice of their own from their number). Every pitch is a note of the C major pentatonic scale, so the
// babble goes well with the rest of the sounds. The same words in the same mouth always sound the same.
// plan() works out the syllables (no audio, so it can be tested); speak() plays them.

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

// ---- the vowels: the two lowest resonances of the mouth (Hz) ------------------------------------------------------------------
const VOWELS: { [v: string]: [number, number] } = {
    a: [730, 1090],
    e: [530, 1840],
    i: [290, 2250],
    o: [570, 840],
    u: [310, 870]
};

export interface Syllable {
    at: number; // seconds from the start of the line
    d: number; // how long it sounds
    midi: number;
    end: number; // the pitch it glides to
    vowel: string;
    onset: "none" | "fric" | "plos" | "aspir";
    v: number;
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
    wave: OscillatorType;
    whisper: boolean;
    vib: number;
    formant: number;
}

/** the longest a line may babble (a long joke is only babbled at the start): the voice does not talk over the next thing */
export const MAX_S = 2.3;
const MAX_SYLLABLES = 26;

const stepsOf = (letters: string): string[] => letters.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?|[^aeiouy]+$/g) || [letters];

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
            return i % 2 === 0 ? Math.round(range / 2) : -Math.round(range / 2);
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

/** work out how a line is babbled (undefined: nothing to babble) */
export const plan = (text: string, voice: Voice): Plan | undefined => {
    const mood = voice.mood && PROSODY[voice.mood] ? voice.mood : "talking";
    const pr = PROSODY[mood];
    const who = personOf(voice);
    const out: Plan = { syl: [], special: [], total: 0, wave: pr.wave, whisper: !!pr.whisper, vib: Math.max(pr.vib, who.vib), formant: pr.formant * who.formant };
    const base = who.base + pr.shift;
    const range = pr.range * who.range;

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
    const words = text.split(/\s+/).filter(Boolean);
    let t = 0;
    const beep = (at: number) => out.special.push({ kind: "beep", at, d: 0.32, midi: midiOfStep(base + 12), v: 1 });
    // pieces: [letters, punctuation after]
    const pieces: Array<{ letters: string; end: string }> = [];
    words.forEach(w => {
        if (/[#@%&]{2,}|^bleep/i.test(w)) {
            // the swearing of this game is bleeped, as on the television
            pieces.push({ letters: "\u0000", end: w.replace(/^[^!?.,]*/, "") });
            return;
        }
        const letters = w.toLowerCase().replace(/[^a-z]/g, "");
        if (letters) {
            pieces.push({ letters, end: w.replace(/^[^!?.,]*/, "") });
        }
    });
    if (!pieces.length) {
        return undefined;
    }
    // how many syllables in all (the line is sped up so that it fits in MAX_S, and cut if it is still too long)
    const sylls: Array<{ s: string; first: boolean; last: boolean; end: string; bleep: boolean }> = [];
    pieces.forEach(p => {
        if (p.letters === "\u0000") {
            sylls.push({ s: "", first: true, last: true, end: p.end, bleep: true });
            return;
        }
        // "hm", "mm", "shh": no vowel to speak of: a hum or a hush
        if (!/[aeiouy]/.test(p.letters)) {
            sylls.push({ s: p.letters, first: true, last: true, end: p.end, bleep: false });
            return;
        }
        const parts = stepsOf(p.letters);
        parts.forEach((s, k) => sylls.push({ s, first: k === 0, last: k === parts.length - 1, end: p.end, bleep: false }));
    });
    const used = sylls.slice(0, MAX_SYLLABLES);
    const rate = Math.min((pr.rate * who.speed) / 1000, MAX_S / (used.length + 1));
    const question = /\?\s*$/.test(text);
    const exclaim = /!\s*$/.test(text);
    const dots = /\.\.\.\s*$/.test(text) || /…\s*$/.test(text);
    used.forEach((sy, i) => {
        const long = /([aeiouy])\1/.test(sy.s) || /^w?h?e{2,}$/.test(sy.s) ? 1.5 : 1;
        if (sy.bleep) {
            beep(t);
            t += 0.38;
            return;
        }
        if (!/[aeiouy]/.test(sy.s)) {
            // a hum ("hm") or a hush ("shh")
            out.special.push({ kind: /s?h{2,}|^sh/.test(sy.s) ? "hush" : "hum", at: t, d: rate * 2.2, midi: midiOfStep(base), v: 1 });
            t += rate * 2.4;
            return;
        }
        let step = base + contour(pr.shape, i, used.length, range);
        // the first syllable of a longer word is stressed, an exclamation begins with a stress, a question rises at the end, dots fall away
        if (sy.first && sy.last === false) {
            step += 1;
        }
        const fromEnd = used.length - 1 - i;
        if (exclaim && i === 0) {
            step += 2;
        }
        if (question && fromEnd <= 1) {
            step += 2 + (1 - fromEnd);
        }
        if (dots && fromEnd <= 1) {
            step -= 1 + (1 - fromEnd);
        }
        // "wheee": one long syllable gliding up
        const wheee = /^w?h?e{2,}$/.test(sy.s);
        const vowel = (/[aeiouy]/.exec(sy.s) || ["e"])[0].replace("y", "i");
        const c = sy.s[0];
        const onset: Syllable["onset"] = /[sfzx]/.test(c) ? "fric" : c === "h" ? "aspir" : /[tkpdbgcq]/.test(c) ? "plos" : "none";
        const stress = exclaim && i === 0 ? 1.25 : 1;
        const d = Math.max(0.045, rate * pr.gate * long * stress * (dots && fromEnd <= 1 ? 1.5 : 1));
        const midi = Math.min(88, Math.max(36, midiOfStep(step)));
        out.syl.push({
            at: t,
            d: wheee ? 0.42 : d,
            midi,
            end: wheee ? midiOfStep(step + 3) : Math.min(88, Math.max(36, midiOfStep(step + (pr.shape === "rise" ? 1 : -1)))),
            vowel,
            onset,
            v: (exclaim && i === 0 ? 1.25 : sy.first ? 1 : 0.85) * pr.gain
        });
        t += rate * long * (dots && fromEnd <= 1 ? 1.5 : 1) * (wheee ? 3 : 1);
        // a pause after a word, a longer one after a comma or a full stop
        if (sy.last) {
            t += rate * (/[,.]/.test(sy.end) ? 0.9 : 0.35);
        }
    });
    out.total = t;
    return out;
};

// ---- the playing ---------------------------------------------------------------------------------------------------------------

let busyUntil = 0;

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

const noiseNode = (c: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode => {
    const n = c.createBufferSource();
    n.buffer = buffer;
    n.loop = true;
    return n;
};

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
    const p = plan(text, voice);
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
    let prevF: [number, number] | null = null;
    // the line sags a little towards its end, as speech does
    const total = Math.max(0.3, p.total);
    p.syl.forEach(s => {
        const a = t0 + s.at + Math.max(0, wob(0.014));
        const dur = s.d * (1 + wob(0.14));
        const sag = Math.pow(2, (-1.2 * (s.at / total)) / 12);
        const hzOf = (m: number) => hz(m) * sag * Math.pow(2, wob(14) / 1200);
        const peak = 0.16 * s.v * (1 + wob(0.12)) * 0.8;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, a);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), a + Math.min(0.03, dur * 0.25));
        g.gain.setValueAtTime(Math.max(0.0002, peak * 0.9), a + Math.max(0.035, dur * 0.6));
        g.gain.exponentialRampToValueAtTime(0.0001, a + dur);
        // the high edge of the buzz is rounded off
        const soft = c.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = 3200;
        g.connect(soft);
        soft.connect(out);
        const vf = VOWELS[s.vowel] || VOWELS.e;
        const f1 = vf[0] * p.formant;
        const f2 = vf[1] * p.formant;
        const from = prevF || [f1, f2];
        prevF = [f1, f2];
        const src = p.whisper ? c.createBufferSource() : c.createOscillator();
        let feed: AudioNode = src;
        if (p.whisper) {
            (src as AudioBufferSourceNode).buffer = st.noise;
            (src as AudioBufferSourceNode).loop = true;
        } else {
            const o = src as OscillatorNode;
            // a buzzy sawtooth tells a voice from every bell and note of the game (the music is soft triangles and electric piano, the beeps
            // are sines); the pitch scoops up into the syllable and glides away, and a small vibrato (late in the syllable, never the same
            // twice) keeps it from sounding like a machine
            o.type = "sawtooth";
            o.frequency.setValueAtTime(hzOf(s.midi - 1), a);
            o.frequency.linearRampToValueAtTime(hzOf(s.midi), a + Math.min(0.05, dur * 0.35));
            o.frequency.linearRampToValueAtTime(hzOf(s.end), a + dur);
            const lfo = c.createOscillator();
            const depth = c.createGain();
            lfo.frequency.value = 5 + rnd() * 1.5;
            const cents = Math.max(p.vib, 14);
            depth.gain.setValueAtTime(0, a);
            depth.gain.linearRampToValueAtTime((hz(s.midi) * (Math.pow(2, cents / 1200) - 1)) | 0, a + Math.max(0.05, dur * 0.6));
            lfo.connect(depth);
            depth.connect(o.frequency);
            lfo.start(a);
            lfo.stop(a + dur + 0.05);
        }
        // the vowel: three resonances, wide ones (a mouth does not ring), and the mouth moves from the vowel before to this one
        [
            [from[0], f1, 3.5, 1],
            [from[1], f2, 4.5, 0.45],
            [2500 * p.formant, 2500 * p.formant, 5, 0.18]
        ].forEach(([f0, f, q, v]) => {
            const bp = c.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.setValueAtTime(f0, a);
            bp.frequency.linearRampToValueAtTime(f, a + Math.min(0.06, dur * 0.4));
            bp.Q.value = q;
            const gv = c.createGain();
            gv.gain.value = v;
            feed.connect(bp);
            bp.connect(gv);
            gv.connect(g);
        });
        // breath: a little air through the same mouth
        if (!p.whisper) {
            const air = noiseNode(c, st.noise);
            const ab = c.createBiquadFilter();
            ab.type = "bandpass";
            ab.frequency.value = f2;
            ab.Q.value = 1.2;
            const ag = c.createGain();
            ag.gain.value = 0.06;
            air.connect(ab);
            ab.connect(ag);
            ag.connect(g);
            air.start(a, rnd());
            air.stop(a + dur + 0.05);
        }
        src.start(a);
        src.stop(a + dur + 0.05);
        // a touch of noise in front: an s, a t, an h
        if (s.onset === "fric") {
            noise({ c, out, t: a }, { f: 4800, type: "highpass", at: -0.03, a: 0.01, d: 0.05, v: 0.03 * s.v });
        } else if (s.onset === "aspir") {
            noise({ c, out, t: a }, { f: 1500, q: 0.7, at: -0.02, a: 0.01, d: 0.04, v: 0.035 * s.v });
        } else if (s.onset === "plos") {
            noise({ c, out, t: a }, { f: 1800, q: 1, at: -0.012, a: 0.004, d: 0.015, v: 0.05 * s.v });
        }
    });
};
