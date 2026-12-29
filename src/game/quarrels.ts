// The quarrels of the line (the surprise "quarrel"): each one is its own little story. Six lines said by turns (the even ones are the first
// neighbor's, the odd ones the other's), every line answering the one before, and then they make up: one line each.
import { jokeLineMs } from "./jokes";

export type Quarrel = { words: string[]; peace: string[] };

export const QUARRELS: Quarrel[] = [
    // who was first
    {
        words: [
            "Hey, I was here first!",
            "You? You just walked in.",
            "I went to check my mailbox!",
            "A line is not a mailbox. You leave, you lose.",
            "I asked you to hold my place!",
            "You asked the plant."
        ],
        peace: ["...It was a very polite plant.", "Fine. Stand in front of me."]
    },
    // the drums
    {
        words: [
            "Was that you drumming at midnight?",
            "That was not drumming. That was cooking.",
            "Cooking? For two hours?",
            "I have a big family.",
            "My ceiling lamp is still swinging!",
            "Then stop looking at it."
        ],
        peace: ["...Were they at least good?", "Come on Sunday and see."]
    },
    // the parcel
    {
        words: [
            "You took my parcel!",
            "It was lying at my door.",
            "With my name on it!",
            "I don't read other people's mail.",
            "But you opened it!",
            "How else would I know it wasn't mine?"
        ],
        peace: ["...Do the slippers fit, at least?", "A bit big. They are yours."]
    },
    // the cat
    {
        words: [
            "Your cat sleeps on my doormat.",
            "He likes it. Take it as a compliment.",
            "He leaves hair all over it!",
            "It was an ugly doormat anyway.",
            "It says WELCOME!",
            "Well, he felt welcome."
        ],
        peace: ["...He does purr nicely.", "Visiting hours are all day."]
    },
    // the buttons
    {
        words: [
            "Don't press the button again.",
            "It helps the elevator hurry.",
            "It does not! It is already lit.",
            "Lit, but not convinced.",
            "That is the silliest thing I ever heard.",
            "Then why did you just press it too?"
        ],
        peace: ["...Just in case.", "See? Together it is faster."]
    },
    // the bike
    {
        words: [
            "Your bike is in the hallway again.",
            "It has to sleep somewhere.",
            "I tripped over it twice!",
            "So now you know where it is.",
            "Keep it in your flat!",
            "My wardrobe already lives there."
        ],
        peace: ["...I could borrow it on Saturdays.", "Deal. Mind the left brake."]
    },
    // the soup
    {
        words: [
            "The whole stairwell smells of cabbage.",
            "That is my grandmother's soup!",
            "Then your grandmother should close the door.",
            "She lives two hundred miles away.",
            "And I can still smell it!",
            "Say that to the soup's face."
        ],
        peace: ["...Is there any left?", "Bring a bowl. A big one."]
    },
    // the window
    {
        words: [
            "Somebody left the hall window open.",
            "Somebody likes fresh air.",
            "It is freezing!",
            "Wear a sweater.",
            "I am wearing three!",
            "Then you are too warm to complain."
        ],
        peace: ["...Half open?", "Half open. And I lend you a scarf."]
    },
    // the newspaper
    {
        words: [
            "That is my newspaper under your arm.",
            "I only borrowed it.",
            "You did the crossword!",
            "You're welcome.",
            "Seven across is wrong!",
            "It is not. A lift is an elevator."
        ],
        peace: ["...Oh. So it is.", "Tomorrow we do it together."]
    },
    // the vacuum
    {
        words: [
            "You vacuum at six in the morning!",
            "The dust does not sleep in.",
            "I do! Or I did.",
            "Then go to bed earlier.",
            "I can't. You play the trumpet at night.",
            "Somebody has to practice."
        ],
        peace: ["...You are getting better, actually.", "Really? Then I vacuum at eight."]
    }
];

const linesOf = (idx: number): string[] => {
    const q = QUARRELS[idx % QUARRELS.length];
    return q.words.concat(q.peace);
};

/** how long the whole quarrel takes: every line has its time (as in a joke) */
export const quarrelTotalMs = (idx: number): number => linesOf(idx).reduce((t, l) => t + jokeLineMs(l), 0);

type Quarrelling = { quarrelMs: number; quarrelIdx: number; quarrelRole: number };

/** where the quarrel is now: which line is being said, whether they are making up already, and whether it is this person who speaks */
export const quarrelStage = (p: Quarrelling): { line: string; peace: boolean; speaking: boolean } => {
    const lines = linesOf(p.quarrelIdx);
    const elapsed = quarrelTotalMs(p.quarrelIdx) - p.quarrelMs;
    let k = 0;
    let t = jokeLineMs(lines[0]);
    while (k < lines.length - 1 && elapsed >= t) {
        t += jokeLineMs(lines[++k]);
    }
    return { line: lines[k], peace: k >= QUARRELS[p.quarrelIdx % QUARRELS.length].words.length, speaking: k % 2 === p.quarrelRole };
};

/** the line this person says right now (undefined: nothing, they are listening or not quarrelling; a walk in from the street comes first) */
export const quarrelLine = (p: Quarrelling & { state: string; arriveMs: number }): string | undefined => {
    if (p.quarrelMs <= 0 || p.arriveMs > 0 || (p.state !== "waiting" && p.state !== "riding")) {
        return undefined;
    }
    const s = quarrelStage(p);
    return s.speaking ? s.line : undefined;
};
