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

export const LEVELS: Level[] = [
    {
        id: "first-day",
        name: "First Day",
        blurb: "A small apartment house. One car, a few residents. Learn the basics.",
        tip: "Click a waiting person to cheer them up: the bar shows their patience, the number next to it the kind words left. Click a shaft to hold its doors.",
        floors: 5,
        cars: 1,
        crowd: 6,
        durationS: 90,
        goal: 10,
        patienceScale: 1,
        lobbyUp: 0.3,
        lobbyDown: 0.2,
        vipEveryS: 0
    },
    {
        id: "morning-rush",
        name: "Commuters",
        blurb: "Residents leave for work in the morning and come home in the evening.",
        tip: "Rush hours are 6-9 and 15-18, the clock is on the top floor. Buy a second car before they hit.",
        floors: 8,
        cars: 1,
        crowd: 12,
        durationS: 120,
        goal: 26,
        patienceScale: 1,
        lobbyUp: 0.6,
        lobbyDown: 0.05,
        vipEveryS: 0
    },
    {
        id: "lunch-break",
        name: "VIP Visits",
        blurb: "Busier days, and the first VIP guests show up.",
        tip: "A crown means a VIP: very short patience, a big reward.",
        floors: 10,
        cars: 2,
        crowd: 16,
        durationS: 120,
        goal: 38,
        patienceScale: 0.9,
        lobbyUp: 0.15,
        lobbyDown: 0.35,
        vipEveryS: 35
    },
    {
        id: "grumpy-monday",
        name: "Grumpy Monday",
        blurb: "Nobody slept enough. People give up on the lift much sooner.",
        tip: "Cheer people up and hold the doors, or they will storm off.",
        floors: 10,
        cars: 2,
        crowd: 15,
        durationS: 120,
        goal: 36,
        patienceScale: 0.65,
        lobbyUp: 0.25,
        lobbyDown: 0.25,
        vipEveryS: 50
    },
    {
        id: "skyscraper",
        name: "Skyscraper",
        blurb: "Fourteen floors, long trips, VIPs and two big rush hours.",
        tip: "Long trips make people patient. Short hops do not.",
        floors: 14,
        cars: 2,
        crowd: 22,
        durationS: 150,
        goal: 55,
        patienceScale: 0.85,
        lobbyUp: 0.25,
        lobbyDown: 0.3,
        vipEveryS: 30
    },
    {
        id: "rush-hour",
        name: "Rush Hour",
        blurb: "Sixteen floors and a crowd that never stops. Good luck.",
        tip: "Upgrades matter now. Spend your coins.",
        floors: 16,
        cars: 3,
        crowd: 30,
        durationS: 180,
        goal: 85,
        patienceScale: 0.8,
        lobbyUp: 0.3,
        lobbyDown: 0.3,
        vipEveryS: 25
    },
    {
        id: "endless",
        name: "Endless Tower",
        blurb: "It only gets busier. How long can you keep them happy?",
        tip: "Your score counts. Play until the guests are fed up.",
        floors: 12,
        cars: 2,
        crowd: 10,
        rampPerMin: 8,
        durationS: 0,
        goal: 0,
        patienceScale: 0.9,
        lobbyUp: 0.25,
        lobbyDown: 0.3,
        vipEveryS: 40
    }
];
