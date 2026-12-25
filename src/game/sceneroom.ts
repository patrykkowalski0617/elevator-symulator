import { Sim } from "../simulation/engine";

// ROOM FOR THE SCENES. The little scenes of the building (a lamp changed, the gardener, a window) play in random places where the scene fits (the user:
// "in random places, if the scene allows it": the lamp in an empty lobby, the window with a guest of the queue). They NEVER change how many people come
// to the building (no thinning of the arrivals: that was a hidden lever, GAME_PROFILE.md). So:
//  1. a scene looks for a fitting lobby, a random one among the fitting ones; it starts the moment there is one;
//  2. while it plays, nobody new comes to that one lobby (the people go to the other floors, the building lets in as many as ever);
//  3. if no lobby fits for SEEK_GIVE_UP_S, the scene does not happen this time (the next one may be another scene).
// (the exceptions: EXEMPT)

/** how long a scene needs its place (seconds) */
export const SCENE_ROOM_S: { [id: string]: number } = { bulb: 30, window: 11, painter: 20, mop: 27, plant: 24, catsearch: 14 };
/** a scene that finds no fitting place for this long is let go (the building is not emptied for it) */
export const SEEK_GIVE_UP_S = 60;
/**
 * The exceptions, which do not wait for an empty lobby and keep no room: the painter and the cleaner walk through the whole building, past the
 * queues, as such people do (the wet floor sign and the wet paint sign keep the guests away themselves). The gardener and the lamp are NOT exceptions
 * (the user): they need an empty lobby.
 * The window is an exception of another kind: the one who opens it is a guest of the queue (he steps out of the line and back), so it plays in a
 * lobby with one or two people in it and at least one ordinary guest waiting (windowCrowd), not in an empty one.
 */
export const EXEMPT = ["painter", "mop"];

export interface SceneRoom {
    seeking?: { id: string; since: number; spot?: { floor: number; side: "left" | "right" } };
    floor: number; // where the last scene plays (-1: nowhere)
    until: number; // up to when (seconds of the run)
    playId?: string; // which scene plays until then
}

export const newSceneRoom = (): SceneRoom => ({ floor: -1, until: 0 });

/** people who are in this lobby, on this side of the shafts: waiting, boarding, walking away or getting out */
export const lobbyCrowd = (sim: Sim, floor: number, side: "left" | "right"): number =>
    sim.passengers.filter(
        p =>
            ((p.state === "waiting" || p.state === "boarding" || p.state === "leaving" || p.state === "repairing") && p.from === floor && p.side === side) ||
            (p.state === "exiting" && (p.evac ? 0 : p.to) === floor && p.exitSide === side)
    ).length;

/**
 * What the window counts as the crowd of a lobby: 0 (the lobby is fit for it) when one or two people stand there and one of them is an ordinary guest
 * waiting in line; otherwise more than 0, the less the better (an empty lobby has nobody to open the window, a big crowd is a crowd).
 */
export const windowCrowd = (sim: Sim, floor: number, side: "left" | "right"): number => {
    const n = lobbyCrowd(sim, floor, side);
    const ordinary = sim.passengers.some(
        p =>
            p.state === "waiting" && p.from === floor && p.side === side && p.arriveMs <= 0 && p.coffeeMs <= 0 && p.kind === "person" && !p.vip && !p.held && !p.role && !p.bags && !p.parcel && !p.party && !p.quarrelled && p.size <= 1 && p.hand === undefined && !p.pet
    );
    return n >= 1 && n <= 2 && ordinary ? 0 : n === 0 ? 3 : n + 2;
};

/** nobody new comes to the floor where a scene plays or is waiting for its place */
export const roomBlocks = (r: SceneRoom, t: number, from: number): boolean =>
    (!!r.seeking && !!r.seeking.spot && r.seeking.spot.floor === from) || (t < r.until && r.floor === from);
