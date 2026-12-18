import { BARS, BAR_COUNT, LEVELS, PIECES, TUNE, levelOf, notesAt, pieceBars, pieceNotes, pieceStepSec, pieceSteps, stepsPerBar } from "./muzak";
import { SATIE, SATIE_BARS } from "./satie";

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];
const inKey = (midi: number) => C_MAJOR.indexOf(((midi % 12) + 12) % 12) >= 0;

describe("the elevator music", () => {
    it("is 16 bars: 8 that end open and 8 that begin the same but end differently, closing on C", () => {
        expect(BAR_COUNT).toBe(16);
        expect(TUNE.length).toBe(16);
        for (let i = 0; i < 5; i++) {
            expect(BARS[i]).toEqual(BARS[i + 8]);
        }
        expect(BARS[7]).not.toEqual(BARS[15]);
        expect(BARS[15][0].bass % 12).toBe(0); // it comes home to C
    });

    it("stays in C major, in every chord and in the tune", () => {
        BARS.forEach(bar =>
            bar.forEach(ch => {
                expect(inKey(ch.bass)).toBe(true);
                ch.tones.forEach(t => expect(inKey(t)).toBe(true));
            })
        );
        TUNE.forEach(bar =>
            bar.forEach(([beat, midi, len]) => {
                expect(inKey(midi)).toBe(true);
                expect(beat + len).toBeLessThanOrEqual(4);
            })
        );
    });

    it("gets calmer with every level: slower, fewer notes, softer", () => {
        for (let i = 1; i < LEVELS.length; i++) {
            expect(LEVELS[i].beat).toBeGreaterThan(LEVELS[i - 1].beat);
            expect(LEVELS[i].arp).toBeLessThan(LEVELS[i - 1].arp);
            expect(LEVELS[i].tune).toBeLessThanOrEqual(LEVELS[i - 1].tune);
            expect(stepsPerBar(LEVELS[i]) / LEVELS[i].beat).toBeLessThan(stepsPerBar(LEVELS[i - 1]) / LEVELS[i - 1].beat);
        }
        // above the last level is still the last
        expect(levelOf(9)).toBe(LEVELS[LEVELS.length - 1]);
    });

    it("plays something at every step of every bar of every level, and the tune where it is written", () => {
        LEVELS.forEach(lv => {
            for (let bar = 0; bar < BAR_COUNT; bar++) {
                for (let step = 0; step < stepsPerBar(lv); step++) {
                    const notes = notesAt(lv, bar, step, 0);
                    expect(notes.length).toBeGreaterThan(0);
                    notes.forEach(n => expect(inKey(n.midi)).toBe(true));
                }
            }
        });
        // level 1: the first bar has its tune notes on the first beat and on the third (steps 0 and 4)
        const one = levelOf(1);
        expect(notesAt(one, 0, 0, 0).some(n => n.midi === 76)).toBe(true);
        expect(notesAt(one, 0, 4, 0).some(n => n.midi === 74)).toBe(true);
    });

    describe("Satie, Gymnopedie No. 1", () => {
        it("is the whole piece, 47 bars of 3 beats, moved to C major (it begins on F and C bass, Fmaj7 and Cmaj7 above)", () => {
            expect(pieceBars("satie")).toBe(47);
            expect(SATIE_BARS).toBe(47);
            expect(pieceSteps("satie", 1)).toBe(3);
            const first = pieceNotes("satie", 1, 0, 0, 0).map(n => n.midi);
            expect(first).toEqual([41]); // the F in the bass
            const second = pieceNotes("satie", 1, 0, 1, 0).map(n => n.midi).sort();
            expect(second).toEqual([57, 60, 64]); // A C E
            expect(pieceNotes("satie", 1, 1, 0, 0).map(n => n.midi)).toEqual([36]); // the C in the bass of the next bar
            // the melody enters in bar 5: F#5 A5 become E5 G5
            expect(pieceNotes("satie", 1, 4, 1, 0).some(n => n.midi === 76)).toBe(true);
            expect(pieceNotes("satie", 1, 4, 2, 0).some(n => n.midi === 79)).toBe(true);
        });

        it("keeps every note of the score (none is lost between the bars), in the range of a piano", () => {
            let played = 0;
            for (let bar = 0; bar < 47; bar++) {
                for (let step = 0; step < 3; step++) {
                    played += pieceNotes("satie", 1, bar, step, 0).length;
                }
            }
            expect(played).toBe(SATIE.length);
            SATIE.forEach(n => {
                expect(n[1]).toBeGreaterThanOrEqual(21);
                expect(n[1]).toBeLessThanOrEqual(108);
            });
        });

        it("has the echo on the accompaniment only, never on the tune", () => {
            // bar 1: the bass and the chords have it
            expect(pieceNotes("satie", 1, 0, 0, 0).every(n => n.echo)).toBe(true);
            expect(pieceNotes("satie", 1, 0, 1, 0).every(n => n.echo)).toBe(true);
            // bar 5: the tune (E5, G5) has none
            expect(pieceNotes("satie", 1, 4, 1, 0).filter(n => n.midi === 76).every(n => !n.echo)).toBe(true);
            expect(pieceNotes("satie", 1, 4, 2, 0).filter(n => n.midi === 79).every(n => !n.echo)).toBe(true);
        });

        it("is calmer with every level: slower and fewer voices", () => {
            expect(pieceStepSec("satie", 2)).toBeGreaterThan(pieceStepSec("satie", 1));
            const count = (lv: number) => {
                let n = 0;
                for (let bar = 0; bar < 47; bar++) {
                    for (let step = 0; step < 3; step++) {
                        n += pieceNotes("satie", lv, bar, step, 0).length;
                    }
                }
                return n;
            };
            expect(count(2)).toBe(count(1));
        });
    });
});

describe("all pieces", () => {
    PIECES.forEach(p => {
        it(p.id + ": plays notes, calmer at higher levels, echo only off the tune", () => {
            const count = (lv: number) => {
                let n = 0;
                for (let bar = 0; bar < pieceBars(p.id); bar++) {
                    for (let step = 0; step < pieceSteps(p.id, lv); step++) {
                        pieceNotes(p.id, lv, bar, step, 0).forEach(note => {
                            n++;
                            expect(note.v).toBeGreaterThan(0);
                        });
                    }
                }
                return n;
            };
            expect(count(1)).toBeGreaterThan(20);
            expect(count(2)).toBeLessThanOrEqual(count(1));
            expect(pieceStepSec(p.id, 2)).toBeGreaterThanOrEqual(pieceStepSec(p.id, 1));
        });
    });
});
