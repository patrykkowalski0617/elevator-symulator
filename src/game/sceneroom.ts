import { Sim } from "../simulation/engine";

// ROOM FOR THE SCENES. The little scenes of the building (a lamp changed, the painter, the cleaner, the gardener, a window) must never play in a crowd of
// other people, at every difficulty (the user: "a necessary condition"). So:
//  1. a scene looks for the emptiest lobby, and from then on nobody new comes to that floor and the building lets fewer people in;
//  2. it starts only when nobody stands in that lobby; if the place does not empty in SCENE_GIVE_UP_S, the scene does not happen at all (never in a crowd);
//  3. while it plays, nobody new comes to that floor (the painter and the cleaner walk through the whole building: nobody new comes anywhere) and
//     fewer people come to the building.

/** how long a scene needs its place (seconds) */
export const SCENE_ROOM_S: { [id: string]: number } = { bulb: 30, window: 8, painter: 20, mop: 27, plant: 14 };
/** a scene that has not found an empty lobby in this time is dropped */
export const SCENE_GIVE_UP_S = 90;
/** the share of the usual arrivals while a scene looks for a place / while it plays */
export const THIN_SEEKING = 0.3;
export const THIN_PLAYING = 0.6;
/** the scenes that walk through the whole building */
export const WHOLE_BUILDING = ["painter", "mop"];
export const EVERYWHERE = -2;

export interface SceneRoom {
    seeking?: { id: string; since: number; spot?: { floor: number; side: "left" | "right" } };
    floor: number; // where the last scene plays (-1: nowhere, EVERYWHERE: the whole building)
    until: number; // up to when (seconds of the run)
}

export const newSceneRoom = (): SceneRoom => ({ floor: -1, until: 0 });

/** people who are in this lobby, on this side of the shafts: waiting, boarding, walking away or getting out */
export const lobbyCrowd = (sim: Sim, floor: number, side: "left" | "right"): number =>
    sim.passengers.filter(
        p =>
            ((p.state === "waiting" || p.state === "boarding" || p.state === "leaving" || p.state === "repairing") && p.from === floor && p.side === side) ||
            (p.state === "exiting" && p.to === floor && p.exitSide === side)
    ).length;

/** the share of the usual arrivals that may come now */
export const roomThin = (r: SceneRoom, t: number): number => (r.seeking ? THIN_SEEKING : t < r.until ? THIN_PLAYING : 1);

/** nobody new comes to the floor where a scene plays or is waiting for its place */
export const roomBlocks = (r: SceneRoom, t: number, from: number): boolean =>
    (!!r.seeking && !!r.seeking.spot && r.seeking.spot.floor === from) || (t < r.until && (r.floor === EVERYWHERE || r.floor === from));
