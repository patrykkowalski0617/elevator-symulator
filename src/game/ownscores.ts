// Three short pieces written for the game, made by code from a chord list and a tune, in the same form as the Satie scores:
// [beat from the start, MIDI note, length in beats, hand] (hand 0 the bass and chords, 1 the tune). All in C major or A minor, the tune
// above the middle (67 and more) so that the player treats it as the tune, the rest as the accompaniment with the echo.

export type ScoreNote = [number, number, number, 0 | 1];
export interface Score {
    beatsPerBar: number;
    bars: number;
    notes: ScoreNote[];
}

/** chord: the bass note and the notes above it */
type Chord = { bass: number; up: number[] };
const C: Chord = { bass: 36, up: [52, 55, 60] };
const Am: Chord = { bass: 33, up: [52, 57, 60] };
const F: Chord = { bass: 41, up: [53, 57, 60] };
const G: Chord = { bass: 43, up: [50, 55, 59] };
const Em: Chord = { bass: 40, up: [52, 55, 59] };
const Dm: Chord = { bass: 38, up: [53, 57, 62] };

/** a tune: per bar a list of [beat in the bar, note, length]; 0 = silence */
type Tune = Array<Array<[number, number, number]>>;

const build = (beatsPerBar: number, chords: Chord[], tune: Tune, comp: (c: Chord, bar: number) => ScoreNote[]): Score => {
    const notes: ScoreNote[] = [];
    chords.forEach((c, bar) => {
        comp(c, bar).forEach(([b, m, l, h]) => notes.push([bar * beatsPerBar + b, m, l, h]));
        (tune[bar] || []).forEach(([b, m, l]) => m && notes.push([bar * beatsPerBar + b, m, l, 1]));
    });
    return { beatsPerBar, bars: chords.length, notes };
};

// ---- 1. a music box waltz: 3/4, 16 bars, the chords are broken one note to a beat -----------------------------------------------
const WALTZ_CHORDS = [C, Am, F, G, C, Em, F, G, C, Am, Dm, G, C, F, G, C];
const WALTZ_TUNE: Tune = [
    [[0, 76, 2], [2, 74, 1]],
    [[0, 72, 3]],
    [[0, 69, 2], [2, 72, 1]],
    [[0, 71, 3]],
    [[0, 79, 2], [2, 76, 1]],
    [[0, 74, 2], [2, 76, 1]],
    [[0, 72, 2], [2, 69, 1]],
    [[0, 74, 3]],
    [[0, 76, 2], [2, 79, 1]],
    [[0, 81, 2], [2, 79, 1]],
    [[0, 77, 2], [2, 74, 1]],
    [[0, 71, 2], [2, 74, 1]],
    [[0, 76, 2], [2, 72, 1]],
    [[0, 77, 2], [2, 69, 1]],
    [[0, 74, 2], [2, 71, 1]],
    [[0, 72, 3]]
];
export const WALTZ = build(3, WALTZ_CHORDS, WALTZ_TUNE, c => [
    [0, c.bass, 3, 0],
    [1, c.up[2], 1, 0],
    [2, c.up[1], 1, 0]
]);

// ---- 2. a hymn: 4/4, 16 bars, long chords and a slow tune ---------------------------------------------------------------------
const HYMN_CHORDS = [C, F, C, G, Am, F, G, C, C, Em, F, C, Dm, G, F, C];
const HYMN_TUNE: Tune = [
    [[0, 76, 2], [2, 72, 2]],
    [[0, 69, 2], [2, 72, 2]],
    [[0, 76, 4]],
    [[0, 74, 2], [2, 71, 2]],
    [[0, 72, 2], [2, 76, 2]],
    [[0, 77, 2], [2, 76, 2]],
    [[0, 74, 3]],
    [[0, 72, 4]],
    [[0, 79, 2], [2, 76, 2]],
    [[0, 74, 2], [2, 76, 2]],
    [[0, 77, 2], [2, 74, 2]],
    [[0, 76, 4]],
    [[0, 74, 2], [2, 77, 2]],
    [[0, 79, 2], [2, 74, 2]],
    [[0, 72, 2], [2, 69, 2]],
    [[0, 72, 4]]
];
export const HYMN = build(4, HYMN_CHORDS, HYMN_TUNE, c => [
    [0, c.bass, 4, 0],
    [0, c.up[0], 4, 0],
    [1, c.up[1], 3, 0],
    [2, c.up[2], 2, 0]
]);

// ---- 3. rain: A minor, 4/4, 16 bars, a slow falling arpeggio with a few drops of the tune --------------------------------------
const RAIN_CHORDS: Chord[] = [
    { bass: 33, up: [48, 52, 57] },
    { bass: 41, up: [48, 53, 57] },
    { bass: 36, up: [48, 52, 55] },
    { bass: 43, up: [50, 55, 59] },
    { bass: 33, up: [48, 52, 57] },
    { bass: 41, up: [48, 53, 57] },
    { bass: 40, up: [47, 52, 56] },
    { bass: 33, up: [48, 52, 57] }
].concat([
    { bass: 33, up: [48, 52, 57] },
    { bass: 38, up: [50, 53, 57] },
    { bass: 41, up: [48, 53, 57] },
    { bass: 40, up: [47, 52, 56] },
    { bass: 33, up: [48, 52, 57] },
    { bass: 38, up: [50, 53, 57] },
    { bass: 40, up: [47, 52, 56] },
    { bass: 33, up: [48, 52, 57] }
]);
const RAIN_TUNE: Tune = [
    [[2, 76, 2]], [[0, 72, 1], [3, 74, 1]], [[1, 76, 3]], [[2, 71, 2]],
    [[0, 69, 2], [2, 72, 2]], [[2, 77, 2]], [[0, 76, 2], [3, 71, 1]], [[0, 69, 4]],
    [[2, 76, 2]], [[1, 74, 1], [3, 77, 1]], [[0, 76, 2], [2, 72, 2]], [[2, 71, 2]],
    [[0, 72, 2], [2, 76, 2]], [[1, 74, 2]], [[0, 71, 2], [2, 68 + 4, 2]], [[0, 69, 4]]
];
export const RAIN = build(4, RAIN_CHORDS, RAIN_TUNE, c => [
    [0, c.bass, 4, 0],
    [0, c.up[0], 1, 0],
    [1, c.up[1], 1, 0],
    [2, c.up[2], 1, 0],
    [3, c.up[1], 1, 0]
]);
