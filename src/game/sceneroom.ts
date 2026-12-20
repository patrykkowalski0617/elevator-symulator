import { Sim } from "../simulation/engine";

// ROOM FOR THE SCENES. The little scenes of the building (a lamp changed, the painter, the cleaner, the gardener, a window) must never play in a crowd of
// other people, at every difficulty (the user: "a necessary condition"). So:
//  1. a scene looks for the emptiest lobby, and from then on nobody new comes to that floor and the building lets fewer people in;
//  2. it starts only when nobody stands in that lobby, and it always happens: the longer the place stays full, the fewer people the building lets in
//     (the user: "scenes must not drop out, you make room for them");
//  3. while it plays, nobody new comes to that floor and fewer people come to the building.
// (the exceptions: EXEMPT)

/** how long a scene needs its place (seconds) */
export const SCENE_ROOM_S: { [id: string]: number } = { bulb: 30, window: 11, painter: 20, mop: 27, plant: 24 };
/** after this long without an empty lobby the building lets almost nobody in */
export const SEEKING_HARD_AFTER_S = 15;
export const THIN_SEEKING_HARD = 0.05;
/** the share of the usual arrivals while a scene looks for a place / while it plays */
export const THIN_SEEKING = 0.3;
export const THIN_PLAYING = 0.6;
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
            p.state === "waiting" && p.from === floor && p.side === side && p.arriveMs <= 0 && p.coffeeMs <= 0 && p.kind === "person" && !p.vip && !p.held && !p.role && !p.bags && !p.parcel && !p.party && !p.quarrelled && p.size <= 1
    );
    return n >= 1 && n <= 2 && ordinary ? 0 : n === 0 ? 3 : n + 2;
};

/** the share of the usual arrivals that may come now */
export const roomThin = (r: SceneRoom, t: number): number =>
    r.seeking ? (t - r.seeking.since > SEEKING_HARD_AFTER_S ? THIN_SEEKING_HARD : THIN_SEEKING) : t < r.until ? THIN_PLAYING : 1;

/** nobody new comes to the floor where a scene plays or is waiting for its place */
export const roomBlocks = (r: SceneRoom, t: number, from: number): boolean =>
    (!!r.seeking && !!r.seeking.spot && r.seeking.spot.floor === from) || (t < r.until && r.floor === from);
