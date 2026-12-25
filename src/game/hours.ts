// ---- the hours of the characters ---------------------------------------------
// Everybody in the house keeps the hours a real person would (the user: "a mother with a child at one in the morning? hardly"). One table for the
// guests the game sends (director.ts), the behaviours put on an ordinary guest and the scenes (curiosities.ts), so that the catalog can say when each
// one is about. Outside its hours a character simply does not come; the ones that are not here (the phone, the headphones, the sniffler, the
// smelly guest, the railing jumper, the resident at the window, the latecomer) can happen to anybody at any hour.
// The four workers of the building keep apart by their hours (the cleaner at dawn, the gardener at midday, the painter after the evening rush, the
// lamp late in the evening); the rule of one worker at a time (curiosities.ts, WORKERS) stays as the safety net for a long job.
// A module of its own, read by the rules and the catalog without importing the rules of the game.

/** from, to (hours of the clock, 0..24); a "to" smaller than "from" runs over midnight */
export type Hours = [number, number];
export const inHours = ([from, to]: Hours, hour: number): boolean => (from <= to ? hour >= from && hour < to : hour >= from || hour < to);

export const HOURS: { [id: string]: Hours } = {
    // the guests the game sends
    stroller: [7, 20], // a walk, the nursery, the shops: not after the bedtime of the baby
    kid: [7, 21], // school, the playground, a visit with the grandparents; in bed by nine
    wheelchair: [7, 22], // the day and the evening, not the small hours
    elder: [7, 19], // the shops, the doctor, the park: home before dark
    cart: [8, 18], // a removal firm works office hours
    tour: [9, 19], // the real estate agent shows the apartment in working hours
    vip: [7, 22], // a long working day, a late dinner, but not a party at two
    oldman: [7, 21], // the old man who says "no rush": up early, in bed early
    // the behaviours and the scenes
    painter: [18, 21], // after the evening rush, when the stairs are quiet (the user: "painters after the afternoon rush")
    mop: [4.5, 7], // the cleaner comes at dawn, before people leave for work (before the morning rush)
    plant: [10, 14], // the gardener: the quiet midday between the rushes
    bulb: [21, 24], // the inspector changes a lamp that died: the lamps are on, the painter is gone, the house not yet asleep
    inspector: [9, 17], // the man in the bowler hat: office hours
    shopper: [9, 21], // the shops are open
    courier: [8, 21], // parcels come all day and into the evening
    dogwalker: [6, 22], // out in the morning, home later in the day, the last walk in the evening
    nightshift: [20, 8], // off to the night shift in the evening (20-23), home again in the early morning (5-8)
    charger: [14, 2], // the battery dies after a long day on the phone
    chat: [8, 23], // the neighbors stop for a word in the daytime and the evening, not in the early-morning hurry
    joke: [8, 2], // a joke is told any time people are awake, and after a party too
    quarrel: [9, 1], // a quarrel needs people who are awake and tired of each other
    // the new ones (SCENES_PLAN.md)
    pizza: [18, 1], // dinner, a match on the television, a late order after a party
    hands: [8, 23], // home together from the shops, the cinema, friends
    sleeper: [23, 1], // in the dead of the night; he starts no later than one, so that he is home before the night closes the day (an hour of the clock is 10 s)
    cyclist: [6, 19], // to work 6-9 (down), home 16-19 (up): the two windows are checked where the part is booked (curiosities.ts)
    drill: [10, 19], // the quiet hours of a block of flats: not early in the morning, not in the evening
    cat: [8, 19] // a cat slips out when people come and go; the lady searches by day and is home before dark
    // (the plumber keeps no hours: a pipe bursts when it bursts; leakHourOk only keeps him from starting a job the night would cut short)
};

/** this character keeps hours and the clock is outside them (no clock: the catalog and the test lab, any hour will do) */
export const offHours = (id: string, hour: number): boolean => hour >= 0 && !!HOURS[id] && !inHours(HOURS[id], hour);
/** "7:00-20:00" */
export const hoursText = (id: string): string => {
    const h = HOURS[id];
    const f = (x: number) => `${Math.floor(x) % 24}:${String(Math.round((x % 1) * 60)).padStart(2, "0")}`;
    return h ? `${f(h[0])}-${f(h[1])}` : "any hour";
};
