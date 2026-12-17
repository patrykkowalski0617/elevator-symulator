// Progress is kept in the browser: unlocked levels, stars, records and the
// faces the player has already seen.

export interface Progress {
    unlocked: number; // index of the last level that can be played
    stars: { [levelId: string]: number };
    best: { [levelId: string]: number }; // best score
    faces: { [mood: string]: boolean };
    difficulty?: string; // the last one chosen
    seen?: { [entry: string]: boolean }; // catalog entries met while playing
    toldShop?: boolean; // "you can afford an upgrade" has been said (once in a lifetime)
    coached?: boolean; // the first run (with the lessons of the opening) has been played
}

const KEY = "elevator-game-v1";

export const emptyProgress = (): Progress => ({
    unlocked: 0,
    stars: {},
    best: {},
    faces: {}
});

export const loadProgress = (): Progress => {
    try {
        const raw = window.localStorage.getItem(KEY);
        return raw ? { ...emptyProgress(), ...JSON.parse(raw) } : emptyProgress();
    } catch (e) {
        return emptyProgress();
    }
};

export const saveProgress = (p: Progress) => {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(p));
    } catch (e) {
        // private mode: progress just is not kept
    }
};
