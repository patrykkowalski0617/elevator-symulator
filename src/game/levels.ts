// The game levels. Texts are shown to the player, so they are in English.

export interface Level {
    id: string;
    name: string;
    blurb: string;
    tip: string;
    floors: number;
    cars: number;
    crowd: number; // groups of people per minute
    rampPerMin?: number; // endless mode: the crowd grows by this every minute
    durationS: number; // 0 = endless: play until the guests are fed up
    goal: number; // people to deliver by lift
    patienceScale: number; // < 1: grumpier people
    lobbyUp: number; // chance that a group starts on the ground floor
    lobbyDown: number; // chance that a group goes to the ground floor
    vipEveryS: number; // 0 = no VIPs
}

// The one level of the game: the base of the Long Day (see director.ts, which grows the building from it).
export const LEVELS: Level[] = [
    {
        id: "endless",
        name: "The Long Day",
        blurb: "One day in a tower that keeps growing.",
        tip: "Cheer up whoever is about to give up, and spend your coins.",
        floors: 5,
        cars: 1,
        crowd: 7,
        rampPerMin: 4,
        durationS: 0,
        goal: 0,
        patienceScale: 0.9,
        lobbyUp: 0.25,
        lobbyDown: 0.3,
        vipEveryS: 40
    }
];
