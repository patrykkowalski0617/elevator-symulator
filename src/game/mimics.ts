// THE MANAGER OF THE FACES. The engine says what a person feels right now (moodOf); this file says what the face SHOWS. A feeling may change in the middle of
// a yawn (the car has come: 😄), but a yawn that has begun is yawned to its end, and only then does the face follow the feeling.
// It is only for the eyes: nothing here goes back to the simulation (no patience, no time).
//
// How to add an emotion: one that loops (bored, angry...) needs nothing: it may be cut at any moment. One that has a beginning and an end gets a line in HOLD
// (how long its animation lasts, see StickManStyled.tsx) and, if only the strongest may cut it, a place in FINISH.

/** how long one performance of a face lasts (ms): no weaker feeling takes its place before that */
export const HOLD: { [mood: string]: number } = {
    yawning: 500, // (only until the yawn itself begins and says how long its recording is: holdFor)
    sneezing: 1000,
    laughing: 1400,
    makeup: 1500,
    embarrassed: 900,
    happy: 1300,
    relieved: 2000,
    cheered: 1000,
    playful: 2000,
    flattered: 2000,
    surprised: 700,
    curious: 1600,
    confused: 1600,
    unamused: 2800,
    eyeroll: 2800,
    scolding: 1400,
    dizzy: 1800
};

/** these are performed to the end: only ALARM cuts them, and TOUCH (a tap of the player must be answered at once) */
const FINISH = ["yawning", "sneezing", "laughing", "makeup"];
/** cuts everything: he hangs in the air, or the light went out */
const ALARM = ["lifted", "panic", "crying", "fleeing"];
/** the answer to a tap, and what has a sound of its own at this very moment: cuts everything but a sneeze */
const TOUCH = [
    "cheered", "flattered", "playful", "surprised", "curious", "amused", "confused", "unamused", "eyeroll", "irritated", "scolding", "cursing",
    "dizzy", "shush", "woke", "bell", "aww", "sneezing", "toot", "jumping"
];
/** a strong feeling: cuts a gesture (a hop of joy, a sigh), but not what is in FINISH */
const STRONG = [
    "disappointed", "frustrated", "furious", "annoyed", "angry", "stormoff", "quitting", "jumper", "complaining", "offended", "stink", "arguing", "glaring",
    "balloon", "drilled", "rushing", "pushy", "cutting"
];

/** may `next` take the place of `now` before `now` is over? */
export const mayCut = (next: string, now: string): boolean => {
    if (ALARM.includes(next)) {
        return true;
    }
    if (TOUCH.includes(next)) {
        return now !== "sneezing";
    }
    return STRONG.includes(next) && !FINISH.includes(now);
};

export interface Mimic {
    shown: string | undefined;
    since: number; // when this face began
    until: number; // it is held until then
    turn: number; // counts the faces: one more every time it changes
    pausedAt?: number; // the game stands still since then, and the face with it
    yawn?: { no: number; at: number; s: number; stop: () => void }; // the yawn that is going on: which recording, since when, how long (s)
    restUntil: number; // between two yawns
    users: number; // how many drawn figures show it (0 for a moment while a person steps from the floor into a car: he is drawn anew there)
}

export const newMimic = (want: string | undefined, now: number): Mimic => ({
    shown: want,
    since: now,
    until: now + ((want && HOLD[want]) || 0),
    turn: 0,
    restUntil: 0,
    users: 0
});

/** the clock of a face stands still during a pause */
export const pauseMimic = (m: Mimic, paused: boolean, now: number) => {
    if (paused && m.pausedAt === undefined) {
        m.pausedAt = now;
    } else if (!paused && m.pausedAt !== undefined) {
        const gap = now - m.pausedAt;
        m.pausedAt = undefined;
        m.since += gap;
        m.until += gap;
        if (m.restUntil) {
            m.restUntil += gap;
        }
        if (m.yawn) {
            m.yawn.at += gap;
        }
    }
};

/** the feeling is `want` now: what does the face show? (asked twice, it answers the same) */
export const showMimic = (m: Mimic, want: string | undefined, now: number): string | undefined => {
    const t = m.pausedAt === undefined ? now : m.pausedAt;
    if (want === m.shown || (m.shown && t < m.until && !mayCut(want || "calm", m.shown))) {
        return m.shown;
    }
    if (m.yawn) {
        m.yawn.stop(); // cut: its sound goes with it
        m.yawn = undefined;
    }
    m.restUntil = 0;
    m.shown = want;
    m.since = t;
    m.until = t + ((want && HOLD[want]) || 0);
    m.turn++;
    return want;
};

/** the performance that begins now lasts this long (a yawn is as long as its recording) */
export const holdFor = (m: Mimic, ms: number, now: number) => {
    m.until = now + ms;
};

// ---- who is who: the person keeps his face when he is drawn anew (floor -> car -> floor) ----
const faces = new Map<string, Mimic>();
/** the people of the catalog's small building have the same numbers as those of the game */
export const mimicKey = (id: number, demo: boolean) => (demo ? "demo" : "game") + id;
export const mimicOf = (key: string | undefined, want: string | undefined, now: number): Mimic => {
    const old = key === undefined ? undefined : faces.get(key);
    if (old) {
        return old;
    }
    const m = newMimic(want, now);
    if (key !== undefined) {
        faces.set(key, m);
    }
    return m;
};
export const enterMimic = (m: Mimic) => {
    m.users++;
};
export const leaveMimic = (key: string | undefined, m: Mimic) => {
    m.users--;
    window.setTimeout(() => {
        if (m.users <= 0 && key !== undefined && faces.get(key) === m) {
            faces.delete(key);
        }
    }, 500);
};
/** for whoever only talks about a face that somebody else draws (the bubble of a rider): the face that is held, or the feeling itself */
export const heldMood = (key: string, mood: string, now: number): string => {
    const m = faces.get(key);
    return m && m.shown && (m.pausedAt === undefined ? now : m.pausedAt) < m.until ? m.shown : mood;
};
