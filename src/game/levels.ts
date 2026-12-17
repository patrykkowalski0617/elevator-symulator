// The base of the Long Day: the starting building and the mood of its people. The director (director.ts)
// grows the building from it; the texts are shown to the player, so they are in English.

export interface Level {
    id: string;
    name: string;
    blurb: string;
    tip: string;
    floors: number;
    cars: number;
    patienceScale: number; // < 1: grumpier people
    lobbyUp: number; // chance that a group starts on the ground floor
    lobbyDown: number; // chance that a group goes to the ground floor
}

export const LEVELS: Level[] = [
    {
        id: "endless",
        name: "Lift Manager",
        blurb: "The owner has big plans for this tower: five floors today, thirteen soon. You run the lifts.",
        tip: "Cheer up whoever is about to give up, buy upgrades when you can, and keep up: the tower grows every six minutes.",
        floors: 5,
        cars: 1,
        patienceScale: 0.9,
        lobbyUp: 0.25,
        lobbyDown: 0.3
    }
];
