// Sound of the lift tower. Everything is SYNTHESISED with the Web Audio API (no files to ship), and any sound can be replaced by
// a recorded sample: drop `public/sounds/<id>.mp3` (or .ogg / .wav) and it is used instead of the synthesis. The development
// sound catalog (components/game/SoundCatalog.tsx) lists the synthesised sounds and the samples that are still wanted.
// The game never imports a component: it only calls play(), setMotion(), setCrowd(), setMusic().

import { NoteOut, PieceId, isPieceId, pieceBars, pieceBeatSec, pieceNotes, pieceStepSec, pieceSteps } from "./muzak";

export type SoundId =
    | "ding"
    | "doorOpen"
    | "doorClose"
    | "coin"
    | "buy"
    | "good"
    | "bad"
    | "surge"
    | "face"
    | "vip"
    | "alarm"
    | "breakdown"
    | "powerCut"
    | "powerOn"
    | "sneeze"
    | "send"
    | "deny"
    | "cheer"
    | "lift"
    | "drop"
    | "engineer"
    | "toggle"
    | "win"
    | "lose"
    | "grow"
    | "newItem"
    | "afford"
    | "repair"
    | "fixed"
    | "jump"
    | "dizzy"
    | "balloon"
    | "windowOpen"
    | "windowClose"
    | "phone"
    | "rustle"
    | "roll"
    | "steps"
    | "plane"
    | "ufo"
    | "tap"
    | "start"
    | "pause"
    | "resume"
    | "shopOpen"
    | "shopClose"
    | "pickOk"
    | "bat";

export type Kit = { c: AudioContext; out: AudioNode; t: number };

interface Def {
    id: SoundId;
    name: string;
    /** what makes the game play it */
    use: string;
    /** sounds of one group do not pile up: only one of them in `gap` seconds (the first wins) */
    group?: string;
    gap?: number;
    gain?: number;
    play: (k: Kit) => void;
}

// ---- the little synthesiser --------------------------------------------------------------------------------------------------

let noiseBuf: AudioBuffer | null = null;
const noiseOf = (c: AudioContext): AudioBuffer => {
    if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
            d[i] = Math.random() * 2 - 1;
        }
    }
    return noiseBuf;
};

// The ear hears a high pitch as louder (it is most sensitive between 2 and 5 kHz), so the higher a tone, the quieter it is made:
// up to 250 Hz as it is, then falling with the pitch (about half as loud for every octave: at 500 Hz 54%, at 1 kHz 29%, at 2 kHz 16%).
// The sounds of the game keep low and quiet: the higher, the quieter.
const ear = (f: number) => (f <= 250 ? 1 : Math.pow(250 / f, 0.9));

type ToneOpt = { f: number; to?: number; type?: OscillatorType; at?: number; a?: number; d: number; v: number };
const toneOne = (k: Kit, o: ToneOpt) => {
    const t0 = k.t + (o.at || 0);
    const a = o.a || 0.008;
    const osc = k.c.createOscillator();
    const g = k.c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.to) {
        osc.frequency.exponentialRampToValueAtTime(o.to, t0 + a + o.d);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.v * ear(Math.max(o.f, o.to || 0)), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + o.d);
    osc.connect(g);
    g.connect(k.out);
    osc.start(t0);
    osc.stop(t0 + a + o.d + 0.05);
};

// The speaker of a phone does not play anything below about 300 Hz, so a low note would be silent there. Every low sine or triangle note
// therefore carries its own octaves above (the same note, one and two octaves up, the first of them above 300 Hz): the phone plays those,
// and the ear still hears the low note (the missing fundamental). The octaves keep the sound in the same key.
const PHONE_HZ = 300;
export const tone = (k: Kit, o: ToneOpt) => {
    toneOne(k, o);
    const top = Math.max(o.f, o.to || 0);
    if (top < PHONE_HZ && (!o.type || o.type === "sine" || o.type === "triangle")) {
        let m = 2;
        while (top * m < PHONE_HZ) {
            m *= 2;
        }
        toneOne(k, { ...o, f: o.f * m, to: o.to ? o.to * m : undefined, type: "sine", v: o.v * 0.35 });
        toneOne(k, { ...o, f: o.f * m * 2, to: o.to ? o.to * m * 2 : undefined, type: "sine", v: o.v * 0.15 });
    }
};

type NoiseOpt = { f: number; to?: number; q?: number; type?: BiquadFilterType; at?: number; a?: number; d: number; v: number };
export const noise = (k: Kit, o: NoiseOpt) => {
    const t0 = k.t + (o.at || 0);
    const a = o.a || 0.01;
    const src = k.c.createBufferSource();
    src.buffer = noiseOf(k.c);
    src.loop = true;
    const filt = k.c.createBiquadFilter();
    filt.type = o.type || "bandpass";
    filt.Q.value = o.q || 1;
    filt.frequency.setValueAtTime(o.f, t0);
    if (o.to) {
        filt.frequency.exponentialRampToValueAtTime(o.to, t0 + a + o.d);
    }
    const g = k.c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    // a low-pass band is all low sound, whatever its corner; a band or a high-pass is as high as its centre
    g.gain.exponentialRampToValueAtTime(o.v * (o.type === "lowpass" ? 1 : ear(Math.max(o.f, o.to || 0))), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + o.d);
    src.connect(filt);
    filt.connect(g);
    g.connect(k.out);
    src.start(t0, Math.random());
    src.stop(t0 + a + o.d + 0.05);
};

// ---- one key for all of it ----
// Every pitch of every sound is a note of C major (the beeps and bells use its pentatonic scale: C D E G A, which has no clash in it,
// whatever sounds together), and the elevator music is in C major too, so that the bell, the coins, the music and the alarm
// always sit well together. Pitches are written as MIDI note numbers (60 = middle C).
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const [C4, D4, E4, G4, A4] = [60, 62, 64, 67, 69];
const [C5, D5, E5, G5, A5] = [72, 74, 76, 79, 81];

// ---- the synthesised sounds --------------------------------------------------------------------------------------------------

export const SOUNDS: Def[] = [
    {
        id: "ding",
        name: "Arrival bell",
        use: "A car arrives at a floor (it stops and the doors begin to open).",
        gap: 0.12,
        // it rings at every stop of every car, so it stays well under everything else
        gain: 0.35,
        play: k => {
            tone(k, { f: hz(E5 - 12), d: 1.1, v: 0.2 });
            tone(k, { f: hz(E5), d: 0.45, v: 0.04 });
            tone(k, { f: hz(E4 - 12), d: 0.8, v: 0.05 });
        }
    },
    {
        id: "doorOpen",
        name: "Doors open",
        use: "The doors of a car start to open.",
        gap: 0.15,
        play: k => {
            noise(k, { f: 500, to: 1500, q: 1.1, d: 0.5, v: 0.08 });
            tone(k, { f: hz(C4 - 24), to: hz(G4 - 36), d: 0.14, v: 0.1 });
        }
    },
    {
        id: "doorClose",
        name: "Doors close",
        use: "The doors of a car start to close.",
        gap: 0.15,
        play: k => {
            noise(k, { f: 1300, to: 450, q: 1.1, d: 0.42, v: 0.07 });
        }
    },
    {
        id: "coin",
        gain: 0.7,
        name: "Coin",
        use: "A passenger is delivered and pays.",
        group: "coin",
        gap: 0.3,
        play: k => {
            tone(k, { f: hz(E5 - 12), type: "triangle", d: 0.09, v: 0.07 });
            tone(k, { f: hz(A5 - 12), type: "triangle", at: 0.07, d: 0.16, v: 0.07 });
        }
    },
    {
        id: "buy",
        gain: 0.7,
        name: "Purchase",
        use: "The player buys something in the shop.",
        group: "ui",
        gap: 0.4,
        play: k => {
            noise(k, { f: 2000, type: "highpass", d: 0.03, v: 0.08 });
            tone(k, { f: hz(C5 - 12), d: 0.5, v: 0.08 });
            tone(k, { f: hz(G5 - 12), at: 0.08, d: 0.6, v: 0.07 });
        }
    },
    // the actions of the player: each has a timbre of its own, so that none of them is taken for a bell, a coin or another action. All are low,
    // soft and short (the bells and coins are sines, these are triangles, squares and bursts of noise).
    {
        id: "send",
        gain: 0.7,
        name: "Send a car",
        use: "The player sends a car to a floor.",
        group: "act",
        gap: 0.2,
        play: k => {
            // a dispatch that goes up: a rising breath and three steps (C, G, C an octave higher), clear on a phone speaker too
            noise(k, { f: 500, to: 1400, q: 1.2, d: 0.2, v: 0.05 });
            tone(k, { f: hz(C4), type: "triangle", d: 0.09, v: 0.1 });
            tone(k, { f: hz(G4), type: "triangle", at: 0.09, d: 0.1, v: 0.12 });
            tone(k, { f: hz(C5), type: "triangle", at: 0.18, d: 0.2, v: 0.14 });
            tone(k, { f: hz(C4 - 12), type: "square", at: 0.18, d: 0.12, v: 0.03 });
        }
    },
    {
        id: "deny",
        gain: 0.7,
        name: "Not now",
        use: "The player asks for the car while the skill is still recharging or in use.",
        group: "act",
        gap: 0.4,
        play: k => {
            // "no": two falling notes, the second lower and longer, with a low buzz under it
            tone(k, { f: hz(G4 - 12), to: hz(E4 - 12), type: "triangle", d: 0.12, v: 0.1 });
            tone(k, { f: hz(E4 - 12), to: hz(C4 - 24), type: "triangle", at: 0.14, d: 0.22, v: 0.1 });
            tone(k, { f: hz(C4 - 24), type: "square", at: 0.14, d: 0.2, v: 0.03 });
        }
    },
    {
        id: "cheer",
        gain: 0.7,
        name: "Cheer up",
        use: "The player cheers a waiting guest up (a click on them).",
        group: "act",
        gap: 0.12,
        play: k => {
            // a little pop with a warm two-note blip, a step up
            noise(k, { f: 900, q: 2, d: 0.04, v: 0.07 });
            tone(k, { f: hz(E4 - 12), type: "triangle", d: 0.1, v: 0.08 });
            tone(k, { f: hz(G4 - 12), type: "triangle", at: 0.07, d: 0.14, v: 0.08 });
        }
    },
    {
        id: "lift",
        gain: 0.7,
        name: "Pick up",
        use: "The player picks a guest up.",
        group: "act",
        gap: 0.15,
        play: k => {
            // a swoop up
            tone(k, { f: hz(C4 - 24), to: hz(G4 - 12), type: "sawtooth", d: 0.18, v: 0.03 });
            noise(k, { f: 700, to: 1800, q: 1, d: 0.18, v: 0.03 });
        }
    },
    {
        id: "drop",
        gain: 0.7,
        name: "Put down",
        use: "The player puts the guest down.",
        group: "act",
        gap: 0.15,
        play: k => {
            // a swoop down and a soft thud
            tone(k, { f: hz(G4 - 12), to: hz(C4 - 24), type: "sawtooth", d: 0.14, v: 0.03 });
            tone(k, { f: 90, to: 55, at: 0.14, d: 0.12, v: 0.1 });
        }
    },
    {
        id: "engineer",
        gain: 0.7,
        name: "Call the engineer",
        use: "The player calls the engineer to a broken car.",
        group: "act",
        gap: 0.5,
        play: k => {
            // two metal knocks and a low note: a spanner on a pipe
            [0, 0.16].forEach(at => {
                noise(k, { f: 1500, q: 6, at, d: 0.07, v: 0.09 });
                tone(k, { f: hz(D4 - 24), type: "square", at, d: 0.06, v: 0.04 });
            });
        }
    },
    {
        id: "toggle",
        gain: 0.7,
        name: "Express stop switch",
        use: "The player switches a stop of the express car on or off.",
        group: "act",
        gap: 0.12,
        play: k => {
            // a relay: two dry clicks
            noise(k, { f: 2400, type: "highpass", d: 0.012, v: 0.07 });
            noise(k, { f: 1800, type: "highpass", at: 0.05, d: 0.012, v: 0.05 });
            tone(k, { f: hz(G4 - 24), type: "square", d: 0.03, v: 0.03 });
        }
    },
    // ---- the rest of the game: results, building, engineer, jump, window, guests, sky, interface ----
    // (all of them low and soft like the rest; the low notes carry their octaves for the phone speakers, see tone())
    {
        id: "win",
        gain: 0.7,
        name: "Day won",
        use: "The result screen after a good run.",
        group: "ui",
        gap: 1,
        play: k => {
            [C4, E4, G4, C5].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.17, d: 0.5, v: 0.07 }));
            tone(k, { f: hz(G5 - 12), type: "sine", at: 0.7, d: 1.1, v: 0.06 });
        }
    },
    {
        id: "lose",
        gain: 0.7,
        name: "Day lost",
        use: "The result screen after a bad run.",
        group: "ui",
        gap: 1,
        play: k => {
            [E4, D4, C4].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.3, d: 0.55, v: 0.07 }));
            tone(k, { f: hz(C4 - 24), type: "sine", at: 0.9, d: 1, v: 0.09 });
        }
    },
    {
        id: "grow",
        gain: 0.7,
        name: "The building grows",
        use: "New floors are built on top (a new era of the building).",
        group: "ui",
        gap: 2,
        play: k => {
            // a low rumble of building and three notes climbing, like floors being added
            noise(k, { f: 180, type: "lowpass", d: 0.8, v: 0.09 });
            [C4, G4, C5].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: 0.2 + n * 0.22, d: 0.45, v: 0.07 }));
        }
    },
    {
        id: "newItem",
        gain: 0.7,
        name: "New in the shop",
        use: "Something new appears in the shop.",
        group: "ui",
        gap: 0.8,
        play: k => {
            tone(k, { f: hz(G4 - 12), d: 0.3, v: 0.06 });
            tone(k, { f: hz(C5 - 12), at: 0.1, d: 0.5, v: 0.06 });
        }
    },
    {
        id: "afford",
        gain: 0.7,
        name: "You can afford it",
        use: "The coins are enough for an upgrade.",
        group: "ui",
        gap: 2,
        play: k => {
            tone(k, { f: hz(E4 - 12), type: "triangle", d: 0.12, v: 0.06 });
            tone(k, { f: hz(A4 - 12), type: "triangle", at: 0.12, d: 0.3, v: 0.06 });
        }
    },
    {
        id: "repair",
        name: "Repair",
        use: "The engineer works at a broken car: a tap of metal.",
        group: "tool",
        gap: 0.25,
        play: k => {
            noise(k, { f: 1800, q: 7, d: 0.05, v: 0.08 });
            tone(k, { f: hz(G4 - 24), type: "square", d: 0.04, v: 0.03 });
        }
    },
    {
        id: "fixed",
        gain: 0.8,
        name: "Fixed",
        use: "The broken car works again.",
        gap: 0.5,
        play: k => {
            [C4, G4, C5].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.1, d: 0.2, v: 0.06 }));
            noise(k, { f: 1200, q: 2, at: 0.3, d: 0.05, v: 0.05 });
        }
    },
    {
        id: "jump",
        name: "Jump over the railing",
        use: "A guest jumps over the stair railing.",
        gap: 0.5,
        play: k => {
            tone(k, { f: hz(C4 - 24), to: hz(G4 - 12), type: "triangle", d: 0.28, v: 0.09 });
            noise(k, { f: 600, to: 1500, q: 1, d: 0.22, v: 0.03 });
        }
    },
    {
        id: "dizzy",
        name: "Dizzy (stand-in)",
        use: "The guest lands dizzy after the jump. A recorded one is used when it is there.",
        gap: 0.5,
        play: k => {
            [0, 0.3].forEach(at => tone(k, { f: hz(E4 - 12), to: hz(D4 - 12), type: "triangle", at, d: 0.25, v: 0.06 }));
        }
    },
    {
        id: "balloon",
        name: "Balloon lets go",
        use: "A kid gets out and the balloon flies away.",
        gap: 1,
        play: k => {
            tone(k, { f: hz(E4 - 12), to: hz(A4 - 12), d: 0.5, v: 0.05 });
            noise(k, { f: 2000, type: "highpass", at: 0.5, d: 0.03, v: 0.06 });
        }
    },
    {
        id: "windowOpen",
        name: "Window opens",
        use: "Somebody opens a window.",
        gap: 1,
        play: k => {
            noise(k, { f: 400, to: 700, q: 3, d: 0.5, v: 0.06 });
            noise(k, { f: 300, type: "lowpass", at: 0.3, a: 0.2, d: 0.9, v: 0.05 });
        }
    },
    {
        id: "windowClose",
        name: "Window closes",
        use: "The window is closed again.",
        gap: 1,
        play: k => {
            noise(k, { f: 700, to: 400, q: 3, d: 0.35, v: 0.06 });
            tone(k, { f: 90, to: 60, at: 0.36, d: 0.1, v: 0.1 });
        }
    },
    {
        id: "phone",
        name: "Phone",
        use: "A waiting guest takes the phone out.",
        gap: 1,
        play: k => {
            [0, 0.3].forEach(g =>
                [0, 0.07, 0.14].forEach(at => tone(k, { f: hz(E4 - 12), type: "square", at: g + at, d: 0.04, v: 0.025 }))
            );
        }
    },
    {
        id: "rustle",
        name: "Bags and parcels",
        use: "A guest with bags or a parcel boards.",
        gap: 1,
        play: k => {
            [0, 0.07, 0.15, 0.22].forEach(at => noise(k, { f: 1800, q: 0.8, at, d: 0.07, v: 0.045 }));
        }
    },
    {
        id: "roll",
        name: "Wheels",
        use: "A wheelchair, a pram or a trolley rolls in.",
        gap: 1,
        play: k => {
            noise(k, { f: 220, type: "lowpass", a: 0.15, d: 0.7, v: 0.09 });
            noise(k, { f: 700, q: 1, a: 0.15, d: 0.6, v: 0.02 });
        }
    },
    {
        id: "steps",
        name: "Footsteps",
        use: "Somebody takes the stairs.",
        gap: 1.5,
        play: k => {
            [0, 0.28, 0.56, 0.84].forEach(at => {
                noise(k, { f: 600, type: "lowpass", at, d: 0.05, v: 0.09 });
                tone(k, { f: 120, to: 80, at, d: 0.05, v: 0.06 });
            });
        }
    },
    {
        id: "plane",
        gain: 0.8,
        name: "Plane",
        use: "A plane crosses the sky.",
        gap: 5,
        play: k => {
            noise(k, { f: 380, to: 300, q: 1.5, a: 1.2, d: 2.2, v: 0.04 });
        }
    },
    {
        id: "ufo",
        gain: 0.8,
        name: "Flying saucer",
        use: "A flying saucer crosses the sky.",
        gap: 5,
        play: k => {
            [E4, A4, D4, G4].forEach((m, n) => tone(k, { f: hz(m - 12), to: hz(m - 7), at: n * 0.4, d: 0.45, v: 0.05 }));
        }
    },
    {
        id: "bat",
        gain: 0.8,
        name: "Bat",
        use: "A bat crosses the night sky: a few high squeaks and a flutter. (The one sound that is high on purpose, and so it is very quiet.)",
        gap: 4,
        play: k => {
            // short high chirps, each sliding down, in two little runs
            [0, 0.11, 0.22, 0.6, 0.71].forEach((at, n) => {
                const top = 3600 + (n % 3) * 500;
                tone(k, { f: top, to: top * 0.62, at, a: 0.004, d: 0.05, v: 0.3 });
            });
            // the flutter of the wings
            noise(k, { f: 500, q: 1.5, at: 0.05, d: 0.5, v: 0.03 });
        }
    },
    {
        id: "tap",
        gain: 0.6,
        name: "Button",
        use: "A button or a tab is pressed.",
        group: "tap",
        gap: 0.04,
        play: k => {
            noise(k, { f: 1800, type: "highpass", d: 0.012, v: 0.05 });
            tone(k, { f: hz(G4 - 12), d: 0.03, v: 0.03 });
        }
    },
    {
        id: "start",
        gain: 0.7,
        name: "Start",
        use: "A new run begins.",
        group: "ui",
        gap: 1,
        play: k => {
            [C4, E4, G4].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.1, d: 0.3, v: 0.07 }));
        }
    },
    {
        id: "pause",
        gain: 0.6,
        name: "Pause",
        use: "The game is paused.",
        group: "ui",
        gap: 0.3,
        play: k => {
            tone(k, { f: hz(G4 - 12), type: "triangle", d: 0.12, v: 0.06 });
            tone(k, { f: hz(D4 - 12), type: "triangle", at: 0.1, d: 0.2, v: 0.06 });
        }
    },
    {
        id: "resume",
        gain: 0.6,
        name: "Resume",
        use: "The game goes on.",
        group: "ui",
        gap: 0.3,
        play: k => {
            tone(k, { f: hz(D4 - 12), type: "triangle", d: 0.12, v: 0.06 });
            tone(k, { f: hz(G4 - 12), type: "triangle", at: 0.1, d: 0.2, v: 0.06 });
        }
    },
    {
        id: "shopOpen",
        gain: 0.6,
        name: "Shop opens",
        use: "The shop is opened.",
        group: "tap",
        gap: 0.2,
        play: k => {
            noise(k, { f: 400, to: 1200, q: 1, d: 0.15, v: 0.04 });
        }
    },
    {
        id: "shopClose",
        gain: 0.6,
        name: "Shop closes",
        use: "The shop is closed.",
        group: "tap",
        gap: 0.2,
        play: k => {
            noise(k, { f: 1200, to: 400, q: 1, d: 0.15, v: 0.04 });
        }
    },
    {
        id: "pickOk",
        gain: 0.7,
        name: "Chosen",
        use: "The player picks one of the offered things.",
        group: "ui",
        gap: 0.5,
        play: k => {
            [C4, E4, A4].forEach((m, n) => tone(k, { f: hz(m - 12), at: n * 0.08, d: 0.25, v: 0.06 }));
        }
    },
    {
        id: "good",
        gain: 0.7,
        name: "Good news",
        use: "A good message: all clear, a purchase made, a calm queue.",
        group: "ui",
        gap: 0.4,
        play: k => {
            [G4, C5, E5].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.09, d: 0.25, v: 0.07 }));
        }
    },
    {
        id: "bad",
        gain: 0.7,
        name: "Bad news",
        use: "A bad message: two cars down, a complaint.",
        group: "ui",
        gap: 0.4,
        play: k => {
            tone(k, { f: hz(D4 - 12), to: hz(A4 - 12), type: "triangle", d: 0.3, v: 0.1 });
            tone(k, { f: hz(A4 - 12), to: hz(E4 - 12), type: "triangle", at: 0.2, d: 0.4, v: 0.1 });
        }
    },
    {
        id: "surge",
        gain: 0.7,
        name: "Something is up",
        use: "A little surprise or news that is neither good nor bad.",
        group: "ui",
        gap: 0.4,
        play: k => {
            tone(k, { f: hz(A4 - 12), to: hz(E5 - 12), d: 0.14, v: 0.06 });
        }
    },
    {
        id: "face",
        gain: 0.7,
        name: "New face",
        use: "A new face is written into the catalog.",
        group: "ui",
        gap: 0.4,
        play: k => {
            tone(k, { f: hz(E5 - 12), type: "square", d: 0.04, v: 0.025 });
            tone(k, { f: hz(G5 - 12), type: "square", at: 0.07, d: 0.05, v: 0.025 });
        }
    },
    {
        id: "vip",
        gain: 0.7,
        name: "VIP arrives",
        use: "An important guest has arrived.",
        group: "ui",
        gap: 0.4,
        play: k => {
            [G4, C5, E5].forEach((m, n) => tone(k, { f: hz(m - 12), type: "triangle", at: n * 0.1, d: 0.2, v: 0.07 }));
            tone(k, { f: hz(G5 - 12), type: "triangle", at: 0.3, d: 0.6, v: 0.08 });
        }
    },
    {
        id: "alarm",
        gain: 0.7,
        name: "Fire alarm",
        use: "The fire alarm rings (repeats every few seconds while it lasts).",
        gap: 1,
        play: k => {
            [0, 0.3, 0.6, 0.9].forEach((at, n) => tone(k, { f: n % 2 ? hz(D5 - 12) : hz(A4 - 12), type: "square", at, a: 0.01, d: 0.26, v: 0.045 }));
        }
    },
    {
        id: "breakdown",
        name: "Breakdown",
        use: "A car breaks down.",
        gap: 0.5,
        play: k => {
            tone(k, { f: hz(A4 - 12), to: hz(A4 - 36), type: "sawtooth", d: 0.7, v: 0.07 });
            noise(k, { f: 1800, q: 3, d: 0.25, v: 0.07 });
            noise(k, { f: 1400, q: 3, at: 0.3, d: 0.15, v: 0.05 });
        }
    },
    {
        id: "powerCut",
        name: "Power cut",
        use: "The power goes out: the cars stop.",
        gap: 1,
        play: k => {
            tone(k, { f: hz(D4 - 12), to: hz(C4 - 36), d: 1.4, v: 0.16 });
            noise(k, { f: 220, type: "lowpass", d: 1, v: 0.05 });
        }
    },
    {
        id: "powerOn",
        name: "Power is back",
        use: "The power comes back.",
        gap: 1,
        play: k => {
            tone(k, { f: hz(E4 - 36), to: hz(G4 - 12), d: 0.7, v: 0.12 });
            tone(k, { f: hz(E5 - 12), type: "triangle", at: 0.7, d: 0.3, v: 0.05 });
        }
    },
    {
        id: "sneeze",
        name: "Sneeze (stand-in)",
        use: "The sniffler sneezes. A recorded sneeze is wanted, this is only a stand-in.",
        gap: 0.5,
        gain: 0.55,
        play: k => {
            tone(k, { f: hz(E4 - 12), to: hz(C5 - 12), d: 0.16, v: 0.04 });
            noise(k, { f: 1600, q: 0.8, at: 0.2, d: 0.14, v: 0.1 });
            tone(k, { f: hz(G4 - 12), to: hz(C4 - 12), at: 0.2, d: 0.12, v: 0.04 });
        }
    }
];

// ---- samples that are wanted -------------------------------------------------------------------------------------------------

export interface Wanted {
    id: string;
    name: string;
    /** what to record or find */
    what: string;
    /** how long, and whether it must loop without a seam */
    length: string;
    loop: boolean;
    /** where the game plays it, and whether that is already wired in */
    where: string;
    wired: boolean;
}

export const WANTED: Wanted[] = [
    { id: "music", name: "Elevator music", what: "Soft lounge / bossa muzak, no drums that stand out, a bit tinny like a ceiling speaker.", length: "40-90 s", loop: true, where: "Plays while the Elevator music upgrade is bought (replaces the synthesised muzak).", wired: true },
    { id: "hum", name: "Shaft and motor hum", what: "A low steady motor hum with a little cable whine, as heard standing in a lobby.", length: "4-8 s", loop: true, where: "Under everything while any car moves (louder with more cars moving).", wired: true },
    { id: "crowd", name: "Lobby murmur", what: "Quiet crowd in a hall: low talk, a cough, shoes. No readable words.", length: "15-30 s", loop: true, where: "Gets louder as more people wait for cars.", wired: true },
    { id: "ding", name: "Real arrival bell", what: "A single soft lift bell, a little reverb. Replaces the synthesised one.", length: "0.8-1.5 s", loop: false, where: "A car arrives at a floor.", wired: true },
    { id: "doorOpen", name: "Real doors opening", what: "Metal sliding doors with a gentle clunk at the start.", length: "0.6-1 s", loop: false, where: "Doors of a car open.", wired: true },
    { id: "doorClose", name: "Real doors closing", what: "Metal sliding doors ending with a soft bump.", length: "0.6-1 s", loop: false, where: "Doors of a car close.", wired: true },
    { id: "alarm", name: "Real fire bell", what: "A building fire bell ringing, dry (no big reverb).", length: "2-3 s", loop: false, where: "Fire alarm (repeats while it lasts).", wired: true },
    { id: "sneeze", name: "Sneeze", what: "A man's sneeze, short and a bit embarrassed.", length: "0.5-1 s", loop: false, where: "The sniffler sneezes.", wired: true },
    { id: "bark", name: "Dog bark", what: "A small dog, two or three barks.", length: "0.5-1.5 s", loop: false, where: "The dog walker's dog barks (every few seconds while it is not calmed).", wired: true },
    { id: "cough", name: "Cough", what: "A polite cough.", length: "0.5 s", loop: false, where: "Queue ambience (not wired yet).", wired: false },
    { id: "gas", name: "Cheeky gas", what: "A short comic one, not too crude.", length: "0.5-1 s", loop: false, where: "The guest who lets one go as he leaves a car.", wired: true },
    { id: "steps", name: "Footsteps on stairs", what: "A few steps on a concrete staircase.", length: "2-3 s", loop: false, where: "People taking the stairs (not wired yet).", wired: false },
    { id: "thud", name: "Landing thud", what: "Somebody lands from a vault over a railing: shoes on a hard floor.", length: "0.4 s", loop: false, where: "The railing jumper (not wired yet).", wired: false },
    { id: "mop", name: "Mop and bucket", what: "A mop swishing in a bucket, then on a wet floor.", length: "2-3 s", loop: false, where: "The cleaner's scene (not wired yet).", wired: false },
    { id: "spray", name: "Paint roller", what: "A paint roller on a wall.", length: "2 s", loop: false, where: "The painter of the stair railings (not wired yet).", wired: false },
    { id: "coffee", name: "Espresso machine", what: "A short espresso machine hiss and gurgle.", length: "2-4 s", loop: false, where: "The coffee corner (not wired yet).", wired: false },
    { id: "phone", name: "Phone ring", what: "An old office telephone ring, two bursts.", length: "2 s", loop: false, where: "The dispatcher's console / a guest on the phone (not wired yet).", wired: false },
    { id: "laugh", name: "Child laugh", what: "A small kid's giggle.", length: "1 s", loop: false, where: "A kid laughs, jumps for joy or is cheered up.", wired: true },
    { id: "pop", name: "Balloon pop / fly away", what: "A balloon released with a little squeak, or a pop.", length: "0.5-1 s", loop: false, where: "The balloon flies away (not wired yet).", wired: false },
    { id: "greet", name: "Hello", what: "A cheerful \"Hello!\" (or a few different ones).", length: "1 s each", loop: false, where: "The concierge waves (his alone).", wired: true },
    { id: "whistle", name: "Whistling a tune", what: "Somebody whistling a quiet melody (a long recording: a piece of it is played).", length: "10 s or more", loop: false, where: "The cleaner and the railing painter whistle now and then, with pursed lips.", wired: true },
    { id: "bulb1", name: "Lamp burns out: the fizz", what: "The bulb fizzing and burning out.", length: "2-3 s", loop: false, where: "The lamp that burns out in a lobby: played first.", wired: true },
    { id: "bulb2", name: "Lamp burns out: the glass", what: "The glass cracking.", length: "1-2 s", loop: false, where: "Right after the fizz.", wired: true },
    { id: "plant", name: "Watering", what: "Water poured from a can onto a plant.", length: "2-3 s", loop: false, where: "The gardener waters a plant.", wired: true },
    { id: "plug", name: "Plug in", what: "A plug pushed into a wall socket, a little electric click.", length: "0.5-1 s", loop: false, where: "A guest plugs the phone charger into the wall socket.", wired: true },
    { id: "charge", name: "Charging", what: "A soft electric hum, the phone charging.", length: "2-3 s", loop: false, where: "While the guest charges the phone.", wired: true },
    { id: "bird", name: "Birds", what: "Birdsong and chirps (this one recording is used for a bird and for a flock).", length: "2-8 s", loop: false, where: "A bird or a flock crosses the sky.", wired: true },
    { id: "dawn", name: "Dawn", what: "Birdsong at first light.", length: "4-6 s", loop: false, where: "Night turns into day.", wired: true },
    { id: "dusk", name: "Dusk", what: "A calm evening sound: crickets or a distant dove.", length: "4-6 s", loop: false, where: "Day turns into night.", wired: true },
    { id: "yawn", name: "Yawn", what: "A long sleepy yawn.", length: "1-2 s", loop: false, where: "The night shift yawns (rarely heard: at most every 3 s).", wired: true }
];

// ---- the engine --------------------------------------------------------------------------------------------------------------

const MUTE_KEY = "lift-sound-muted";
const VOL_KEY = "lift-sound-volume";
const EXTS = ["mp3", "ogg", "wav"];

const store = (): Storage | null => {
    try {
        return window.localStorage;
    } catch (e) {
        return null;
    }
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = (store() && store()!.getItem(MUTE_KEY) === "1") || false;
let volume = (() => {
    const v = parseFloat((store() && store()!.getItem(VOL_KEY)) || "");
    return isNaN(v) ? 0.4 : Math.min(1, Math.max(0, v));
})();
const samples: { [id: string]: AudioBuffer } = {};
const listeners: Array<() => void> = [];
const lastAt: { [key: string]: number } = {};
let samplesTried = false;

const notify = () => listeners.forEach(l => l());
/** the sound catalog and the mute button listen for changes (a loaded sample, the mute switch) */
export const onSoundChange = (l: () => void) => {
    listeners.push(l);
    return () => {
        const i = listeners.indexOf(l);
        if (i >= 0) {
            listeners.splice(i, 1);
        }
    };
};

export const isMuted = () => muted;
export const getVolume = () => volume;
// some sounds are two recordings one after the other: the lamp burning out is the fizz (bulb1) and then the glass cracking (bulb2)
const CHAINS: { [id: string]: string[] } = { bulb: ["bulb1", "bulb2"] };
export const hasSample = (id: string) => (CHAINS[id] ? CHAINS[id].every(p => !!samples[p]) : !!samples[id]);
export const sampleCount = () => Object.keys(samples).length;

const apply = () => {
    if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
    }
};
export const setMuted = (m: boolean) => {
    muted = m;
    const s = store();
    if (s) {
        s.setItem(MUTE_KEY, m ? "1" : "0");
    }
    apply();
    notify();
};
export const setVolume = (v: number) => {
    volume = Math.min(1, Math.max(0, v));
    const s = store();
    if (s) {
        s.setItem(VOL_KEY, String(volume));
    }
    apply();
    notify();
};

const ensure = (): AudioContext | null => {
    if (!ctx) {
        const AC: typeof AudioContext | undefined = typeof window === "undefined" ? undefined : window.AudioContext || (window as any).webkitAudioContext;
        if (!AC) {
            return null;
        }
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : volume;
        master.connect(ctx.destination);
    }
    return ctx;
};

const running = (): AudioContext | null => {
    const c = ensure();
    return c && c.state === "running" ? c : null;
};

const decode = (c: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> =>
    new Promise((ok, no) => {
        const p = c.decodeAudioData(data, ok, no);
        if (p && (p as any).catch) {
            (p as any).catch(no);
        }
    });

// recorded samples come at any loudness, so each one is levelled when it is loaded: its loudness (RMS of the parts that are not silence)
// is brought to a quiet target, and never so far that it would clip
// ---- LEVELS (measured, not guessed) ------------------------------------------------------------------------------------------
// Every sound was measured (loudest 0.3 s, or the peak less 11 dB for a click) and brought to a target by how often it is heard: the rarer
// and bigger the event, the louder; the frequent, repeating and long ones are the quietest. The higher the sound, the quieter too (3 dB per
// octave of its spectral centre above 500 Hz, down to -9 dB). Samples are levelled to the same targets when they load (levelOf); the
// synthesised sounds carry a fixed correction in dB (SYNTH_FIX, from the same measurement). Unknown ids get LEVEL_DEFAULT.
const LEVEL_DEFAULT = -38;
const LEVEL_TARGET: { [id: string]: number } = {win: -30, lose: -30, powerCut: -30, powerOn: -31, breakdown: -32, alarm: -32, grow: -32, newItem: -33, ufo: -34, plane: -34, balloon: -34, vip: -34, dawn: -33, dusk: -33, bulb1: -31, bulb2: -31, plant: -36, dizzy: -33, face: -34, fixed: -34, engineer: -34, repair: -36, surge: -36, sneeze: -35, gas: -35, bark: -36, phone: -38, jump: -36, windowOpen: -38, windowClose: -38, pickOk: -38, start: -36, pause: -40, resume: -40, shopOpen: -40, shopClose: -40, send: -40, deny: -40, cheer: -40, drop: -38, afford: -40, good: -38, bad: -36, buy: -38, lift: -40, plug: -38, charge: -40, bat: -42, ding: -42, doorOpen: -42, doorClose: -43, coin: -42, steps: -44, roll: -44, rustle: -44, tap: -46, toggle: -44, greet: -40, laugh: -40, yawn: -40, whistle: -43, bird: -44};
const SYNTH_FIX: { [id: string]: number } = {ding: -9, doorOpen: -10, doorClose: 6, coin: -3, buy: -3, deny: -2, cheer: -5, lift: 7, drop: -6, engineer: 9, win: 6, lose: 3, grow: 4, newItem: 4, afford: -2, repair: 7, fixed: 2, jump: -4, dizzy: 2, balloon: 2, windowOpen: 15, windowClose: -7, phone: 5, rustle: 7, roll: 2, steps: -9, plane: 20, ufo: 4, bat: -9, shopOpen: 24, shopClose: 19, good: -2, bad: -2, surge: 5, face: 14, vip: 2, alarm: 9, powerCut: -6, powerOn: -2, sneeze: 8};

const levels: { [id: string]: number } = {};
const levelOf = (b: AudioBuffer, id: string): number => {
    const d = b.getChannelData(0);
    const sr = b.sampleRate;
    let peak = 0;
    for (let i = 0; i < d.length; i++) {
        peak = Math.max(peak, Math.abs(d[i]));
    }
    if (!peak) {
        return 1;
    }
    // the loudest 0.3 s
    const w = Math.round(sr * 0.3);
    let best = 0;
    let at = 0;
    for (let s0 = 0; s0 + w <= d.length || s0 === 0; s0 += Math.round(w / 3)) {
        let e = 0;
        const end = Math.min(d.length, s0 + w);
        for (let i = s0; i < end; i++) {
            e += d[i] * d[i];
        }
        e = Math.sqrt(e / (end - s0));
        if (e > best) {
            best = e;
            at = s0;
        }
        if (s0 + w >= d.length) {
            break;
        }
    }
    const now = Math.max(20 * Math.log10(best + 1e-9), 20 * Math.log10(peak) - 11);
    // the centre of its spectrum, from the loudest stretch (a plain DFT over 512 points of a coarse grid is enough)
    const N = 1024;
    let sw = 0;
    let sf = 0;
    for (let k = 2; k < N / 2; k += 4) {
        let re = 0;
        let im = 0;
        for (let i = 0; i < N; i++) {
            const x = (d[at + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
            re += x * Math.cos((2 * Math.PI * k * i) / N);
            im -= x * Math.sin((2 * Math.PI * k * i) / N);
        }
        const p = re * re + im * im;
        sw += p;
        sf += (p * k * sr) / N;
    }
    const centre = sw ? sf / sw : 0;
    const goal = (LEVEL_TARGET[id] !== undefined ? LEVEL_TARGET[id] : LEVEL_DEFAULT) - Math.min(9, 3 * Math.max(0, Math.log2(Math.max(centre, 500) / 500)));
    return Math.min(0.9 / peak, Math.pow(10, (goal - now) / 20)) / 0.8;
};

const base = () => (process.env.PUBLIC_URL || "") + "/sounds/";

const loadOne = async (c: AudioContext, id: string, file?: string) => {
    const names = file ? [file] : EXTS.map(e => id + "." + e);
    for (const name of names) {
        try {
            const res = await fetch(base() + name);
            const type = res.headers.get("content-type") || "";
            // the development server answers a missing file with the page itself
            if (!res.ok || type.indexOf("text/html") >= 0) {
                continue;
            }
            samples[id] = await decode(c, await res.arrayBuffer());
            levels[id] = levelOf(samples[id], id);
            notify();
            return;
        } catch (e) {
            // not a sound: try the next one
        }
    }
};

/** look for recorded samples: in development by trying every id, in a build by the list in public/sounds/index.json ({"files": ["ding.mp3"]}) */
export const loadSamples = async (force = false) => {
    const c = ensure();
    if (!c || (samplesTried && !force)) {
        return;
    }
    samplesTried = true;
    const ids = SOUNDS.map(s => s.id as string).concat(WANTED.map(w => w.id));
    if (process.env.NODE_ENV === "development") {
        await Promise.all(ids.map(id => loadOne(c, id)));
        return;
    }
    try {
        const res = await fetch(base() + "index.json");
        if (!res.ok) {
            return;
        }
        const list: { files?: string[] } = await res.json();
        await Promise.all((list.files || []).map(f => loadOne(c, f.replace(/\.[^.]+$/, ""), f)));
    } catch (e) {
        // no samples: the synthesis does it all
    }
};

const unlock = () => {
    const c = ensure();
    if (c && c.state === "suspended") {
        c.resume();
    }
    loadSamples();
};
if (typeof window !== "undefined") {
    ["pointerdown", "keydown", "touchstart"].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
}

// recordings begin with a bit of silence: it is cut away, so that a sound falls on the moment it is played for (a sneeze on its sneeze)
const leads = new WeakMap<AudioBuffer, number>();
const leadOf = (buf: AudioBuffer): number => {
    let v = leads.get(buf);
    if (v === undefined) {
        v = 0;
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
            if (Math.abs(d[i]) > 0.03) {
                v = Math.max(0, i / buf.sampleRate - 0.015);
                break;
            }
        }
        leads.set(buf, Math.min(v, 1));
    }
    return Math.min(v, 1);
};

/** seconds from the start of a recorded sample (without its silence) to its loudest part: a sound that builds up, like a sneeze, is started this much earlier (0 when there is no sample) */
export const sampleLead = (id: string): number => {
    const buf = samples[id];
    if (!buf) {
        return 0;
    }
    const d = buf.getChannelData(0);
    let max = 0;
    for (let i = 0; i < d.length; i++) {
        max = Math.max(max, Math.abs(d[i]));
    }
    for (let i = 0; i < d.length; i++) {
        if (Math.abs(d[i]) >= 0.6 * max) {
            return Math.min(1.5, Math.max(0, i / buf.sampleRate - leadOf(buf)));
        }
    }
    return 0;
};

const playBuffer = (c: AudioContext, buf: AudioBuffer, vol: number, loop = false, after = 0) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(master!);
    src.start(after ? c.currentTime + after : 0, loop ? 0 : leadOf(buf));
    return { src, g };
};

/** play a sound (a recorded sample if there is one, else the synthesis); it does nothing until the player has touched the page */
// a sample that is still too loud after levelling gets its own trim
const SAMPLE_TRIM: { [id: string]: number } = {};
/** the music that leaks from the headphones of the music lover: a kick and a hat, muffled by a filter (that is how music sounds out of somebody
 * else's headphones), `delay` seconds from now so that they fall on the nods of the head */
export const headBeat = (kind: "kick" | "hat", delay = 0) => {
    const c = running();
    const st = stage();
    if (!c || !master || !st) {
        return;
    }
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 800;
    lp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = 1.6;
    lp.connect(g);
    g.connect(master);
    const k: Kit = { c, out: lp, t: c.currentTime + Math.max(0, delay) };
    if (kind === "kick") {
        tone(k, { f: 100, to: 45, d: 0.14, v: 0.16 });
        noise(k, { f: 600, q: 1, d: 0.02, v: 0.04 });
    } else {
        noise(k, { f: 2600, q: 0.8, d: 0.035, v: 0.12 });
    }
};

/** something that flies across the sky: its recording goes round and round for as long as it flies, swelling as it comes into view and
 * dying away as it leaves (a quarter of the flight each way). Nothing without the sample; returns whether it plays. */
export const flyBy = (id: string, seconds: number): boolean => {
    const c = running();
    const buf = samples[id];
    if (!c || !master || !buf) {
        return false;
    }
    const lead = leadOf(buf);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = lead;
    src.loopEnd = buf.duration;
    const g = c.createGain();
    const v = 0.8 * (levels[id] || 1) * (SAMPLE_TRIM[id] || 1);
    const t = c.currentTime;
    // a bell over the whole flight (silent at both ends, loudest over the middle). The ear hears loudness on a curve, so the swell is
    // squared: a plain linear ramp sounds like a jump at the edges
    const curve = new Float32Array(64);
    for (let i = 0; i < curve.length; i++) {
        const x = i / (curve.length - 1);
        const bell = Math.min(1, Math.sin(Math.PI * x) * 1.3);
        curve[i] = Math.max(0.0001, v * bell * bell);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.setValueCurveAtTime(curve, t, seconds);
    src.connect(g);
    g.connect(master);
    src.start(t, lead);
    src.stop(t + seconds + 0.1);
    return true;
};

/** a piece of the whistled tune (the sample is long: any part of it will do), faded in and out, very soft; nothing without the sample.
 * Returns false when there is no sample or one is whistling already. */
let whistlingUntil = 0;
export const whistle = (sec: number): boolean => {
    const c = running();
    const buf = samples.whistle;
    if (!c || !master || !buf || c.currentTime < whistlingUntil) {
        return false;
    }
    const len = Math.min(sec, buf.duration - 0.1);
    const from = leadOf(buf) + Math.random() * Math.max(0, buf.duration - leadOf(buf) - len - 0.05);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    const v = 0.8 * (levels.whistle || 1) * (SAMPLE_TRIM.whistle || 1);
    const t = c.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.3);
    g.gain.setValueAtTime(v, t + len - 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    src.connect(g);
    g.connect(master);
    src.start(t, from, len);
    whistlingUntil = t + len + 1;
    return true;
};

const SAMPLE_GAP: { [id: string]: number } = { greet: 1.6, yawn: 3, laugh: 1.4, bird: 4, flock: 8, bat: 4, dawn: 20, dusk: 20, bulb: 2, plug: 2, charge: 4, plant: 4 };
export const play = (id: SoundId | string, force = false) => {
    const c = running();
    if (!c || !master) {
        return;
    }
    const def = SOUNDS.find(s => s.id === id);
    const key = (def && def.group) || id;
    // recorded voices are not let pile up: a crowd that greets or yawns together is heard once
    const gap = (def && def.gap) || SAMPLE_GAP[id] || 0.05;
    const now = c.currentTime;
    if (!force && lastAt[key] !== undefined && now - lastAt[key] < gap) {
        return;
    }
    lastAt[key] = now;
    if (CHAINS[id] && hasSample(id)) {
        let at = 0;
        CHAINS[id].forEach(part => {
            const b = samples[part];
            playBuffer(c, b, 0.8 * (levels[part] || 1) * (SAMPLE_TRIM[id] || 1), false, at);
            at += b.duration - leadOf(b);
        });
        return;
    }
    if (samples[id]) {
        playBuffer(c, samples[id], 0.8 * ((def && def.gain) || 1) * (levels[id] || 1) * (SAMPLE_TRIM[id] || 1));
        return;
    }
    if (def) {
        const out = c.createGain();
        out.gain.value = (def.gain || 1) * Math.pow(10, (SYNTH_FIX[id] || 0) / 20);
        out.connect(master);
        def.play({ c, out, t: now + 0.005 });
    }
};

// ---- the beds: motor hum, the murmur of the lobby, elevator music (they run while the game plays) -----------------------------

type Bed = { g: GainNode; stop: () => void };
const beds: { [name: string]: Bed } = {};

const bedOf = (name: string, make: (c: AudioContext) => Bed | null): Bed | null => {
    const c = running();
    if (!c || !master) {
        return null;
    }
    if (!beds[name]) {
        const b = make(c);
        if (b) {
            beds[name] = b;
        }
    }
    return beds[name] || null;
};

const setBed = (name: string, level: number, make: (c: AudioContext) => Bed | null) => {
    const c = running();
    if (!c) {
        return;
    }
    if (level <= 0.001 && !beds[name]) {
        return;
    }
    const b = bedOf(name, make);
    if (b) {
        b.g.gain.setTargetAtTime(level, c.currentTime, 0.4);
    }
};

const loopOf = (id: string, make: (c: AudioContext) => Bed | null) => (c: AudioContext): Bed | null => {
    if (samples[id]) {
        const p = playBuffer(c, samples[id], 0.0001, true);
        return { g: p.g, stop: () => p.src.stop() };
    }
    return make(c);
};

/** the hum of the motors: n cars on the move (0: silence) */
export const setMotion = (n: number) =>
    setBed(
        "hum",
        n <= 0 ? 0 : Math.min(0.12, 0.05 + 0.025 * n),
        loopOf("hum", c => {
            const src = c.createBufferSource();
            src.buffer = noiseOf(c);
            src.loop = true;
            const lp = c.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 130;
            const g = c.createGain();
            g.gain.value = 0.0001;
            src.connect(lp);
            lp.connect(g);
            // the low rumble alone is lost on a phone speaker: a band of the same noise higher up carries the hum there
            const hi = c.createBiquadFilter();
            hi.type = "bandpass";
            hi.frequency.value = 340;
            hi.Q.value = 0.8;
            const hiGain = c.createGain();
            hiGain.gain.value = 0.3;
            src.connect(hi);
            hi.connect(hiGain);
            hiGain.connect(g);
            g.connect(master!);
            src.start();
            return { g, stop: () => src.stop() };
        })
    );

/** the murmur of waiting people: 0..1 (there is only a murmur when a recorded sample exists) */
export const setCrowd = (level: number) => {
    if (!samples.crowd && !beds.crowd) {
        return;
    }
    setBed(
        "crowd",
        level <= 0 ? 0 : 0.1 + 0.5 * Math.min(1, level),
        loopOf("crowd", () => null)
    );
};

// ---- the elevator music: the piece itself is in muzak.ts; here it is played ----
// which piece plays (chosen in the dev sound catalog; the game plays the one that is saved)
const PIECE_KEY = "lift-music-piece";
const savedPiece = store() && store()!.getItem(PIECE_KEY);
let piece: PieceId = isPieceId(savedPiece) ? savedPiece : "satie";
export const getPiece = (): PieceId => piece;
let muzakTimer = 0;
let muzakLevel = 0;
let muzakBar = 0;
let muzakStep = 0;
let muzakNext = 0;
let muzakOut: GainNode | null = null; // the dry bus: it goes straight to the speakers
let muzakEcho: GainNode | null = null; // the bus whose notes also go through the echo

const muzakStop = () => {
    if (muzakTimer) {
        window.clearInterval(muzakTimer);
        muzakTimer = 0;
    }
    if (muzakOut && ctx) {
        // the last notes ring out and the whole thing fades
        muzakOut.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    }
    if (muzakEcho && ctx) {
        muzakEcho.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    }
    muzakOut = null;
    muzakEcho = null;
    muzakLevel = 0;
};

/** a soft electric piano: the tone and a quiet octave above it; the bass a plain soft triangle */
const muzakNote = (c: AudioContext, out: AudioNode, t0: number, n: NoteOut) => {
    const k: Kit = { c, out, t: t0 + n.at };
    const f = hz(n.midi);
    if (n.bass) {
        tone(k, { f, type: "triangle", a: 0.04, d: n.d, v: n.v });
        return;
    }
    tone(k, { f, type: "sine", a: 0.012, d: n.d, v: n.v });
    tone(k, { f: f * 2, type: "sine", a: 0.012, d: n.d * 0.35, v: n.v * 0.3 });
};

const muzakPump = (c: AudioContext) => {
    const steps = pieceSteps(piece, muzakLevel);
    const stepLen = pieceStepSec(piece, muzakLevel);
    // schedule everything that begins within the next second
    while (muzakNext < c.currentTime + 1 && muzakOut) {
        pieceNotes(piece, muzakLevel, muzakBar, muzakStep, 0).forEach(n => muzakNote(c, n.echo && muzakEcho ? muzakEcho : muzakOut!, muzakNext, n));
        muzakNext += stepLen;
        muzakStep++;
        if (muzakStep >= steps) {
            muzakStep = 0;
            muzakBar = (muzakBar + 1) % pieceBars(piece);
        }
    }
};

/**
 * Elevator music, by the level of the upgrade: 0 is off, 1 the first level, 2 a calmer one, 3 and more the calmest. Call it as
 * often as you like: it only does something when the level changes.
 */
export const setMusic = (level: number) => {
    if (samples.music) {
        setBed("music", level > 0 ? 0.5 / Math.min(3, level) : 0, loopOf("music", () => null));
        return;
    }
    const c = running();
    if (!c || !master) {
        return;
    }
    if (level === muzakLevel) {
        return;
    }
    muzakStop();
    if (level <= 0) {
        return;
    }
    muzakLevel = level;
    // a pause (or another level) does not send the piece back to its first bar: it goes on where it was, from the beginning of that bar
    muzakStep = 0;
    // a little echo (a delay with a dull repeat), in time with the beat, makes it a room and not a beep; only the notes that ask for it go
    // through it (in the Satie piece the left hand, in the arpeggio everything)
    const out = c.createGain();
    out.gain.value = 0.7; // the whole music a little softer
    out.connect(master);
    const echo = c.createGain();
    echo.gain.value = 1;
    const delay = c.createDelay(2);
    // the echo comes back exactly one beat later, so it falls in the rhythm of the piece
    delay.delayTime.value = pieceBeatSec(piece, level);
    const fb = c.createGain();
    fb.gain.value = 0.32;
    const dull = c.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = 1800;
    echo.connect(out);
    echo.connect(delay);
    delay.connect(dull);
    dull.connect(fb);
    fb.connect(delay);
    const wet = c.createGain();
    wet.gain.value = 0.7;
    dull.connect(wet);
    wet.connect(master);
    muzakOut = out;
    muzakEcho = echo;
    muzakNext = c.currentTime + 0.1;
    muzakPump(c);
    muzakTimer = window.setInterval(() => muzakPump(c), 250);
};

/** choose the piece of the elevator music (it begins again from its first bar) */
export const setPiece = (p: PieceId) => {
    const was = muzakLevel;
    muzakStop();
    piece = p;
    muzakBar = 0;
    muzakStep = 0;
    const st = store();
    if (st) {
        st.setItem(PIECE_KEY, p);
    }
    notify();
    if (was > 0) {
        setMusic(was);
    }
};

/** the game stops (pause, menu): every bed goes quiet */
export const hush = () => {
    ["hum", "crowd", "music"].forEach(n => beds[n] && setBed(n, 0, () => null));
    setMusic(0);
};

// ---- for the voices (voice.ts): the running audio context, and a gate that keeps sounds from piling up -------------------------

/** the audio context and the speakers' input, or nothing while the page is silent (nobody has touched it yet) */
export const stage = (): { c: AudioContext; out: AudioNode; noise: AudioBuffer } | null => {
    const c = running();
    return c && master ? { c, out: master, noise: noiseOf(c) } : null;
};

/** true if a sound of this key may play now (at least `gap` seconds since the last one); it marks the time */
export const gate = (key: string, gap: number): boolean => {
    const c = running();
    if (!c) {
        return false;
    }
    const now = c.currentTime;
    if (lastAt[key] !== undefined && now - lastAt[key] < gap) {
        return false;
    }
    lastAt[key] = now;
    return true;
};
