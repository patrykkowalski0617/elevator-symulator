// Sound of the elevator tower. Everything is SYNTHESISED with the Web Audio API (no files to ship), and any sound can be replaced by
// a recorded sample: drop `public/sounds/<id>.mp3` (or .ogg / .wav) and it is used instead of the synthesis. The development
// sound catalog (components/game/SoundCatalog.tsx) lists the synthesized sounds and the samples that are still wanted.
// The game never imports a component: it only calls play(), setMotion(), setCrowd(), setMusic().

import { NoteOut, PieceId, isPieceId, pieceBars, pieceBeatSec, pieceNotes, pieceStepSec, pieceSteps } from "./muzak";
import { isTouch } from "../screen";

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
    | "alarm"
    | "powerCut"
    | "powerOn"
    | "scream"
    | "sneeze"
    | "send"
    | "deny"
    | "satLow"
    | "satBack"
    | "cheer"
    | "lift"
    | "drop"
    | "engineer"
    | "toggle"
    | "grow"
    | "newItem"
    | "afford"
    | "jump"
    | "dizzy"
    | "balloon"
    | "balloonPop"
    | "planeAway"
    | "ufoAway"
    | "windowOpen"
    | "ufo"
    | "tap"
    | "start"
    | "pause"
    | "shopOpen"
    | "shopClose"
    | "pickOk"
    | "bat"
    | "drill"
    | "drip"
    | "meow"
    | "bell"
    | "catangry"
    | "purr"
    | "freewheel"
    | "snore";

export type Kit = { c: AudioContext; out: AudioNode; t: number };

/** the satisfaction bar climbs out of the red: the blips of "Satisfaction low" on the same note, but clean (no clipper), soft, the last
 *  one rising instead of falling and ringing longer, and the second voice a fifth above instead of a minor second: the rub resolves into a calm open chord */
const calmBlips = (k: Kit, up: number) => {
    [0, 0.19, 0.38].forEach((at, i) => {
        const last = i === 2;
        const d = last ? 0.55 : 0.16;
        // the first two fall like the red ones, the last one turns round and rises over the same span (relief)
        const hi = E4 - 12 + up;
        const lo = C4 - 24 + up;
        const [from, to] = last ? [lo, hi] : [hi, lo];
        tone(k, { f: hz(from), to: hz(to), type: "triangle", at, d, v: last ? 0.09 : 0.07 });
        tone(k, { f: hz(from + 7), to: hz(to + 7), type: "triangle", at, d, v: last ? 0.07 : 0.05 });
    });
};

/** the "no" of the game: one short blip (a falling note with a buzz under it) three times over, driven hard into a clipper; `up` raises it in semitones, `clash` adds a second voice that many semitones above (1 = a minor second) */
const denyBlips = (k: Kit, up: number, clash = 0) => {
    const drive = k.c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
        const x = (i / (curve.length - 1)) * 2 - 1;
        curve[i] = Math.max(-1, Math.min(1, x * 9)) * 0.8; // overdriven: nearly a square wave
    }
    drive.curve = curve;
    const after = k.c.createGain();
    after.gain.value = 0.45; // the clipped sound is much louder than the clean one: back to the same level
    drive.connect(after);
    after.connect(k.out);
    const d = { ...k, out: drive };
    [0, 0.17, 0.34].forEach(at => {
        tone(d, { f: hz(E4 - 12 + up), to: hz(C4 - 24 + up), type: "triangle", at, d: 0.13, v: 0.1 });
        tone(d, { f: hz(C4 - 12 + up), to: hz(C4 - 24 + up), type: "square", at, d: 0.12, v: 0.03 });
        if (clash) {
            // the same blip a semitone higher: the two notes rub against each other
            tone(d, { f: hz(E4 - 12 + up + clash), to: hz(C4 - 24 + up + clash), type: "triangle", at, d: 0.13, v: 0.1 });
        }
    });
};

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

/** the rings of the call to the engineer (s from the start) and how long each one rings: the sound and the card over the car (CallCard.tsx) */
// (the first ring comes a moment after the click: the card is seen first; a ring is long enough to be seen trembling, the quiet between two is clear)
export const ENGINEER_RINGS_S = [0.5, 2, 3.5];
export const ENGINEER_RING_S = 0.8;

/** the tune of the flying saucer: 18 notes, one every 85 ms, each an index into the 10 notes of the scale; the interface sets the tune before it plays the sound
 *  and moves the saucer on every note (null: a random one each time) */
export const UFO_NOTES = 18;
export const UFO_STEP = 0.085;
export const UFO_TUNE_SIZE = 10;
/** the pause between two tunes of the saucer (seconds): a third of a second (the user: a tune, a short pause, the tune again) */
export const UFO_PAUSE_S = 0.33;
let ufoTune: number[] | null = null;
export const setUfoTune = (tune: number[] | null) => {
    ufoTune = tune;
};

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

/**
 * A gain for an envelope, silent from the start. A new GainNode is at 1 until its first scheduled value, and a source started on the same
 * instant as that first value sometimes lets a sample or two through at full loudness: a click (measured: one "buy" in seven clicked at
 * -6 dBFS, one babbled line in ten). Every gain that an envelope opens is made with this one.
 */
const silentGain = (c: BaseAudioContext): GainNode => {
    const g = c.createGain();
    g.gain.value = 0;
    return g;
};

type ToneOpt = { f: number; to?: number; type?: OscillatorType; at?: number; a?: number; d: number; v: number };
/** the shortest attack of any sound (s): a sharper edge is heard as a click, like a speaker that crackles */
const MIN_ATTACK = 0.004;
/** the time (of the audio clock) at which the last note of the synthesized sound being started dies away: the catalog puts its lamp out then */
let synthEnd = 0;
const endsAt = (t: number) => {
    synthEnd = Math.max(synthEnd, t);
};
const toneOne = (k: Kit, o: ToneOpt) => {
    const t0 = k.t + (o.at || 0);
    const a = Math.max(MIN_ATTACK, o.a || 0.008);
    const osc = k.c.createOscillator();
    const g = silentGain(k.c);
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
    endsAt(t0 + a + o.d);
};

/** a steady sine (toneOne dies away over its length, this one stays level): it comes in and goes out over `a` (at least 20 ms, no click) */
const hold = (k: Kit, o: { f: number; at?: number; a?: number; d: number; v: number }) => {
    const t0 = k.t + (o.at || 0);
    const a = Math.max(0.02, o.a || 0);
    const v = o.v * ear(o.f);
    const osc = k.c.createOscillator();
    const g = silentGain(k.c);
    osc.type = "sine";
    osc.frequency.setValueAtTime(o.f, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(v, t0 + a);
    g.gain.setValueAtTime(v, t0 + o.d - a);
    g.gain.linearRampToValueAtTime(0, t0 + o.d);
    osc.connect(g);
    g.connect(k.out);
    osc.start(t0);
    osc.stop(t0 + o.d + 0.05);
    endsAt(t0 + o.d);
    osc.onended = () => {
        osc.disconnect();
        g.disconnect();
    };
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

/** a glint: bright bell notes that run up one after another (MIDI numbers), the last one rings on with its overtone */
const glint = (k: Kit, notes: number[]) => {
    notes.forEach((m, i) => {
        const last = i === notes.length - 1;
        tone(k, { f: hz(m), type: "sine", at: i * 0.07, d: last ? 0.55 : 0.14, v: 0.07 });
        tone(k, { f: hz(m + 12), type: "sine", at: i * 0.07, d: last ? 0.3 : 0.08, v: 0.025 });
    });
};

/** the chime of every message (neutral, good, bad are variations of it): soft bell notes one after another (MIDI numbers) */
const message = (k: Kit, notes: number[]) => {
    notes.forEach((m, i) => {
        const last = i === notes.length - 1;
        tone(k, { f: hz(m), type: "sine", at: i * 0.11, d: last ? 0.4 : 0.2, v: 0.08 });
        tone(k, { f: hz(m + 12), type: "sine", at: i * 0.11, d: last ? 0.2 : 0.1, v: 0.02 });
    });
};

type NoiseOpt = { f: number; to?: number; q?: number; type?: BiquadFilterType; at?: number; a?: number; d: number; v: number };
export const noise = (k: Kit, o: NoiseOpt) => {
    const t0 = k.t + (o.at || 0);
    const a = Math.max(MIN_ATTACK, o.a || 0.01);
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
    const g = silentGain(k.c);
    g.gain.setValueAtTime(0.0001, t0);
    // a low-pass band is all low sound, whatever its corner; a band or a high-pass is as high as its center
    g.gain.exponentialRampToValueAtTime(o.v * (o.type === "lowpass" ? 1 : ear(Math.max(o.f, o.to || 0))), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + o.d);
    src.connect(filt);
    filt.connect(g);
    g.connect(k.out);
    src.start(t0, Math.random());
    src.stop(t0 + a + o.d + 0.05);
    endsAt(t0 + a + o.d);
};

// ---- one key for all of it ----
// Every pitch of every sound is a note of C major (the beeps and bells use its pentatonic scale: C D E G A, which has no clash in it,
// whatever sounds together), and the elevator music is in C major too, so that the bell, the coins, the music and the alarm
// always sit well together. Pitches are written as MIDI note numbers (60 = middle C).
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const [C4, D4, E4, G4, A4] = [60, 62, 64, 67, 69];
const [C5, D5, E5, G5, A5] = [72, 74, 76, 79, 81];

// ---- the synthesized sounds --------------------------------------------------------------------------------------------------
/** how long the climb of a tapped plane lasts (s): the sound and the picture (AmbientLife) are as long */
export const PLANE_AWAY_S = 1.8;

// a room for a sound: the tail of a big space (a decaying noise, made once for every length), mixed under the dry sound
const irs: { [key: string]: AudioBuffer } = {};
const impulse = (c: BaseAudioContext, seconds: number): AudioBuffer | null => {
    const key = c.sampleRate + ":" + seconds;
    if (!irs[key]) {
        const len = Math.floor(c.sampleRate * seconds);
        if (!(len > 0)) {
            return null;
        }
        const b = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const d = b.getChannelData(ch);
            for (let i = 0; i < len; i++) {
                d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
            }
        }
        irs[key] = b;
    }
    return irs[key];
};
/** a kit whose sound also rings on in a large space for `seconds` (`wet`: how loud the tail is against the dry sound) */
const withReverb = (k: Kit, seconds: number, wet: number): Kit => {
    const ir = impulse(k.c, seconds);
    if (!ir || !(k.c as any).createConvolver) {
        return k;
    }
    const input = k.c.createGain();
    const conv = k.c.createConvolver();
    conv.buffer = ir;
    const tail = k.c.createGain();
    tail.gain.value = wet;
    input.connect(k.out);
    input.connect(conv);
    conv.connect(tail);
    tail.connect(k.out);
    window.setTimeout(() => {
        input.disconnect();
        conv.disconnect();
        tail.disconnect();
    }, (seconds + 4) * 1000);
    return { c: k.c, out: input, t: k.t };
};


// The doors, opening and closing: a hiss for as long as the leaves move, ending in the crack as they stop. How long they move is told
// by the director (doorsFor: the faster door operators open and close them quicker).
let doorSeconds = 1.2;
let doorStart = 0;
/** the next door sound: it begins `startIn` seconds from now (the leaves start to slide a little later) and lasts `seconds` (they stop then: the crack) */
export const doorsFor = (seconds: number, startIn = 0) => {
    doorSeconds = Math.max(0.15, Math.min(3, seconds));
    doorStart = Math.max(0, Math.min(2, startIn));
};
const doorsSound = (k: Kit, opening: boolean) => {
    const d = doorSeconds;
    const a = Math.min(0.12, d * 0.4);
    noise(k, { f: opening ? 500 : 900, to: opening ? 900 : 500, q: 0.9, at: doorStart, a, d: d - a, v: 0.03 });
    noise(k, { f: 1300, to: 450, q: 1.1, at: doorStart + d, d: 0.15, v: 0.07 }); // the crack: a short tail
    doorStart = 0; // the delay is for this one sound only (the catalog plays the doors without one)
};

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
        use: "The doors of a car open: a hiss of the leaves for as long as they move, and it ends in a crack.",
        gap: 0.15,
        play: k => doorsSound(k, true)
    },
    {
        id: "doorClose",
        name: "Doors close",
        use: "The doors of a car close: a hiss of the leaves for as long as they move, and it ends in a crack.",
        gap: 0.15,
        play: k => doorsSound(k, false)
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
            // a dispatch that goes up, an octave higher than before: a rising breath and three steps (C, G, C an octave higher)
            noise(k, { f: 1000, to: 2800, q: 1.2, d: 0.2, v: 0.05 });
            tone(k, { f: hz(C5), type: "triangle", d: 0.09, v: 0.1 });
            tone(k, { f: hz(G5), type: "triangle", at: 0.09, d: 0.1, v: 0.12 });
            tone(k, { f: hz(C5 + 12), type: "triangle", at: 0.18, d: 0.2, v: 0.14 });
            tone(k, { f: hz(C5), type: "square", at: 0.18, d: 0.1, v: 0.02 });
        }
    },
    {
        id: "deny",
        gain: 0.7,
        name: "Not now",
        use: "The player asks for the car while the skill is still recharging or in use.",
        group: "act",
        gap: 0.8,
        play: k => denyBlips(k, 0)
    },
    {
        id: "satLow",
        gain: 0.7,
        name: "Satisfaction low",
        use: "The satisfaction bar turns red: the same three blips as \"Not now\", two octaves higher, as a minor second (two notes a semitone apart).",
        group: "act",
        gap: 0.8,
        play: k => denyBlips(k, 24, 1)
    },
    {
        id: "satBack",
        gain: 0.85,
        name: "Satisfaction back",
        use: "The satisfaction bar climbs out of the red into the yellow: the blips of \"Satisfaction low\" on the same note, but soft and clean, the last one rising, and as a fifth instead of a minor second: the rub resolves into a calm chord.",
        group: "act",
        gap: 0.8,
        play: k => calmBlips(k, 24)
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
            // like the jump, turned over: one sine with a pitch bend up (C4 to C5), short
            tone(k, { f: hz(C4), to: hz(C5), type: "sine", a: 0.02, d: 0.22, v: 0.16 });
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
            // the exact reverse of "Pick up": one sine with a pitch bend down (C5 to C4), same length and level
            tone(k, { f: hz(C5), to: hz(C4), type: "sine", a: 0.02, d: 0.22, v: 0.16 });
        }
    },
    {
        id: "engineer",
        gain: 0.7,
        name: "Call the engineer",
        use: "The player calls the engineer to a broken car: the phone rings three times at his end.",
        group: "act",
        gap: 0.5,
        play: k => {
            // the ringing tone heard in the handset while the call goes through: 440 and 480 Hz together (they beat 40 times a second, the
            // trill of the ring), steady, three rings of ENGINEER_RING_S (0.8 s), half a second after the click and 1.5 s apart (4.3 s in all); nothing in the game waits for its end
            // (the green card over the car follows the same rings: CallCard.tsx)
            ENGINEER_RINGS_S.forEach(at => {
                hold(k, { f: 440, at, d: ENGINEER_RING_S, v: 0.1 });
                hold(k, { f: 480, at, d: ENGINEER_RING_S, v: 0.1 });
            });
        }
    },
    {
        id: "toggle",
        gain: 0.7,
        name: "Express stop on or off",
        use: "The player switches a stop of the express car on or off.",
        group: "act",
        gap: 0.12,
        play: k => {
            // a soft switch: a tiny click and two clean sine pips, a fourth apart (G5, C6), "tik-tok";
            // all above 700 Hz so a phone speaker plays it whole, no square wave or low note that would crackle there
            noise(k, { f: 1400, q: 2, d: 0.01, v: 0.06 });
            tone(k, { f: hz(79), type: "sine", a: 0.004, d: 0.05, v: 0.2 });
            tone(k, { f: hz(84), type: "sine", at: 0.065, a: 0.004, d: 0.09, v: 0.2 });
        }
    },
    // ---- the rest of the game: results, building, engineer, jump, window, guests, sky, interface ----
    // (all of them low and soft like the rest; the low notes carry their octaves for the phone speakers, see tone())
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
            // the glint of "You can afford it" and two higher notes after it: something NEW, not only something to buy
            glint(k, [84, 88, 91, 96, 100, 103]);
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
            glint(k, [84, 88, 91, 96]);
        }
    },
    {
        id: "jump",
        name: "Jump over the railing",
        use: "A guest jumps over the stair railing.",
        gap: 0.5,
        play: k => {
            // the whole flight (the jump lasts 0.9 s): one sine that falls from high to low, quick at first and slower as it comes down
            tone(k, { f: hz(C5), to: hz(C4 - 12), type: "sine", a: 0.05, d: 0.85, v: 0.16 });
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
        id: "balloonPop",
        name: "Balloon pops",
        use: "A tap on a balloon in the sky: it bursts. A sharp bang that rings on over the town (a long reverb).",
        gap: 0.15,
        play: k => {
            const r = withReverb(k, 2.6, 0.85);
            // the skin tears: a short bright crack, the air of it a little lower, and a soft thump under it
            noise(r, { f: 2600, type: "highpass", a: 0.002, d: 0.05, v: 0.55 });
            noise(r, { f: 1000, q: 0.7, a: 0.002, d: 0.11, v: 0.4 });
            tone(r, { f: 170, to: 60, a: 0.002, d: 0.1, v: 0.35 });
        }
    },
    {
        id: "planeAway",
        name: "Plane climbs away",
        use: "A tap on a plane in the sky: it lifts its nose and climbs away, the engines opening up and fading into the distance.",
        gap: 1,
        play: k => {
            const r = withReverb(k, 1.6, 0.4);
            const D = PLANE_AWAY_S;
            // the engines: a low buzz that swells and rises a little in pitch, then fades as the plane goes; the air rushing past on top of it
            tone(r, { f: hz(G4 - 24), to: hz(C4 - 12), type: "sawtooth", a: 0.35, d: D - 0.35, v: 0.05 });
            tone(r, { f: hz(G4 - 12), to: hz(C4), type: "triangle", a: 0.35, d: D - 0.35, v: 0.05 });
            noise(r, { f: 500, to: 1400, q: 0.9, a: 0.4, d: D - 0.4, v: 0.06 });
        }
    },
    {
        id: "ufoAway",
        name: "Saucer shoots off",
        use: "A tap on the flying saucer: it flashes every color, hangs still a moment and shoots up out of sight with a rising whoop.",
        gap: 1,
        play: k => {
            const r = withReverb(k, 1.4, 0.5);
            // a shimmer while it hangs (quick notes of its pentatonic scale), then one sine that sweeps up two octaves, wavering
            [C5, E5, G5, A5, G5, E5].forEach((n, i) => tone(r, { f: hz(n), type: "triangle", at: i * 0.1, a: 0.005, d: 0.08, v: 0.06 }));
            const c = k.c;
            const t0 = k.t + 0.7;
            const osc = c.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(hz(C4), t0);
            osc.frequency.exponentialRampToValueAtTime(hz(C4 + 24), t0 + 0.7);
            const lfo = c.createOscillator();
            lfo.frequency.value = 9;
            const depth = c.createGain();
            depth.gain.value = 18;
            lfo.connect(depth);
            depth.connect(osc.frequency);
            const g = silentGain(c);
            const v = 0.09 * ear(hz(C4 + 24));
            g.gain.setValueAtTime(0, t0);
            g.gain.linearRampToValueAtTime(v, t0 + 0.08);
            g.gain.linearRampToValueAtTime(v, t0 + 0.5);
            g.gain.linearRampToValueAtTime(0, t0 + 0.75);
            osc.connect(g);
            g.connect(r.out);
            osc.start(t0);
            lfo.start(t0);
            osc.stop(t0 + 0.8);
            lfo.stop(t0 + 0.8);
            endsAt(t0 + 0.75);
        }
    },
    {
        id: "windowOpen",
        name: "Window",
        use: "Somebody opens a window, and closes it again (the same creak).",
        gap: 1,
        play: k => {
            // the creak of a sash on dry hinges, the same going up and coming down: stick and slip, a few short rough squeaks that wander
            [0, 0.1, 0.19, 0.3, 0.38, 0.5].forEach((at, i) => {
                const f = [330, 370, 350, 400, 360, 340][i];
                tone(k, { f, to: f * (i % 2 ? 0.93 : 1.08), type: "sawtooth", at, d: 0.07, v: 0.045 });
            });
            noise(k, { f: 1200, q: 3, d: 0.6, v: 0.04 });
        }
    },
    {
        id: "ufo",
        gain: 0.8,
        name: "Flying saucer",
        use: "A flying saucer crosses the sky: it plays its tune again and again, with a third of a second of silence between two tunes.",
        gap: 0.2,
        play: k => {
            // a quick arpeggio of random pitches (notes of the pentatonic scale over two octaves, so it is always in the key): the alien computer
            // (the picture plays the same tune: the interface chooses it beforehand, UFO_TUNE_*, and the saucer lights up and hops with every note)
            const scale = [C4, D4, E4, G4, A4, C5, D5, E5, G5, A5];
            for (let n = 0; n < UFO_NOTES; n++) {
                const idx = ufoTune ? ufoTune[n] : Math.floor(Math.random() * scale.length);
                tone(k, { f: hz(scale[idx]), type: "triangle", at: n * UFO_STEP, a: 0.006, d: 0.07, v: 0.09 });
            }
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
        name: "Good message",
        use: "A good message: all clear, a purchase made, a calm line.",
        group: "ui",
        gap: 0.4,
        play: k => {
            message(k, [74, 81, 86]); // the message chime, with a third note up: it goes up and brightens
        }
    },
    {
        id: "bad",
        gain: 0.7,
        name: "Bad message",
        use: "A bad message: two cars down, a complaint.",
        group: "ui",
        gap: 0.4,
        play: k => {
            message(k, [81, 74, 67]); // the same chime turned over: it falls and darkens
        }
    },
    {
        id: "surge",
        gain: 0.7,
        name: "Message",
        use: "A little surprise or news that is neither good nor bad.",
        group: "ui",
        gap: 0.4,
        play: k => {
            message(k, [74, 81]); // the message chime: two soft bell notes, a fifth apart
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
        id: "powerCut",
        name: "Power cut",
        use: "The power goes out: the breaker slams, the machinery winds down for three seconds, the cars stop.",
        gap: 1,
        play: k => {
            // the breaker slams: a heavy clunk with a crack on top and two relays that clatter after it
            noise(k, { f: 380, type: "lowpass", a: 0.004, d: 0.18, v: 0.45 });
            noise(k, { f: 2600, type: "highpass", a: 0.003, d: 0.05, v: 0.2 });
            tone(k, { f: 95, to: 38, a: 0.004, d: 0.45, v: 0.45 });
            [0.09, 0.2, 0.34].forEach(at => noise(k, { f: 2200, q: 1.5, at, a: 0.003, d: 0.025, v: 0.14 }));
            // everything winds down: the whine of the drives falls through the whole range, the motors and fans spin down under it
            tone(k, { f: 620, to: 36, type: "sawtooth", at: 0.1, a: 0.05, d: 2.9, v: 0.1 });
            tone(k, { f: 310, to: 30, type: "square", at: 0.15, a: 0.05, d: 2.7, v: 0.04 });
            tone(k, { f: 130, to: 40, at: 0.2, a: 0.05, d: 3.1, v: 0.25 });
            noise(k, { f: 1400, to: 140, q: 0.9, at: 0.1, a: 0.05, d: 2.6, v: 0.1 });
            noise(k, { f: 260, type: "lowpass", at: 0.2, a: 0.1, d: 2.8, v: 0.15 });
            // the last thump of the dead car settling in its shaft
            tone(k, { f: 62, to: 28, at: 3.0, a: 0.01, d: 0.7, v: 0.3 });
        }
    },
    {
        id: "powerOn",
        name: "Power is back",
        use: "The power comes back: a rising whine, flickers, the breaker slams in and a bell rings.",
        gap: 1,
        play: k => {
            // the drives spin up (the cut backwards, but not an exact mirror), the lamps flicker as they strike, the breaker slams in
            tone(k, { f: 40, to: 560, type: "sawtooth", a: 1.9, d: 0.35, v: 0.09 });
            tone(k, { f: 38, to: 130, a: 1.9, d: 0.4, v: 0.25 });
            noise(k, { f: 140, to: 1300, q: 0.9, a: 1.9, d: 0.3, v: 0.09 });
            noise(k, { f: 260, type: "lowpass", a: 1.6, d: 0.6, v: 0.15 });
            // flickering fluorescent tubes: short bursts of buzz and tick
            [1.0, 1.22, 1.34, 1.62, 1.72].forEach(at => {
                noise(k, { f: 3200, type: "highpass", at, a: 0.003, d: 0.04, v: 0.16 });
                tone(k, { f: 100, type: "square", at, a: 0.004, d: 0.06, v: 0.08 });
            });
            noise(k, { f: 380, type: "lowpass", at: 2.1, a: 0.004, d: 0.18, v: 0.45 });
            noise(k, { f: 2600, type: "highpass", at: 2.1, a: 0.003, d: 0.05, v: 0.2 });
            tone(k, { f: 95, to: 50, at: 2.1, a: 0.004, d: 0.4, v: 0.4 });
            // all is well again: the hum of the building settles and a bell rings twice
            tone(k, { f: 120, at: 2.15, a: 0.05, d: 1.5, v: 0.18 });
            tone(k, { f: hz(E5 - 12), at: 2.3, d: 1.5, v: 0.22 });
            tone(k, { f: hz(A5 - 12), at: 2.62, d: 1.4, v: 0.2 });
        }
    },
    {
        id: "scream",
        name: "Scream",
        use: "A rider shut in a dead car screams (several of them, one after another, and again now and then while the power is out). A different voice every time.",
        gap: 0.25,
        // only 20% louder than the talk of the people (their syllables peak at about 0.13, the scream at 0.5 x 0.85 before this: about 3.5 times
        // as loud): 0.5 x 0.85 x 0.33 = 0.14 = 1.2 x 0.13 x 0.88 (the scream's formant filters pass a little more than the voices')
        // then 30% quieter on request: 0.33 x 0.7 = 0.23
        gain: 0.23,
        play: k => {
            // a scream: a rough, buzzing voice that throws itself up, holds a shaking "aaah" and tears away; formants of an open mouth
            const { c, out } = k;
            const hi = Math.random() < 0.55; // a woman or a child, or a man
            const f0 = hi ? 540 + Math.random() * 200 : 280 + Math.random() * 90;
            const len = 1.1 + Math.random() * 0.6;
            const osc = c.createOscillator();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(f0 * 0.75, k.t);
            osc.frequency.exponentialRampToValueAtTime(f0 * 1.55, k.t + 0.14);
            osc.frequency.linearRampToValueAtTime(f0 * 1.4, k.t + len * 0.6);
            osc.frequency.exponentialRampToValueAtTime(f0 * 0.85, k.t + len);
            // the voice shakes: a quick vibrato
            const lfo = c.createOscillator();
            const depth = c.createGain();
            lfo.frequency.value = 6 + Math.random() * 2;
            depth.gain.value = f0 * 0.05;
            lfo.connect(depth);
            depth.connect(osc.frequency);
            const env = silentGain(c);
            env.gain.setValueAtTime(0.0001, k.t);
            env.gain.exponentialRampToValueAtTime(0.5, k.t + 0.05);
            env.gain.setValueAtTime(0.5, k.t + len * 0.65);
            env.gain.exponentialRampToValueAtTime(0.0001, k.t + len);
            env.connect(out);
            [[800, 4, 1], [1250, 5, 0.6], [2800, 6, 0.25]].forEach(([f, q, v]) => {
                const bp = c.createBiquadFilter();
                bp.type = "bandpass";
                bp.frequency.value = f * (hi ? 1.1 : 0.95);
                bp.Q.value = q;
                const gv = c.createGain();
                gv.gain.value = v;
                osc.connect(bp);
                bp.connect(gv);
                gv.connect(env);
            });
            osc.start(k.t);
            lfo.start(k.t);
            osc.stop(k.t + len + 0.05);
            lfo.stop(k.t + len + 0.05);
            endsAt(k.t + len);
            // the rasp of the throat
            noise(k, { f: 2400, q: 0.8, a: 0.05, d: len - 0.1, v: 0.05 });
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
    },
    // the new scenes (SCENES_PLAN.md): stand-ins until the recordings come
    {
        id: "drill",
        name: "Drill behind the wall (stand-in)",
        use: "The neighbor drills behind the wall of a lobby: one burst. A recorded drill is wanted, this is only a stand-in.",
        gap: 0.8,
        gain: 0.45,
        play: k => {
            // a buzzing motor that winds up and down, muffled by the wall, with the grit of the bit in the brick
            tone(k, { f: 118, to: 150, type: "sawtooth", a: 0.08, d: 1.1, v: 0.035 });
            tone(k, { f: 236, to: 300, type: "square", a: 0.08, d: 1.1, v: 0.012 });
            noise(k, { f: 900, q: 1.4, a: 0.1, d: 1.0, v: 0.05 });
        }
    },
    {
        id: "drip",
        name: "Drip",
        use: "A drop from the leaking ceiling falls into the puddle or the plumber's bucket.",
        gap: 0.5,
        gain: 0.5,
        play: k => {
            tone(k, { f: 900, to: 1800, d: 0.07, v: 0.05 });
            tone(k, { f: 1400, to: 700, at: 0.05, d: 0.09, v: 0.025 });
        }
    },
    {
        id: "meow",
        name: "Meow (stand-in)",
        use: "The lost cat (a click on it, its run through a lobby). A recorded meow is wanted, this is only a stand-in.",
        gap: 0.8,
        gain: 0.5,
        play: k => {
            // a rising then falling glide with a nasal edge
            tone(k, { f: hz(A4), to: hz(A4 + 7), type: "triangle", a: 0.05, d: 0.22, v: 0.06 });
            tone(k, { f: hz(A4 + 7), to: hz(A4 - 3), type: "triangle", at: 0.2, d: 0.3, v: 0.06 });
            tone(k, { f: hz(A4 + 12), to: hz(A4 + 9), type: "square", at: 0.05, d: 0.4, v: 0.008 });
        }
    },
    {
        id: "catangry",
        name: "Angry cat (stand-in)",
        use: "The lost cat dashes through a lobby, out of the car: a hiss and a growl (public/sounds/catangry.mp3 replaces this).",
        gap: 1.5,
        gain: 0.5,
        play: k => {
            noise(k, { f: 3200, q: 0.8, a: 0.03, d: 0.5, v: 0.05 });
            tone(k, { f: 180, to: 140, type: "sawtooth", at: 0.1, d: 0.5, v: 0.01 });
        }
    },
    {
        id: "purr",
        name: "Purr (stand-in)",
        use: "The cat in the lady's arms purrs now and then (public/sounds/purr.mp3 replaces this).",
        gap: 2,
        gain: 0.5,
        play: k => {
            for (let i = 0; i < 10; i++) {
                noise(k, { f: 160, q: 1.5, at: i * 0.11, a: 0.03, d: 0.08, v: 0.05 });
            }
        }
    },
    {
        id: "snore",
        name: "Snore (stand-in)",
        use: "The sleepwalker snores softly now and then while he is asleep (public/sounds/snore.mp3 replaces this; it is cut after a few seconds).",
        gap: 3,
        gain: 0.57, // 20% louder than at first, then 35% more (the user)
        play: k => {
            noise(k, { f: 380, q: 2, a: 0.4, d: 0.9, v: 0.03, type: "bandpass" });
            noise(k, { f: 900, q: 1, at: 1.4, a: 0.3, d: 0.6, v: 0.015 });
        }
    },
    {
        id: "freewheel",
        name: "Freewheel ticking",
        use: "The cyclist walks his bike over a floor (not on the stairs, not in the car): the rear hub ticks like a cricket, fast and high, with a little room echo.",
        gap: 0.2,
        gain: 0.45,
        play: k => {
            // the pawls of the hub: short high clicks, evenly about 14 a second, each with a quiet echo off the lobby walls
            for (let i = 0; i < 13; i++) {
                const at = i * 0.071;
                noise(k, { f: 5200, q: 3, at, a: 0.001, d: 0.022, v: 0.3 });
                tone(k, { f: 3900, type: "square", at, a: 0.001, d: 0.015, v: 0.025 });
                noise(k, { f: 5200, q: 3, at: at + 0.04, a: 0.002, d: 0.03, v: 0.07 });
            }
        }
    },
    {
        id: "bell",
        name: "Bicycle bell",
        use: "A click on the cyclist (his thank you): the bell on his handlebar (public/sounds/bell.mp3; this synthesis only if the recording cannot be loaded).",
        gap: 0.5,
        gain: 0.5,
        play: k => {
            [0, 0.18].forEach(at => {
                tone(k, { f: 2350, at, d: 0.35, v: 0.035 });
                tone(k, { f: 3160, at, d: 0.25, v: 0.02 });
            });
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
    { id: "music", name: "Elevator music", what: "Soft lounge / bossa muzak, no drums that stand out, a bit tinny like a ceiling speaker.", length: "40-90 s", loop: true, where: "Plays while the Elevator music upgrade is bought (replaces the synthesized muzak).", wired: true },
    { id: "hum", name: "Shaft and motor hum", what: "A low steady motor hum with a little cable whine, as heard standing in a lobby.", length: "4-8 s", loop: true, where: "Under everything while any car moves (louder with more cars moving).", wired: true },
    { id: "crowd", name: "Lobby murmur", what: "Quiet crowd in a hall: low talk, a cough, shoes. No readable words.", length: "15-30 s", loop: true, where: "Gets louder as more people wait for cars.", wired: true },
    { id: "ding", name: "Real arrival bell", what: "A single soft elevator bell, a little reverb. Replaces the synthesized one.", length: "0.8-1.5 s", loop: false, where: "A car arrives at a floor.", wired: true },
    { id: "doorOpen", name: "Real doors opening", what: "Metal sliding doors with a gentle clunk at the start.", length: "0.6-1 s", loop: false, where: "Doors of a car open.", wired: true },
    { id: "repair", name: "Repair", what: "The engineer repairing an elevator: metal tools at work.", length: "5 s", loop: false, where: "The engineer works at a broken car.", wired: true },
    { id: "windowClose", name: "Window closes", what: "A sash window sliding shut.", length: "1-2 s", loop: false, where: "Somebody closes the lobby window (its end falls on the end of the animation).", wired: true },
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
    { id: "whistle", name: "Whistling a tune", what: "Somebody whistling a quiet melody (a long recording: a piece of it is played).", length: "10 s or more", loop: false, where: "The cleaner and the railing painter whistle the whole recording, a pause of 15 s, again, all the time they are in the building (the ride down too). Pursed lips.", wired: true },
    { id: "bulb1", name: "Lamp burns out: the fizz", what: "The bulb fizzing and burning out.", length: "2-3 s", loop: false, where: "The lamp that burns out in a lobby: played first.", wired: true },
    { id: "bulb2", name: "Lamp burns out: the glass", what: "The glass cracking.", length: "1-2 s", loop: false, where: "Right after the fizz.", wired: true },
    { id: "plant", name: "Watering", what: "Water poured from a can onto a plant.", length: "2-3 s", loop: false, where: "The gardener waters a plant.", wired: true },
    { id: "plug", name: "Plug in", what: "A plug pushed into a wall outlet, a little electric click.", length: "0.5-1 s", loop: false, where: "A guest plugs the phone charger into the wall outlet.", wired: true },
    { id: "charge", name: "Charging", what: "A soft electric hum, the phone charging.", length: "2-3 s", loop: false, where: "While the guest charges the phone.", wired: true },
    { id: "bird", name: "Birds", what: "Birdsong and chirps (this one recording is used for a bird and for a flock).", length: "2-8 s", loop: false, where: "A bird or a flock crosses the sky.", wired: true },
    { id: "scream", name: "Scream", what: "A frightened scream of a person shut in an elevator: short, a few different voices if possible.", length: "1-2 s", loop: false, where: "Power cut: the riders stuck in the dead cars scream, one after another.", wired: true },
    { id: "yawn", name: "Yawn", what: "A long sleepy yawn.", length: "1-2 s", loop: false, where: "Only here, in the catalog. The game plays the yawns in two parts (public/sounds/yawn1a.mp3 the breath in, yawn1b.mp3 the breath out, yawn2a, yawn2b...): see playYawn.", wired: true },
    // the new scenes (SCENES_PLAN.md): a recording replaces the stand-in of the same id
    { id: "drill", name: "Drill behind a wall", what: "A power drill heard through a brick wall: one burst that winds up and stops.", length: "1-2 s", loop: false, where: "The drilling neighbor: once a burst, cut at its end (public/sounds/drill.mp3).", wired: true },
    { id: "meow", name: "Meow", what: "One cat's meow, short and a little plaintive.", length: "0.5-1 s", loop: false, where: "The lost cat (stand-in synthesized).", wired: true },
    { id: "snore", name: "Soft snore", what: "A quiet sleepy snore or mumble.", length: "1-2 s", loop: false, where: "The whole snore: the sounds tab of the catalog (public/sounds/snore.mp3). In the game the four parts below.", wired: true },
    { id: "snore1a", name: "Snore: breath in 1", what: "The first breath in of the snore.", length: "about 3.6 s", loop: false, where: "The sleepwalker standing asleep: he leans back while it sounds.", wired: true },
    { id: "snore1b", name: "Snore: breath out 1", what: "The first breath out.", length: "about 2.9 s", loop: false, where: "The sleepwalker: he comes back upright while it sounds.", wired: true },
    { id: "snore2a", name: "Snore: breath in 2", what: "The second breath in.", length: "about 3 s", loop: false, where: "The sleepwalker: he leans back.", wired: true },
    { id: "snore2b", name: "Snore: breath out 2", what: "The second breath out; then breath in 1 again.", length: "about 2.1 s", loop: false, where: "The sleepwalker: he comes back upright.", wired: true },
    { id: "wrench", name: "Wrench on a pipe", what: "A few clanks of a wrench on a metal pipe, behind a ceiling.", length: "1-2 s", loop: false, where: "The plumber at work upstairs (not wired yet).", wired: false }
];

// ---- the engine --------------------------------------------------------------------------------------------------------------

const MUTE_KEY = "lift-sound-muted";
const VOL_KEY = "lift-sound-volume";
const EXTS = ["mp3", "ogg", "wav"];
/** the one knob for the loudness of the whole game: everything goes into the master bus, which is this loud
 *  (1.5: every sound is half as loud again as it was; and +1.2 dB, which the old limiter added to everything by itself, kept so that the
 *  game is as loud as it was). The volume slider goes from silence to full after the bus (see MASTER). */
const MASTER_TRIM = 1.5 * Math.pow(10, 1.2 / 20);

/**
 * The master section, between the master bus (where every sound goes in) and the speakers:
 *   bus -> compressor -> its makeup taken back -> limiter -> its makeup taken back -> the player's volume -> speakers.
 * It works before the volume, so it does the same at any volume. Measured on the master bus of the real game (desktop 4 min, phone 3.5 min):
 * 99.9% of the time the loudest sample is under -16 dBFS, and the voices peak at -12..-16. So:
 * - the compressor starts at -12 dBFS, softly (a knee of 6 dB) and 4:1: the game as it is goes through untouched, what stands out above
 *   it (a heavy slam, many sounds at once) is brought down. It lets the attack of a sound through for 4 ms, and lets go over 250 ms, so it
 *   does not pump the weather or the music.
 * - the limiter at -2 dBFS, 20:1 and quick (1 ms), is the last safety: nothing reaches the top of the speaker and crackles.
 * A DynamicsCompressorNode raises everything by a makeup gain of its own (makeupDb), which would make the whole game louder: it is taken
 * back after each of them, so that a sound under the threshold leaves exactly as loud as it came in.
 */
export const MASTER = {
    comp: { threshold: -12, knee: 6, ratio: 4, attack: 0.004, release: 0.25 },
    limit: { threshold: -2, knee: 0, ratio: 20, attack: 0.001, release: 0.06 }
};

/**
 * The makeup gain (dB) that a DynamicsCompressorNode adds to everything, as the Web Audio spec computes it ("computing the makeup
 * gain": the gain of its curve at full scale, inverted, to the power 0.6). Chrome measured: -3/3/20 +1.2 dB, -12/6/4 +4.25 dB,
 * -2/0/20 +1.14 dB, the defaults -24/30/12 +3.66 dB; this function gives the same to 0.01 dB (sound.test.ts).
 */
export const makeupDb = (threshold: number, knee: number, ratio: number): number => {
    const db = (x: number) => 20 * Math.log10(x);
    const lin = (d: number) => Math.pow(10, d / 20);
    const lt = lin(threshold);
    const kneeCurve = (x: number, k: number) => (x < lt ? x : lt + (1 - Math.exp(-k * (x - lt))) / k);
    const slopeAt = (x: number, k: number) => (x < lt ? 1 : (db(kneeCurve(x * 1.001, k)) - db(kneeCurve(x, k))) / (db(x * 1.001) - db(x)));
    // the knee is the curve whose slope at its end is 1 / ratio (the same search as the browsers)
    const kneeEnd = lin(threshold + knee);
    let minK = 0.1;
    let maxK = 10000;
    let k = 5;
    for (let i = 0; i < 15; i++) {
        if (slopeAt(kneeEnd, k) < 1 / ratio) {
            maxK = k;
        } else {
            minK = k;
        }
        k = Math.sqrt(minK * maxK);
    }
    const kneeEndOut = db(kneeCurve(kneeEnd, k));
    const full = 1 < kneeEnd ? db(kneeCurve(1, k)) : kneeEndOut + (0 - db(kneeEnd)) / ratio;
    return 0.6 * -full;
};

const store = (): Storage | null => {
    try {
        return window.localStorage;
    } catch (e) {
        return null;
    }
};

let ctx: AudioContext | null = null;
/** the master bus: every sound goes in here (see MASTER) */
let master: GainNode | null = null;
/** the player's volume and the mute, after the master section */
let fader: GainNode | null = null;
let asleep = false; // the tower has gone to sleep (Bedtime): everything is silent until wakeSounds()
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
// The lamp burning out is placed on the clock of its picture (deadLamp in FloorStyled: the 30 s of the scene, the last white flash and the burst of the glass
// at 7.5% = 2.25 s): the fizz (about a second long) is started so that it ends as that flash begins, and the glass cracks on the flash itself.
const CHAIN_AT: { [id: string]: number[] } = { bulb: [1.15, 2.25] };
// the recording of the glass is short and thin (and the sounds of the game are kept quiet in the highs): it gets a boost and a synthesized shatter on top
const PART_GAIN: { [id: string]: number } = { bulb2: 2.4 };
/** the glass of a bulb bursting `after` seconds from now: a sharp crack and a few little pieces falling after it (together with the recording, which is thin) */
const glassBurst = (c: AudioContext, after: number) => {
    if (!master) {
        return;
    }
    const out = c.createGain();
    out.gain.value = 1.6;
    out.connect(master);
    const k: Kit = { c, out, t: c.currentTime + after };
    noise(k, { f: 5200, q: 0.7, d: 0.06, v: 0.22 });
    noise({ ...k, t: k.t + 0.015 }, { f: 2600, q: 0.9, d: 0.09, v: 0.16 });
    [0.07, 0.12, 0.19, 0.27, 0.36].forEach((dt, i) => tone(k, { f: 3400 + ((i * 1237) % 2300), type: "triangle", at: dt, d: 0.05, v: 0.12 }));
    window.setTimeout(() => out.disconnect(), (after + 1) * 1000);
};
export const hasSample = (id: string) => (CHAINS[id] ? CHAINS[id].every(p => !!samples[p]) : !!samples[id]);
export const sampleCount = () => Object.keys(samples).length;

const apply = () => {
    if (fader && ctx) {
        fader.gain.setTargetAtTime(muted || asleep ? 0 : volume, ctx.currentTime, 0.03);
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
        master.gain.value = MASTER_TRIM;
        fader = ctx.createGain();
        fader.gain.value = muted || asleep ? 0 : volume;
        // the master section (see MASTER); a browser without a compressor plays the bus as it is
        let last: AudioNode = master;
        if (typeof ctx.createDynamicsCompressor === "function") {
            [MASTER.comp, MASTER.limit].forEach(o => {
                const dc = ctx!.createDynamicsCompressor();
                dc.threshold.value = o.threshold;
                dc.knee.value = o.knee;
                dc.ratio.value = o.ratio;
                dc.attack.value = o.attack;
                dc.release.value = o.release;
                const back = ctx!.createGain();
                back.gain.value = Math.pow(10, -makeupDb(o.threshold, o.knee, o.ratio) / 20);
                last.connect(dc);
                dc.connect(back);
                last = back;
            });
        }
        last.connect(fader);
        fader.connect(ctx.destination);
    }
    return ctx;
};

const running = (): AudioContext | null => {
    const c = ensure();
    return c && c.state === "running" ? c : null;
};
/** how long a sound takes from being started to being heard (s): the buffers of the sound card; a picture that goes with a sound waits this long */
export const audioLag = (): number => {
    const c = ctx as (AudioContext & { outputLatency?: number }) | null;
    return c ? Math.min(0.5, (c.outputLatency || 0) + (c.baseLatency || 0)) : 0;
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
// octave of its spectral center above 500 Hz, down to -9 dB). Samples are levelled to the same targets when they load (levelOf); the
// synthesized sounds carry a fixed correction in dB (SYNTH_FIX, from the same measurement). Unknown ids get LEVEL_DEFAULT.
// Measured again on the master bus (Chrome, loudness as the ear weighs it, 2026-12-26): powerCut, powerOn, deny and toggle had drifted far
// above their targets (by 8, 5, 7 and 7 dB: the breaker slam peaked over the top of the speaker), and were brought back to them.
// balloonPop (new in 1.21.0) measured the same way, then made twice as loud on the user's word (+6 dB: -1.2, target -24; its peak stays under the limiter).
// planeAway and ufoAway (1.22.0): -2.7 and -1.2 dB to theirs (the saucer shooting off as loud as its flight).
// The scream a quarter quieter (x 0.75, -2.5 dB), as the player asked: alone in the catalog it stood out.
// The window (opening and closing, the recordings and the synthesis alike) half as loud again (+3.5 dB), as the player asked.
const LEVEL_DEFAULT = -38;
const LEVEL_TARGET: { [id: string]: number } = {repair: -30, windowOpen: -34.5, windowClose: -34.5, powerCut: -26, powerOn: -27, scream: -30, alarm: -36.2, grow: -32, newItem: -33, ufo: -34, balloon: -34, dawn: -33, dusk: -33, bulb1: -31, bulb2: -37.2, plant: -36, dizzy: -33, face: -34, engineer: -34, surge: -36, sneeze: -35, gas: -35, bark: -36, jump: -36, pickOk: -38, start: -36, pause: -40, shopOpen: -40, shopClose: -40, send: -40, deny: -40, cheer: -40, drop: -38, afford: -40, good: -38, bad: -36, buy: -38, lift: -40, plug: -38, charge: -40, bat: -42, ding: -42, doorOpen: -42, doorClose: -43, coin: -42, tap: -46, toggle: -44, greet: -40, laugh: -38.3, yawn: -40, whistle: -43, bird: -44, balloonPop: -24, planeAway: -36, ufoAway: -34};
const SYNTH_FIX: { [id: string]: number } = {ding: -9, doorOpen: 6, doorClose: 6, coin: -3, buy: -3, deny: -9.3, cheer: 1, lift: 0, drop: 0, toggle: -0.9, engineer: -6, grow: 4, newItem: 4, afford: -2, jump: -4, dizzy: 2, balloon: 2, windowOpen: 18.5, ufo: 4, bat: -9, shopOpen: 24, shopClose: 19, good: -2, bad: -2, surge: 5, face: 14, alarm: 4.8, powerCut: -5.3, powerOn: -2.3, scream: -3.9, sneeze: 8, balloonPop: -1.2, planeAway: -2.7, ufoAway: -1.2, drill: 12};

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
    // the center of its spectrum, from the loudest stretch (a plain DFT over 512 points of a coarse grid is enough)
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
    const center = sw ? sf / sw : 0;
    const goal = (LEVEL_TARGET[id] !== undefined ? LEVEL_TARGET[id] : LEVEL_DEFAULT) - Math.min(9, 3 * Math.max(0, Math.log2(Math.max(center, 500) / 500)));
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
        try {
            // the yawns are as many as there are files: they are found by the list
            const all: { files?: string[] } = await (await fetch(base() + "index.json")).json();
            await Promise.all((all.files || []).filter(f => /^yawn\d/.test(f)).map(f => loadOne(c, f.replace(/\.[^.]+$/, ""), f)));
        } catch (e) {
            // no list
        }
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
    // not only "suspended": iOS calls a context taken away by a phone call or another app "interrupted"
    if (c && c.state !== "running" && c.state !== "closed") {
        const p = c.resume();
        if (p && p.catch) {
            p.catch(() => undefined); // not allowed yet: the next event tries again
        }
    }
    loadSamples();
};
if (typeof window !== "undefined") {
    // a finger coming down does not count for the browser as the player touching the page (it may be the start of a scroll): a phone lets the
    // sound start only when the finger is lifted (pointerup, touchend, click). Caught on the way down the tree, so that nothing can stop it
    ["pointerdown", "pointerup", "touchstart", "touchend", "click", "keydown"].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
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
        leads.set(buf, Math.min(v, 4));
    }
    return Math.min(v, 4);
};

/** seconds from the start of a sample to where its sound has really died away (the file may go on in silence: a recording of a bulb
 * is 6 s long, and the sound is gone after 3) */
const tails = new Map<AudioBuffer, number>();
const tailOf = (buf: AudioBuffer): number => {
    let v = tails.get(buf);
    if (v === undefined) {
        v = buf.duration;
        const d = buf.getChannelData(0);
        for (let i = d.length - 1; i >= 0; i--) {
            if (Math.abs(d[i]) > 0.01) {
                v = Math.min(buf.duration, i / buf.sampleRate + 0.03);
                break;
            }
        }
        tails.set(buf, v);
    }
    return v;
};

/** seconds from the start of a recorded sample (without its silence) to its loudest part: a sound that builds up, like a sneeze, is started this much earlier (0 when there is no sample) */
// the moment of the sample that is "the thing itself" (seconds in the file, read off the waveform): the sneeze begins at 1.85 s, where the
// breath in ends and the "choo" breaks out; that is the moment that falls on the change of the face
const HIT_AT: { [id: string]: number } = { sneeze: 1.85 };
export const sampleLead = (id: string): number => {
    const buf = samples[id];
    if (!buf) {
        return 0;
    }
    if (HIT_AT[id] !== undefined) {
        return Math.min(1.5, Math.max(0, HIT_AT[id] - leadOf(buf)));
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

/** recordings that begin with their sound at once (the glass cracking of the bulb starts with a quiet crack that the silence detector would cut away) */
const FROM_START: { [id: string]: boolean } = { bulb2: true };
/** where in the stereo picture the sound being started now sits: -1 left ... 1 right (0: centre, the cars and the building as a whole) */
let curPan = 0;
const sink = (c: AudioContext): AudioNode => {
    if (!curPan || !(c as any).createStereoPanner) {
        return master!;
    }
    const sp = (c as any).createStereoPanner() as StereoPannerNode;
    sp.pan.value = curPan;
    sp.connect(master!);
    return sp;
};
/**
 * Stop what a gain is doing and keep it where it is now, so that a new ramp starts from there. cancelScheduledValues alone throws away the
 * ramp under way and the gain jumps (a click); cancelAndHoldAtTime keeps the value, and where a browser has not got it (Firefox) the value
 * read now is set again.
 */
const holdAt = (p: AudioParam, t: number) => {
    const q = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
    if (typeof q.cancelAndHoldAtTime === "function") {
        q.cancelAndHoldAtTime(t);
        return;
    }
    const v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
};
const playBuffer = (c: AudioContext, buf: AudioBuffer, vol: number, loop = false, after = 0, fromStart = false) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    const g = silentGain(c);
    // a recording is started a little in (after its silence), mid-wave: it comes in over a few ms, not with a click
    const t = after ? c.currentTime + after : c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + MIN_ATTACK);
    src.connect(g);
    g.connect(sink(c));
    src.start(t, loop || fromStart ? 0 : leadOf(buf));
    return { src, g };
};

// recordings that are not sounds of the game (the easter egg's lines): loaded on demand, played as they are
const clips: { [url: string]: Promise<AudioBuffer | null> } = {};
export const loadClip = (url: string): Promise<AudioBuffer | null> => {
    const c = ensure();
    if (!c) {
        return Promise.resolve(null);
    }
    return (
        clips[url] ||
        (clips[url] = fetch(url)
            .then(r => r.arrayBuffer())
            .then(data => decode(c, data))
            .catch(() => {
                delete clips[url];
                return null;
            }))
    );
};
// how loud its loudest 0.3 s is heard (dB, as LEVEL_TARGET): as loud as the voices of the game plus 10% (+0.8 dB), as the player asked. Measured through
// the whole master section: a Polish babble (the median of 60 lines) -36.0 dB at the speakers, each of these recordings -35.2
const CLIP_LOUD = -32;
const clipGain = (b: AudioBuffer): number => {
    const d = b.getChannelData(0);
    const w = Math.max(1, Math.round(b.sampleRate * 0.3));
    let best = 0;
    for (let s0 = 0; s0 < d.length; s0 += Math.round(w / 3)) {
        const end = Math.min(d.length, s0 + w);
        let e = 0;
        for (let i = s0; i < end; i++) {
            e += d[i] * d[i];
        }
        best = Math.max(best, Math.sqrt(e / w));
    }
    return best ? Math.min(1, Math.pow(10, CLIP_LOUD / 20) / best) : 1;
};
/** plays a recording from `offset` seconds in, levelled (CLIP_LOUD); returns what stops it */
export const playClip = (url: string, offset = 0): (() => void) => {
    let src: AudioBufferSourceNode | null = null;
    let stopped = false;
    const asked = Date.now();
    loadClip(url).then(buf => {
        const c = running();
        const from = offset + (Date.now() - asked) / 1000;
        if (stopped || !buf || !c || !master || from >= buf.duration) {
            return;
        }
        src = c.createBufferSource();
        src.buffer = buf;
        const g = c.createGain();
        g.gain.value = clipGain(buf);
        src.connect(g);
        g.connect(master);
        src.start(0, from);
    });
    return () => {
        stopped = true;
        if (src) {
            src.stop();
        }
    };
};

/** how long the recorded sample of a sound really sounds, in seconds (without the silence before and after it); 0 without a sample */
export const soundLength = (id: string): number => {
    const b = samples[id];
    return b ? Math.max(0, tailOf(b) - leadOf(b)) : 0;
};

/** how long the synthesized "power is back" sound lasts (its bell dies away at about 4 s): the power comes back at its end (FuseBox.tsx; the bot
 * of longstudy.ts waits for it too) */
export const POWER_ON_MS = 4000;
/** how long the "power is back" sound lasts, ms: the recording if there is one, else the synthesis */
export const powerOnMs = (): number => Math.round(soundLength("powerOn") * 1000) || POWER_ON_MS;

/** play a sound (a recorded sample if there is one, else the synthesis); it does nothing until the player has touched the page */
// a sample that is still too loud after levelling gets its own trim
const SAMPLE_TRIM: { [id: string]: number } = {
    // the sleepwalker's snore in four parts (in, out, in, out), as loud as the whole snore ("snore", gain 0.57)
    snore1a: 0.57,
    snore1b: 0.57,
    snore2a: 0.57,
    snore2b: 0.57,
    // the drill behind the wall: four times its levelled volume (the user: twice as loud, and then twice as loud again)
    drill: 4,
    // the whistling of the cleaner and the painter (the user: 15% quieter)
    whistle: 0.85
};
/** the music that leaks from the headphones of the music lover: a kick and a hat, muffled by a filter (that is how music sounds out of somebody
 * else's headphones), `delay` seconds from now so that they fall on the nods of the head */
export const headBeat = (kind: "kick" | "clap" | "hat", delay = 0) => {
    const c = running();
    const st = stage();
    if (!c || !master || !st) {
        return;
    }
    // each has its own filter: the kick is shut in more (only the thump gets through), the hat is left open (its air and its sizzle)
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = kind === "kick" ? 380 : kind === "clap" ? 3200 : 7000;
    lp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = kind === "kick" ? 2 : kind === "clap" ? 1.5 : 1.4;
    lp.connect(g);
    g.connect(master);
    const k: Kit = { c, out: lp, t: c.currentTime + Math.max(0, delay) };
    if (kind === "kick") {
        // a dry kick: a short, barely-pitched thud (a small drop, no ring) under a body of low noise and a tiny click
        tone(k, { f: 70, to: 52, d: 0.05, v: 0.06 });
        noise(k, { f: 140, q: 0.7, d: 0.07, v: 0.2 });
        noise(k, { f: 800, q: 0.8, d: 0.015, v: 0.07 });
    } else if (kind === "clap") {
        // the backbeat: a short burst of band-passed noise (twice, a hair apart: a clap, not a click)
        noise(k, { f: 1800, q: 0.8, d: 0.07, v: 0.11 });
        noise({ ...k, t: k.t + 0.012 }, { f: 2200, q: 0.8, d: 0.06, v: 0.08 });
    } else {
        noise(k, { f: 4200, q: 0.6, d: 0.05, v: 0.12 });
    }
};

/** something that flies across the sky: its recording goes round and round for as long as it flies, swelling as it comes into view and
 * dying away as it leaves (a quarter of the flight each way). Nothing without the sample; returns whether it plays. */
export const flyBy = (id: string, seconds: number, panNow?: () => number): boolean => {
    const c = running();
    const buf = samples[id];
    if (!c || !master || !buf) {
        return false;
    }
    markHeard(id);
    const lead = leadOf(buf);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = lead;
    src.loopEnd = buf.duration;
    const g = silentGain(c);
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
    // the pan follows the flyer across the screen: refreshed four times a second (a ramp between, so that it glides)
    if (panNow && (c as any).createStereoPanner) {
        const sp = (c as any).createStereoPanner() as StereoPannerNode;
        sp.pan.value = panNow();
        g.connect(sp);
        sp.connect(master);
        const tick = window.setInterval(() => {
            try {
                sp.pan.setTargetAtTime(panNow(), c.currentTime, 0.12);
            } catch (e) {
                // the context is gone
            }
        }, 250);
        window.setTimeout(() => window.clearInterval(tick), seconds * 1000 + 200);
    } else {
        g.connect(master);
    }
    src.start(t, lead);
    src.stop(t + seconds + 0.1);
    return true;
};

// ---- the painter and the cleaner whistle all the time they are in the building: the whole tune from the first note to the last, a pause, again ----
// The scenes keep him "in" (keepWhistler: every lobby and every flight of stairs, then his ride down, see useSoundDirector); when nobody keeps
// him in any more (he has left, the game was left) the tune is cut off. The pause of the game, the catalog, the night and the shop freeze it
// (setSoundFrozen): the tune fades with the rest and starts again from its beginning when play goes on. The fire alarm stops it (stopWhistler).
export const WHISTLE_GAP_S = 15; // the same rest for everybody who whistles
let whistlerOn = false;
let whistlerKeep = 0; // seconds of play (the game not standing) he is still in for
let whistlerPan = 0;
let whistlerTimer = 0;
let whistlerTick = 0;
let whistlerEnd = 0; // ctx time the tune that sounds ends at
let whistlerVoice: { g: GainNode; src: AudioBufferSourceNode; sp?: StereoPannerNode } | null = null;
const cutTune = (fade: number) => {
    const v = whistlerVoice;
    whistlerVoice = null;
    whistlerEnd = 0;
    const c = ctx;
    if (!v || !c) {
        return;
    }
    try {
        const t = c.currentTime;
        holdAt(v.g.gain, t);
        v.g.gain.linearRampToValueAtTime(0.0001, t + fade);
        v.src.stop(t + fade + 0.02);
    } catch (e) {
        // already over
    }
};
const nextTune = (delayS: number) => {
    window.clearTimeout(whistlerTimer);
    whistlerTimer = window.setTimeout(() => {
        whistlerTimer = 0;
        if (!whistlerOn) {
            return;
        }
        const c = running();
        const buf = samples.whistle;
        if (!c || !master || !buf || soundFrozen) {
            nextTune(1); // no sample yet, no sound yet, or the game stands: try again soon
            return;
        }
        markHeard("whistle");
        const from = leadOf(buf);
        const len = buf.duration - from;
        const src = c.createBufferSource();
        src.buffer = buf;
        const g = silentGain(c);
        const vol = 0.8 * (levels.whistle || 1) * (SAMPLE_TRIM.whistle || 1);
        const t = c.currentTime;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.05);
        g.gain.setValueAtTime(vol, t + Math.max(0.1, len - 0.3));
        g.gain.linearRampToValueAtTime(0.0001, t + len);
        src.connect(g);
        let sp: StereoPannerNode | undefined;
        if ((c as any).createStereoPanner) {
            sp = (c as any).createStereoPanner() as StereoPannerNode;
            sp.pan.value = whistlerPan;
            g.connect(sp);
            sp.connect(master);
        } else {
            g.connect(master);
        }
        const voice = { g, src, sp };
        whistlerVoice = voice;
        src.onended = () => {
            if (whistlerVoice === voice) {
                whistlerVoice = null;
                whistlerEnd = 0;
                if (whistlerOn) {
                    nextTune(WHISTLE_GAP_S);
                }
            }
        };
        src.start(t, from, len);
        whistlerEnd = t + len;
    }, delayS * 1000);
};
/** he is in the building for `sec` more seconds (the scenes and his ride down call it again and again); starts the whistling if it is off */
export const keepWhistler = (sec: number) => {
    whistlerKeep = Math.max(whistlerKeep, sec);
    if (whistlerOn) {
        return;
    }
    whistlerOn = true;
    nextTune(0.6);
    window.clearInterval(whistlerTick);
    whistlerTick = window.setInterval(() => {
        if (soundFrozen) {
            // the game stands: so does he (his time in is not counted)
            if (whistlerVoice) {
                cutTune(0.5); // (setSoundFrozen does it too; this one is for a tune that was just starting)
                nextTune(1);
            }
            return;
        }
        whistlerKeep -= 0.25;
        if (whistlerKeep <= 0) {
            stopWhistler(0.6); // he has gone
            return;
        }
        const v = whistlerVoice;
        if (v && v.sp && ctx) {
            try {
                v.sp.pan.setTargetAtTime(whistlerPan, ctx.currentTime, 0.12);
            } catch (e) {
                // the context is gone
            }
        }
    }, 250);
};
/** where he is heard (the lobby he mops, the car he rides in) */
export const setWhistlerPan = (pan: number) => {
    whistlerPan = pan;
};
/** the whistling stops now (the fire alarm, he has left) */
export const stopWhistler = (fade = 0.2) => {
    whistlerOn = false;
    whistlerKeep = 0;
    window.clearTimeout(whistlerTimer);
    window.clearInterval(whistlerTick);
    whistlerTimer = 0;
    whistlerTick = 0;
    cutTune(fade);
};
export const isWhistlerOn = () => whistlerOn;
/** his tune is heard right now (the lips are pursed only then) */
export const isWhistlerSounding = () => !!whistlerVoice && !!ctx && ctx.currentTime < whistlerEnd;

const SAMPLE_GAP: { [id: string]: number } = { greet: 1.6, yawn: 1, laugh: 1.4, bird: 4, flock: 8, bat: 4, dawn: 20, dusk: 20, bulb: 2, plug: 2, charge: 4, plant: 4 };
// ---- what the player has heard (the sounds tab of the catalog hides the rest) ----
const HEARD_KEY = "lift-heard-sounds";
let heard: { [id: string]: boolean } = {};
try {
    heard = JSON.parse(window.localStorage.getItem(HEARD_KEY) || "{}") || {};
} catch (e) {
    heard = {};
}
let previewing = false;
// the game plays the snore in its four parts only (snore1a..snore2b): any of them is the snore of the catalog heard
export const isHeard = (id: string): boolean => !!heard[id] || (id === "snore" && Object.keys(heard).some(k => /^snore\d/.test(k)));
const markHeard = (id: string) => {
    if (previewing || heard[id]) {
        return;
    }
    heard[id] = true;
    try {
        window.localStorage.setItem(HEARD_KEY, JSON.stringify(heard));
    } catch (e) {
        // not saved: it is known until the page is closed
    }
    notify();
};
/** play a sound from the catalog: it is not counted as heard (only the sounds of the game itself are) */
/** play a sound for the catalog; returns how long it sounds, s (0: nothing was played) */
export const preview = (id: string): number => {
    const c = running();
    const from = c ? c.currentTime : 0;
    synthEnd = from;
    previewing = true;
    try {
        play(id, true);
    } finally {
        previewing = false;
    }
    if (CHAINS[id] && hasSample(id)) {
        const parts = CHAINS[id];
        const lengths = parts.map(soundLength);
        return CHAIN_AT[id] ? CHAIN_AT[id][parts.length - 1] + lengths[parts.length - 1] : lengths.reduce((a, b) => a + b, 0);
    }
    return samples[id] ? soundLength(id) : synthEnd - from;
};

// what is sounding now, so that the catalog can stop it (the game itself never does)
type Voice = { g: GainNode; src?: AudioBufferSourceNode; at: number; id?: string };
let voices: Voice[] = [];
const track = (c: AudioContext, g: GainNode, src?: AudioBufferSourceNode, id?: string) => {
    voices = voices.filter(v => c.currentTime - v.at < 12);
    voices.push({ g, src, at: c.currentTime, id });
};

/** fade out (and stop) everything that was started by play(): the catalog does it before a new sound, and for a long one after 3 s */
export const stopSounds = (fade = 0.06, olderThan = 0) => {
    const c = running();
    if (!c) {
        return;
    }
    const t = c.currentTime;
    const keep: Voice[] = [];
    voices.forEach(v => {
        if (t - v.at < olderThan) {
            keep.push(v); // newer than the limit: left alone
            return;
        }
        try {
            holdAt(v.g.gain, t);
            v.g.gain.linearRampToValueAtTime(0.0001, t + fade);
            if (v.src) {
                v.src.stop(t + fade + 0.02);
            }
        } catch (e) {
            // already over
        }
    });
    voices = keep;
};

/** cut one kind of sound short (the doors that were stopped half way: their crack must not come) */
export const stopSound = (id: string, fade = 0.04) => {
    const c = running();
    if (!c) {
        return;
    }
    const t = c.currentTime;
    voices.filter(v => v.id === id).forEach(v => {
        try {
            holdAt(v.g.gain, t);
            v.g.gain.linearRampToValueAtTime(0.0001, t + fade);
        } catch (e) {
            // already over
        }
    });
    voices = voices.filter(v => v.id !== id);
};

/** the pause: what is sounding fades out gently (the click of the pause button itself is left alone), and nothing long starts until play goes on */
let soundFrozen = false;
export const isSoundFrozen = () => soundFrozen;
export const setSoundFrozen = (frozen: boolean) => {
    if (frozen && !soundFrozen) {
        stopSounds(0.5, 0.25);
        if (whistlerVoice) {
            cutTune(0.5); // the cleaner's tune too (it begins again from the start when play goes on)
            nextTune(1);
        }
    }
    soundFrozen = frozen;
};

/** the stereo place of an event: the left half of the building 40% to the left, the right half 40% to the right, the middle (cars, shafts) in the centre */
// (0.4 was too little to hear in the game: the people stand between the shafts and the walls, so the pan seldom reaches the wall's value)
export const PAN_SIDE = 0.9;
export const panOf = (side?: string | null): number => (side === "left" ? -PAN_SIDE : side === "right" ? PAN_SIDE : 0);

/**
 * Where a person is heard right now: the pan follows the place on the screen, from -PAN_SIDE at the left wall of the building through 0 at the
 * shafts to +PAN_SIDE at the right wall (people walk, so it changes). null: the person is not on the screen (the caller falls back to a side).
 */
export const panOfPerson = (pid: number | undefined | null): number | null => {
    if (pid === undefined || pid === null || typeof document === "undefined") {
        return null;
    }
    const el = document.querySelector(`[data-pid="${pid}"]`) as HTMLElement | null;
    const room = document.querySelector("[data-building]") as HTMLElement | null;
    if (!el || !room) {
        return null;
    }
    if (el.dataset.incar) {
        return 0; // in a cabin: the elevators are in the centre
    }
    const a = el.getBoundingClientRect();
    const b = room.getBoundingClientRect();
    if (!b.width) {
        return null;
    }
    const x = (a.left + a.width / 2 - (b.left + b.width / 2)) / (b.width / 2);
    // the floors are only the half of the way from the shafts to the wall: the picture is stretched, so that a person in the middle of a floor is already far to a side
    return Math.max(-1, Math.min(1, x * 1.6)) * PAN_SIDE;
};

/** where a thing in the sky is heard now: from -PAN_SIDE at the left edge of the window to +PAN_SIDE at the right one (0 when it is not on the screen) */
export const panOfFlyer = (fid: number): number => {
    const el = typeof document === "undefined" ? null : (document.querySelector(`[data-fly="${fid}"]`) as HTMLElement | null);
    if (!el || !window.innerWidth) {
        return 0;
    }
    const a = el.getBoundingClientRect();
    return Math.max(-1, Math.min(1, ((a.left + a.width / 2) / window.innerWidth) * 2 - 1)) * PAN_SIDE;
};

/** play(), placed on a side of the building ("left" / "right"; anything else: the centre), or at an exact pan (-1..1) */
export const playAt = (id: SoundId | string, side?: string | number | null, force = false) => {
    curPan = typeof side === "number" ? side : panOf(side);
    try {
        play(id, force);
    } finally {
        curPan = 0;
    }
};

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
    markHeard(id);
    if (CHAINS[id] && hasSample(id)) {
        let at = 0;
        CHAINS[id].forEach(part => {
            const b = samples[part];
            // a chain with its own timetable (CHAIN_AT) is placed on the clock of the picture; the others follow one another
            const when = CHAIN_AT[id] ? CHAIN_AT[id][CHAINS[id].indexOf(part)] : at;
            const v = playBuffer(c, b, 0.8 * (levels[part] || 1) * (SAMPLE_TRIM[id] || 1) * (PART_GAIN[part] || 1), false, when, !!FROM_START[part]);
            track(c, v.g, v.src);
            at += Math.max(0.1, tailOf(b) - leadOf(b));
        });
        if (id === "bulb") {
            glassBurst(c, CHAIN_AT.bulb[1]);
        }
        return;
    }
    if (samples[id]) {
        const v = playBuffer(c, samples[id], 0.8 * ((def && def.gain) || 1) * (levels[id] || 1) * (SAMPLE_TRIM[id] || 1), false, 0, !!FROM_START[id]);
        track(c, v.g, v.src, id); // (with its id: a long recording can be cut short, stopSound: the drill at the end of a burst, the snore)
        return;
    }
    if (def) {
        const out = c.createGain();
        out.gain.value = (def.gain || 1) * Math.pow(10, (SYNTH_FIX[id] || 0) / 20);
        out.connect(sink(c));
        track(c, out, undefined, id);
        def.play({ c, out, t: now + 0.005 });
    }
};

// ---- the yawns: as many as there are recordings, each in two parts, the breath in (yawn1a) and the breath out (yawn1b). The two are played as one sound,
// one right after the other and always of the same number; the head of the one who yawns grows for as long as the first lasts and shrinks for as long as the second
const yawnNos = (): number[] =>
    Object.keys(samples)
        .map(id => /^yawn(\d+)a$/.exec(id))
        .filter((m): m is RegExpExecArray => !!m && !!samples["yawn" + m[1] + "b"])
        .map(m => Number(m[1]));
let lastYawn = 0;
/** which yawn comes now: any, but not the same one twice in a row (0: there are no recordings) */
export const pickYawn = (): number => {
    const all = yawnNos();
    const list = all.length > 1 ? all.filter(n => n !== lastYawn) : all;
    lastYawn = list.length ? list[Math.floor(Math.random() * list.length)] : 0;
    return lastYawn;
};
// the silence before the breath in is skipped, so that the head starts to grow with the sound (a breath in is quiet: the silence is judged against its own peak)
const yawnLeads = new Map<AudioBuffer, number>();
const yawnLead = (buf: AudioBuffer): number => {
    let v = yawnLeads.get(buf);
    if (v === undefined) {
        const d = buf.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < d.length; i++) {
            peak = Math.max(peak, Math.abs(d[i]));
        }
        let i = 0;
        while (i < d.length - 1 && Math.abs(d[i]) < peak * 0.1) {
            i++;
        }
        v = Math.max(0, i / buf.sampleRate - 0.05);
        yawnLeads.set(buf, v);
    }
    return v;
};
/** how long the two parts of this yawn last (seconds) */
export const yawnParts = (n: number): { a: number; b: number } => {
    const a = samples["yawn" + n + "a"];
    const b = samples["yawn" + n + "b"];
    return a && b ? { a: a.duration - yawnLead(a), b: tailOf(b) } : { a: 1.5, b: 1.5 };
};
// THE LOUDNESS OF A YAWN: every one is heard as loud as the yawn of the catalog (yawn.mp3 at its level), measured on the breath out: the mean of what is not
// silence (the loudest 0.3 s of levelOf would make a long, even yawn much louder than one with a single peak). Both parts get the SAME gain, so the breath in
// stays as much quieter than the breath out as it was recorded
const YAWN_LOUD = -45.5;
const yawnGains = new Map<AudioBuffer, number>();
const yawnGain = (out: AudioBuffer): number => {
    let v = yawnGains.get(out);
    if (v === undefined) {
        const d = out.getChannelData(0);
        const w = Math.round(out.sampleRate * 0.1);
        const parts: number[] = [];
        for (let i = 0; i + w <= d.length; i += w) {
            let e = 0;
            for (let k = i; k < i + w; k++) {
                e += d[k] * d[k];
            }
            parts.push(e / w);
        }
        const top = Math.max(...parts, 1e-9);
        const loud = parts.filter(e => e > top / 100); // within 20 dB of the loudest
        const mean = loud.length ? loud.reduce((x, y) => x + y, 0) / loud.length : top;
        v = Math.pow(10, YAWN_LOUD / 20) / Math.sqrt(mean);
        yawnGains.set(out, v);
    }
    return v;
};
/** plays both parts of a yawn as one sound (`loud`: times its usual loudness); returns what stops it (the one who yawns has gone, or has something else on his face).
 *  Only the quiet breath in is stopped: a breath out that has begun is let out to the end */
export const playYawn = (n: number, pan?: number | null, loud = 1): (() => void) => {
    const c = running();
    const a = samples["yawn" + n + "a"];
    const b = samples["yawn" + n + "b"];
    if (!c || !master || !a || !b || soundFrozen || (lastAt.yawn !== undefined && c.currentTime - lastAt.yawn < SAMPLE_GAP.yawn)) {
        return () => undefined;
    }
    const at = c.currentTime + 0.01;
    lastAt.yawn = at;
    markHeard("yawn");
    curPan = pan || 0;
    const to = sink(c);
    curPan = 0;
    const lead = yawnLead(a);
    const vol = 0.8 * yawnGain(b) * loud;
    const outAt = at + a.duration - lead;
    const parts = [
        { buf: a, from: lead, start: at },
        { buf: b, from: 0, start: outAt }
    ].map(x => {
        const src = c.createBufferSource();
        src.buffer = x.buf;
        const g = c.createGain();
        g.gain.value = 0; // (a gain is 1 until its first event: without this a sample at full loudness may slip through and click)
        g.gain.setValueAtTime(0, x.start);
        g.gain.linearRampToValueAtTime(vol, x.start + MIN_ATTACK);
        src.connect(g);
        g.connect(to);
        src.start(x.start, x.from);
        track(c, g, src, "yawn");
        return { src, g };
    });
    return () => {
        if (c.currentTime >= outAt) {
            return;
        }
        parts.forEach(x => {
            holdAt(x.g.gain, c.currentTime);
            x.g.gain.linearRampToValueAtTime(0, c.currentTime + 0.3);
            try {
                x.src.stop(c.currentTime + 0.35);
            } catch (e) {
                // over already
            }
        });
    };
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

// `swell` and `fade`: how quickly (time constant, seconds) the bed rises to a level and dies away to nothing; the beds that follow something
// the eye sees (the motors) are quick, so that they start and stop with it
const setBed = (name: string, level: number, make: (c: AudioContext) => Bed | null, swell = 0.4, fade = 0.4) => {
    const c = running();
    if (!c) {
        return;
    }
    if (level <= 0.001 && !beds[name]) {
        return;
    }
    const b = bedOf(name, make);
    if (b) {
        holdAt(b.g.gain, c.currentTime);
        b.g.gain.setTargetAtTime(level, c.currentTime, level <= 0.001 ? fade : swell);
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
        }),
        0.08, // it starts with the car,
        0.07 // and it is gone as the car stops (the car stops at once on the screen; a long tail of hum after it was audible)
    );

// ---- the weather: the sound of rain, of the wind and of snow, and the thunder -------------------------------------------------------
// Beds like the hum of the motors (they follow the sky: see useSoundDirector), made of noise. They are not in the Sounds tab of the catalog (they are
// not sounds to look at one by one). A phone plays them too, with a color and a loudness of their own (WEATHER_GAIN).

/**
 * How loud the weather is: 20% quieter than the hum of ONE moving car (the player asked), the rain, the wind and the snow alike. Measured A-weighted, on a computer
 * and through a phone speaker (little below 800 Hz), each device against the hum as it is heard there. Whoever changes the hum (setMotion) measures these again. The numbers
 * are the gains that give this level: they differ because the filters of the three let a different part of the noise through. When two of them sound together (a
 * blizzard, a monsoon) each gives way, so that the sum stays at the same level. And it hardly changes: a heavier rain or a stronger wind is only a little louder,
 * the gusts only breathe a little, so that the weather is a quiet background and never an event.
 * On a phone the beds have their filters elsewhere: the wind and the snow higher, the rain lower and rounder (a soft hush, not a sharp hiss).
 */
const WEATHER_GAIN = {
    desk: { rain: 0.00198, wind: 0.0142, snow: 0.0139 },
    phone: { rain: 0.0032, wind: 0.0075, snow: 0.0051 }
};
/** the peak of a roll of thunder (it is no bed: it swells and dies away) */
const THUNDER_PEAK = { desk: 0.023, phone: 0.05 };
/** the level of a weather bed for an intensity 0..1 (nearly the same all the time); `share`: how much of the one level it gets (see setWeather) */
const weatherLevel = (bed: "rain" | "wind" | "snow", intensity: number, share: number): number =>
    WEATHER_GAIN[isTouch() ? "phone" : "desk"][bed] * (0.88 + 0.12 * Math.min(1, intensity)) * share;

/** the rain on the roof and the street: a wide hiss, rounder in a light rain and sharper in a heavy one. 0..1 */
const setRain = (level: number, share: number) =>
    setBed(
        "rain",
        level <= 0.02 ? 0 : weatherLevel("rain", level, share),
        loopOf("rain", c => {
            const src = c.createBufferSource();
            src.buffer = noiseOf(c);
            src.loop = true;
            src.playbackRate.value = 0.9;
            const hp = c.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = isTouch() ? 600 : 1100;
            const lp = c.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = isTouch() ? 2600 : 7500;
            const body = c.createBiquadFilter(); // the drops on a hard surface: a band that gives the hiss its color
            body.type = "peaking";
            body.frequency.value = isTouch() ? 1500 : 3800;
            body.gain.value = isTouch() ? 3 : 5;
            body.Q.value = 0.7;
            const g = c.createGain();
            g.gain.value = 0.0001;
            src.connect(hp);
            hp.connect(lp);
            lp.connect(body);
            body.connect(g);
            g.connect(master!);
            src.start();
            return { g, stop: () => src.stop() };
        }),
        1.2,
        1.2
    );

/** the wind: a low, breathing roar that rises and falls in gusts. 0..1 */
const setWind = (level: number, share: number) =>
    setBed(
        "wind",
        level <= 0.05 ? 0 : weatherLevel("wind", level, share),
        loopOf("wind", c => {
            const src = c.createBufferSource();
            src.buffer = noiseOf(c);
            src.loop = true;
            src.playbackRate.value = 0.7;
            const bp = c.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = isTouch() ? 850 : 420;
            bp.Q.value = 0.9;
            const gust = c.createGain(); // the gusts: the loudness swells and sinks, and the pitch of the roar goes up and down with it
            gust.gain.value = 0.94;
            const g = c.createGain();
            g.gain.value = 0.0001;
            const lfo = c.createOscillator();
            lfo.frequency.value = 0.13;
            const depth = c.createGain();
            depth.gain.value = 0.06;
            lfo.connect(depth);
            depth.connect(gust.gain);
            const lfo2 = c.createOscillator();
            lfo2.frequency.value = 0.31;
            const sweep = c.createGain();
            sweep.gain.value = 35;
            lfo2.connect(sweep);
            sweep.connect(bp.frequency);
            src.connect(bp);
            bp.connect(gust);
            gust.connect(g);
            g.connect(master!);
            src.start();
            lfo.start();
            lfo2.start();
            return {
                g,
                stop: () => {
                    src.stop();
                    lfo.stop();
                    lfo2.stop();
                }
            };
        }),
        1.5,
        1.5
    );

/** snow: hardly a sound, a soft hush that muffles everything. 0..1 */
const setSnowHush = (level: number, share: number) =>
    setBed(
        "snowhush",
        level <= 0.05 ? 0 : weatherLevel("snow", level, share),
        loopOf("snowhush", c => {
            const src = c.createBufferSource();
            src.buffer = noiseOf(c);
            src.loop = true;
            src.playbackRate.value = 0.5;
            const lp = c.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = isTouch() ? 1300 : 520;
            const g = c.createGain();
            g.gain.value = 0.0001;
            src.connect(lp);
            lp.connect(g);
            g.connect(master!);
            src.start();
            return { g, stop: () => src.stop() };
        }),
        2,
        2
    );

/** the sound of the sky: how hard it rains, snows and blows (0..1 each). Two at once share the one level (1/sqrt(2) each: noises add up by their power) */
export const setWeather = (rain: number, snow: number, wind: number) => {
    const n = (rain > 0.02 ? 1 : 0) + (snow > 0.05 ? 1 : 0) + (wind > 0.05 ? 1 : 0);
    const share = 1 / Math.sqrt(Math.max(1, n));
    setRain(rain, share);
    setSnowHush(snow, share);
    setWind(wind, share);
};

/**
 * A roll of thunder, `km` kilometers from the flash it belongs to (the caller waits the time the sound needs: about 3 seconds a kilometer, see Landscape).
 * Near: a sharp crack and a loud, deep roll. Far: only a low, long grumble, quieter.
 */
export const thunder = (km = 3) => {
    const c = running();
    if (!c || !master || !gate("thunder", 2)) {
        return;
    }
    const now = c.currentTime;
    const near = Math.max(0, 1 - km / 3.5);
    const phone = isTouch(); // (a roll below 600 Hz is silent on the speaker of a phone: there it rolls higher)
    const peak = THUNDER_PEAK[phone ? "phone" : "desk"] * (0.9 + 0.1 / (1 + km * 0.5)); // (a roll swells and dies away by its nature)
    const len = Math.min(6.5, 2.8 + km * 0.55);
    const src = c.createBufferSource();
    src.buffer = noiseOf(c);
    src.loop = true;
    src.playbackRate.value = 0.6;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime((phone ? 1700 : 620) / (1 + km * (phone ? 0.12 : 0.28)), now);
    lp.frequency.exponentialRampToValueAtTime(phone ? 450 : 60, now + len);
    const g = silentGain(c);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.3 + km * 0.05);
    g.gain.linearRampToValueAtTime(peak * 0.5, now + len * 0.3);
    g.gain.linearRampToValueAtTime(peak * 0.8, now + len * 0.42); // the second roll
    g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    src.connect(lp);
    lp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + len + 0.2);
    if (near > 0.05) {
        // a close strike has a crack in front of the roll
        const cr = c.createBufferSource();
        cr.buffer = noiseOf(c);
        cr.loop = true;
        const hp = c.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 1400;
        const cg = silentGain(c);
        cg.gain.setValueAtTime(peak * 1.4 * near, now);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        cr.connect(hp);
        hp.connect(cg);
        cg.connect(master);
        cr.start(now);
        cr.stop(now + 0.3);
    }
};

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
let muzakWant = 0; // a smooth change of the level waits for the end of the phrase (0: none)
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
    muzakWant = 0;
};

/** a soft electric piano: the tone and a quiet octave above it; the bass a plain soft triangle */
// the left hand (the bass line, it plays low) stays in the centre and is doubled an octave higher, to the left; the right hand (the melody)
// is to the right (HAND_PAN) (a piece without hands: the notes below middle C count as the left hand)
const HAND_PAN = 0.38; // twice the difference between the channels that 0.2 gave (5.5 dB instead of 2.8)
const OCTAVE_V = 0.5; // how loud the octave above is, next to the note itself
const muzakNote = (c: AudioContext, bus: AudioNode, t0: number, n: NoteOut) => {
    const right = n.hand !== undefined ? n.hand === 1 : n.midi >= 60;
    const placed = (pan: number): AudioNode => {
        if (!pan || !(c as any).createStereoPanner) {
            return bus;
        }
        const sp = (c as any).createStereoPanner() as StereoPannerNode;
        sp.pan.value = pan;
        sp.connect(bus);
        return sp;
    };
    if (right) {
        muzakVoice(c, placed(HAND_PAN), t0, n);
    } else {
        muzakVoice(c, bus, t0, n);
        muzakVoice(c, placed(-HAND_PAN), t0, { ...n, midi: n.midi + 12, v: n.v * OCTAVE_V });
    }
};
const muzakVoice = (c: AudioContext, out: AudioNode, t0: number, n: NoteOut) => {
    const k: Kit = { c, out, t: t0 + n.at };
    const f = hz(n.midi);
    if (n.bass) {
        tone(k, { f, type: "triangle", a: 0.04, d: n.d, v: n.v });
        return;
    }
    tone(k, { f, type: "sine", a: 0.012, d: n.d, v: n.v });
    tone(k, { f: f * 2, type: "sine", a: 0.012, d: n.d * 0.35, v: n.v * 0.3 });
};

/** the bars of a phrase: a smooth change of the level comes between two of them */
const PHRASE_BARS = 4;
const muzakPump = (c: AudioContext) => {
    let steps = pieceSteps(piece, muzakLevel);
    let stepLen = pieceStepSec(piece, muzakLevel);
    // schedule everything that begins within the next second
    while (muzakNext < c.currentTime + 1 && muzakOut) {
        pieceNotes(piece, muzakLevel, muzakBar, muzakStep, 0).forEach(n => muzakNote(c, n.echo && muzakEcho ? muzakEcho : muzakOut!, muzakNext, n));
        muzakNext += stepLen;
        muzakStep++;
        if (muzakStep >= steps) {
            muzakStep = 0;
            muzakBar = (muzakBar + 1) % pieceBars(piece);
            if (muzakWant && muzakBar % PHRASE_BARS === 0) {
                // the phrase is over: the next one is played the new way, while the last notes of the old one still ring out in their own room
                [muzakOut, muzakEcho].forEach(b => b && b.gain.setTargetAtTime(0, muzakNext + 3, 1.2));
                muzakLevel = muzakWant;
                muzakWant = 0;
                muzakRoom(c, muzakLevel);
                steps = pieceSteps(piece, muzakLevel);
                stepLen = pieceStepSec(piece, muzakLevel);
            }
        }
    }
};

/**
 * Elevator music, by the level of the upgrade: 0 is off, 1 the first level, 2 a calmer one, 3 and more the calmest. Call it as
 * often as you like: it only does something when the level changes. `smooth`: from one level to another it goes over at the end of a phrase, without a break.
 */
export const setMusic = (level: number, smooth = false) => {
    if (samples.music) {
        setBed("music", level > 0 ? 0.4 / Math.min(3, level) : 0, loopOf("music", () => null));
        return;
    }
    const c = running();
    if (!c || !master) {
        return;
    }
    if (level === muzakLevel || (level > 0 && level === muzakWant)) {
        return;
    }
    if (smooth && level > 0 && muzakLevel > 0) {
        muzakWant = level;
        return;
    }
    muzakStop();
    if (level <= 0) {
        return;
    }
    muzakLevel = level;
    // a pause (or another level) does not send the piece back to its first bar: it goes on where it was, from the beginning of that bar
    muzakStep = 0;
    muzakRoom(c, level);
    muzakNext = c.currentTime + 0.1;
    muzakPump(c);
    muzakTimer = window.setInterval(() => muzakPump(c), 250);
};
/** the room the music plays in: the dry bus and the echo of this level */
const muzakRoom = (c: AudioContext, level: number) => {
    // a little echo (a delay with a dull repeat), in time with the beat, makes it a room and not a beep; only the notes that ask for it go
    // through it (in the Satie piece the left hand, in the arpeggio everything)
    const out = c.createGain();
    out.gain.value = 0.56; // the whole music a little softer (0.7 less 20%)
    out.connect(master!);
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
    wet.gain.value = 0.56;
    dull.connect(wet);
    wet.connect(master!);
    muzakOut = out;
    muzakEcho = echo;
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

/** the tower goes to sleep (Bedtime): everything that sounds fades out together, over this many seconds, and stays silent */
export const sleepSounds = (seconds: number) => {
    asleep = true;
    if (fader && ctx) {
        holdAt(fader.gain, ctx.currentTime);
        fader.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4);
    }
};
/** and wakes up again (the menu, a new run) */
export const wakeSounds = () => {
    if (asleep) {
        asleep = false;
        apply();
    }
};

/** the game stops (pause, menu): every bed goes quiet (the elevator music may go on: it is the one thing the shop drawer does not pause) */
export const hush = (keepMusic = false) => {
    ["hum", "crowd", "music", "rain", "wind", "snowhush"].forEach(n => (keepMusic && n === "music") || (beds[n] && setBed(n, 0, () => null)));
    if (!keepMusic) {
        setMusic(0);
    }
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
