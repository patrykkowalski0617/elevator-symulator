import { HYMN, RAIN, WALTZ } from "./ownscores";
import { SATIE, SATIE_BARS, SATIE_BEATS_PER_BAR } from "./satie";
import { SATIE2, SATIE2_BARS } from "./satie2";
import { SATIE3, SATIE3_BARS } from "./satie3";

// The elevator music: a slow, quiet piece in C major, written out note by note (nothing is random, so it is the same piece every time).
// 16 bars: 8 bars (A) that end open, on a half cadence over G, and 8 bars (B) that begin the same and end differently, closing on C.
// Then it begins again. It has levels: the higher the level of the upgrade, the calmer it is (slower, fewer notes, softer, lower).
// It is made of notes only; sound.ts plays them (see setMusic).

/** a chord: the bass note (a long soft one on the first beat) and four tones for the arpeggio, low to high (MIDI note numbers) */
interface Chord {
    bass: number;
    tones: [number, number, number, number];
}

const Cmaj7: Chord = { bass: 48, tones: [60, 64, 67, 71] };
const Am7: Chord = { bass: 45, tones: [57, 60, 64, 67] };
const Dm7: Chord = { bass: 50, tones: [60, 62, 65, 69] };
const G7: Chord = { bass: 43, tones: [59, 62, 65, 67] };
const Em7: Chord = { bass: 52, tones: [59, 64, 67, 71] };
const Fmaj7: Chord = { bass: 41, tones: [57, 60, 64, 69] };
const Gsus: Chord = { bass: 43, tones: [55, 60, 62, 67] };
const Cadd9: Chord = { bass: 48, tones: [60, 64, 67, 74] };

/** the chords of every bar: one chord for the whole bar, or two (the first half, the second half) */
export const BARS: Array<[Chord] | [Chord, Chord]> = [
    // A: ends open (on G)
    [Cmaj7],
    [Am7],
    [Dm7],
    [G7],
    [Cmaj7],
    [Em7],
    [Fmaj7],
    [Gsus],
    // B: the same first five bars, a different end (home to C)
    [Cmaj7],
    [Am7],
    [Dm7],
    [G7],
    [Cmaj7],
    [Fmaj7],
    [Dm7, G7],
    [Cadd9]
];

/** the tune on top: [beat in the bar (0-3), MIDI note, length in beats] */
type Melody = Array<[number, number, number]>;
export const TUNE: Melody[] = [
    [[0, 76, 2], [2, 74, 2]],
    [[0, 72, 2], [2, 76, 2]],
    [[0, 77, 2], [2, 76, 1], [3, 74, 1]],
    [[0, 74, 3], [3, 71, 1]],
    [[0, 72, 2], [2, 76, 2]],
    [[0, 79, 2], [2, 76, 2]],
    [[0, 77, 2], [2, 72, 2]],
    [[0, 74, 4]],
    // B
    [[0, 76, 2], [2, 79, 2]],
    [[0, 81, 2], [2, 79, 2]],
    [[0, 77, 2], [2, 74, 2]],
    [[0, 71, 2], [2, 74, 2]],
    [[0, 76, 3], [3, 72, 1]],
    [[0, 72, 2], [2, 77, 2]],
    [[0, 74, 2], [2, 71, 2]],
    [[0, 72, 4]]
];

/** how a level is played: the calmer, the higher the level */
export interface MuzakLevel {
    /** seconds per beat */
    beat: number;
    /** arpeggio notes per beat, and which of the four tones every one of them takes (per bar, they alternate) */
    patterns: number[][];
    /** the loudness of the arpeggio, the bass and the tune (0 = absent) */
    arp: number;
    bass: number;
    tune: number;
    /** how long every arpeggio note rings, in beats */
    ring: number;
    /** the tune goes up or down by octaves (levels that are calmer sit lower) */
    shift: number;
    /** the tune only on these bars (every n-th), 1 = on all */
    tuneEvery: number;
}

export const LEVELS: MuzakLevel[] = [
    // 1: a gentle rolling arpeggio in eighth notes, with the tune on top
    { beat: 0.9, patterns: [[0, 1, 2, 3, 2, 1, 2, 1], [0, 2, 1, 3, 1, 2, 3, 2]], arp: 0.024, bass: 0.034, tune: 0.026, ring: 2.2, shift: 0, tuneEvery: 1 },
    // 2: slower, one arpeggio note on every beat, softer, the tune only in every other bar
    { beat: 1.25, patterns: [[0, 1, 2, 3], [0, 2, 1, 3]], arp: 0.017, bass: 0.026, tune: 0.017, ring: 3, shift: 0, tuneEvery: 2 }
];

export const BAR_COUNT = BARS.length;

export interface NoteOut {
    /** seconds from now */
    at: number;
    midi: number;
    /** how long it rings, in seconds */
    d: number;
    v: number;
    /** a bass note is a plain soft triangle; the others a soft electric piano */
    bass?: boolean;
    /** the note goes through the echo as well */
    echo?: boolean;
    /** which hand of the pianist plays it (0 left, 1 right): the left hand is heard a little to the left, the right one to the right */
    hand?: 0 | 1;
}

/** the level of the upgrade (1, 2, ...) as the way it is played */
export const levelOf = (upgrade: number): MuzakLevel => LEVELS[Math.min(LEVELS.length, Math.max(1, upgrade)) - 1];

/** how many steps (arpeggio notes) there are in a bar of this level */
export const stepsPerBar = (lv: MuzakLevel): number => lv.patterns[0].length;

/** the notes that begin at one step of one bar (step 0 is the first beat); `now` is the time of that step */
export const notesAt = (lv: MuzakLevel, bar: number, step: number, now: number): NoteOut[] => {
    const out: NoteOut[] = [];
    const steps = stepsPerBar(lv);
    const stepLen = (4 * lv.beat) / steps;
    const beatOfStep = (step / steps) * 4;
    const chords = BARS[bar % BAR_COUNT];
    const chord = chords.length === 2 && beatOfStep >= 2 ? chords[1] : chords[0];
    if (step === 0 && lv.bass > 0) {
        out.push({ at: now, midi: chords[0].bass, d: 4 * lv.beat * 0.95, v: lv.bass, bass: true });
        if (chords.length === 2) {
            out.push({ at: now + 2 * lv.beat, midi: chords[1].bass, d: 2 * lv.beat * 0.95, v: lv.bass, bass: true });
        }
    }
    const pattern = lv.patterns[bar % lv.patterns.length];
    out.push({ at: now, midi: chord.tones[pattern[step]], d: lv.ring * lv.beat * (stepLen / lv.beat > 0.6 ? 1 : 1.2), v: lv.arp * (step === 0 ? 1.25 : 1) });
    if (lv.tune > 0 && bar % lv.tuneEvery === 0) {
        TUNE[bar % BAR_COUNT].forEach(([beat, midi, len]) => {
            // the tune begins on the step that holds its beat
            if (Math.abs(beat - beatOfStep) < 4 / steps / 2 + 1e-6 && beat >= beatOfStep - 1e-6) {
                out.push({ at: now, midi: midi + lv.shift, d: len * lv.beat * 1.1, v: lv.tune });
            }
        });
    }
    return out;
};

// ---- the pieces to choose from -------------------------------------------------------------------------------------------------
// "arpeggio": the one above, written for the game. The others are scores played note by note: three Gymnopedies by Erik Satie (public
// domain, see satie*.ts) and three short pieces of the game's own (ownscores.ts). All have the levels of the upgrade: the higher, the calmer.

export type PieceId = "arpeggio" | "satie" | "satie2" | "satie3" | "waltz" | "hymn" | "rain";
interface ScoreInfo {
    id: PieceId;
    name: string;
    about: string;
    beatsPerBar: number;
    bars: number;
    notes: Array<[number, number, number, 0 | 1]>;
    /** seconds of a beat at the first level (the calmer levels are slower still) */
    beat: number;
}
const SCORES: ScoreInfo[] = [
    { id: "satie", name: "Satie: Gymnopedie No. 1", about: "The whole piece (47 bars, 3/4) from the public domain score, moved from D to C major. Slow, with the famous swaying bass and chords.", beatsPerBar: SATIE_BEATS_PER_BAR, bars: SATIE_BARS, notes: SATIE, beat: 0.95 },
    { id: "satie2", name: "Satie: Gymnopedie No. 2", about: "The second Gymnopedie (" + SATIE2_BARS + " bars, 3/4, A minor): a little more wistful, with a wandering tune.", beatsPerBar: 3, bars: SATIE2_BARS, notes: SATIE2, beat: 0.95 },
    { id: "satie3", name: "Satie: Gymnopedie No. 3", about: "The third Gymnopedie (" + SATIE3_BARS + " bars, 3/4, A minor): the slowest and the darkest of the three.", beatsPerBar: 3, bars: SATIE3_BARS, notes: SATIE3, beat: 1.0 },
    { id: "waltz", name: "Music box waltz (generated)", about: "16 bars in 3/4, C major: a tiny waltz with a bright tune over broken chords.", beatsPerBar: WALTZ.beatsPerBar, bars: WALTZ.bars, notes: WALTZ.notes, beat: 0.8 },
    { id: "hymn", name: "Evening hymn (generated)", about: "16 bars in 4/4, C major: long soft chords under a slow tune.", beatsPerBar: HYMN.beatsPerBar, bars: HYMN.bars, notes: HYMN.notes, beat: 0.95 },
    { id: "rain", name: "Rain (generated)", about: "16 bars in 4/4, A minor: a slow falling arpeggio with a few drops of tune.", beatsPerBar: RAIN.beatsPerBar, bars: RAIN.bars, notes: RAIN.notes, beat: 0.9 }
];
export const PIECES: Array<{ id: PieceId; name: string; about: string }> = [
    ...SCORES.map(({ id, name, about }) => ({ id, name, about })),
    { id: "arpeggio", name: "Arpeggio (generated)", about: "16 bars in C major written for the game: 8 that end open and 8 with another ending, a rolling arpeggio with a little tune." }
];
export const isPieceId = (v: any): v is PieceId => PIECES.some(p => p.id === v);

const scoreOf = (piece: PieceId): ScoreInfo | undefined => SCORES.find(s => s.id === piece);

/** how a level of a score is played: the calmer, the higher the level (slow multiplies the beat of the piece) */
interface ScoreLevel {
    slow: number;
    bass: number;
    inner: number;
    tune: number;
}
const SCORE_LEVELS: ScoreLevel[] = [
    { slow: 1, bass: 0.034, inner: 0.02, tune: 0.045 },
    { slow: 1.26, bass: 0.026, inner: 0.015, tune: 0.032 }
];
const scoreLevel = (upgrade: number): ScoreLevel => SCORE_LEVELS[Math.min(SCORE_LEVELS.length, Math.max(1, upgrade)) - 1];

// the notes of each score by the beat they begin on
const AT: { [id: string]: { [beat: number]: Array<[number, number, number, 0 | 1]> } } = {};
SCORES.forEach(sc => {
    const at: { [beat: number]: Array<[number, number, number, 0 | 1]> } = (AT[sc.id] = {});
    sc.notes.forEach(n => {
        (at[n[0]] = at[n[0]] || []).push(n);
    });
});

export const pieceBars = (piece: PieceId): number => {
    const sc = scoreOf(piece);
    return sc ? sc.bars : BAR_COUNT;
};
export const pieceSteps = (piece: PieceId, upgrade: number): number => {
    const sc = scoreOf(piece);
    return sc ? sc.beatsPerBar : stepsPerBar(levelOf(upgrade));
};
/** seconds in one beat of a piece at a level (the echo repeats once a beat, so that it falls in time) */
export const pieceBeatSec = (piece: PieceId, upgrade: number): number => {
    const sc = scoreOf(piece);
    return sc ? sc.beat * scoreLevel(upgrade).slow : levelOf(upgrade).beat;
};
/** seconds from one step to the next */
export const pieceStepSec = (piece: PieceId, upgrade: number): number => {
    const sc = scoreOf(piece);
    return sc ? sc.beat * scoreLevel(upgrade).slow : (4 * levelOf(upgrade).beat) / stepsPerBar(levelOf(upgrade));
};

/** the notes that begin at one step of one bar of a piece (`now` is the time of that step, in seconds) */
export const pieceNotes = (piece: PieceId, upgrade: number, bar: number, step: number, now: number): NoteOut[] => {
    const sc = scoreOf(piece);
    if (!sc) {
        return notesAt(levelOf(upgrade), bar, step, now).map(n => ({ ...n, echo: true }));
    }
    const lv = scoreLevel(upgrade);
    const beat = sc.beat * lv.slow;
    return (AT[sc.id][(bar % sc.bars) * sc.beatsPerBar + step] || [])
        .map(([, midi, len, hand]): NoteOut | null => {
            const bass = midi <= 48;
            const tune = hand === 1 && midi >= 67;
            const v = bass ? lv.bass : tune ? lv.tune : lv.inner;
            // the echo is for the accompaniment only: everything that is not the tune has it
            return v > 0 ? { at: now, midi, d: len * beat * 1.2, v, bass, echo: !tune, hand } : null;
        })
        .filter((n): n is NoteOut => n !== null);
};

