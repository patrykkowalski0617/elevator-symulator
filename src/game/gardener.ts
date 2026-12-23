import { plantIn, nextPlantLobby } from "./plants";
// THE GARDENER'S ROUTE. One man, one walk through the whole building (he is drawn once, over the lobbies and the shafts, see components/floor/Gardener.tsx):
// he comes into the lobby of the first plant, goes from plant to plant (across the shaft block, up the stairs when the next plant is on a higher floor),
// waters each one, and after the last one walks to the edge of the lobby and is gone. Everything here is pure: the route is a list of points on one clock.

export const WALK_PX_S = 40; // how fast he walks (px per second)
export const FLIGHT_S = 5; // one flight of the stairs
export const POUR_S = 4.6; // he stands at a plant for this long (the can tilts from 0.4 s to 3.6 s, the water runs from 0.8 s to 3.2 s)
export const FADE_S = 0.4;
export const STAND_BESIDE_PX = 12; // he stands this far to the left of the plant

export type Side = "left" | "right";
export interface GardenStop {
    floor: number;
    side: Side;
}
/** the sizes of the building the route is laid in (px) */
export interface GardenMetrics {
    lobbyW: number; // the width of one lobby
    shaftW: number; // the block of the shafts between the lobbies
    stairX: number; // the foot of the stairs from the left wall of the left lobby
    stairW: number; // the width of a flight
}
/** a point of the walk: where he is (the lobby, percent of its width plus px; y in floors from the ground) and how visible */
export interface GardenPoint {
    t: number;
    side: Side;
    pct: number;
    px: number;
    y: number;
    o: number;
}
export interface GardenPour {
    t: number; // he has just arrived at the plant
    floor: number;
    side: Side;
}
export interface GardenPlan {
    key: string;
    total: number;
    points: GardenPoint[];
    pours: GardenPour[];
}

/** which plants he waters: the lobby he starts in and up to `count - 1` more, each the next one up the building (the nearest ones) */
export const gardenStops = (start: GardenStop, count: number, floors: number, demo = false): GardenStop[] => {
    const stops = [start];
    while (stops.length < count) {
        const last = stops[stops.length - 1];
        const next = nextPlantLobby(last.floor, last.side, floors, demo);
        if (!next) {
            break;
        }
        stops.push({ floor: next.floor, side: next.side });
    }
    return stops;
};

/** the foot of the flight of this floor and its top (the same as the foot of the flight above): the flights lean one way and the other */
export const flightFoot = (floor: number, m: { stairX: number; stairW: number }): number => (floor % 2 === 0 ? m.stairX : m.stairX + m.stairW) + 3;

/** the plan of the whole walk through these plants. `enter` is where in the first lobby he comes in (percent), `gone` where he leaves at the end. */
export const planGarden = (stops: GardenStop[], m: GardenMetrics, demo: boolean, enter?: number): GardenPlan => {
    const absX = (p: { side: Side; pct: number; px: number }): number => (p.side === "left" ? 0 : m.lobbyW + m.shaftW) + (p.pct / 100) * m.lobbyW + p.px;
    const points: GardenPoint[] = [];
    const pours: GardenPour[] = [];
    let t = 0;
    let cur = {} as GardenPoint;
    const put = (side: Side, pct: number, px: number, y: number, o: number, dt: number) => {
        t += dt;
        cur = { t: +t.toFixed(3), side, pct, px, y, o };
        points.push(cur);
    };
    const walkTo = (side: Side, pct: number, px: number, o = 1) => {
        const c = cur as GardenPoint;
        const dist = Math.abs(absX({ side, pct, px }) - absX(c));
        put(side, pct, px, c.y, o, Math.max(0.6, dist / WALK_PX_S));
    };
    const first = stops[0];
    const startPct = enter !== undefined ? enter : first.side === "left" ? 3 : 93;
    put(first.side, startPct, 0, first.floor, 0, 0);
    put(first.side, startPct, 0, first.floor, 1, FADE_S); // he fades in where he comes in
    stops.forEach(stop => {
        const c = cur as GardenPoint;
        const plant = plantIn(stop.floor, stop.side, demo);
        if (!plant) {
            return;
        }
        // up the stairs, floor by floor, until he is on the floor of the plant
        if (stop.floor > c.y) {
            if (!(c.side === "left" && c.pct === 0 && Math.abs(c.px - flightFoot(c.y, m)) < 0.5)) {
                walkTo("left", 0, flightFoot(c.y, m));
            }
            for (let f = c.y; f < stop.floor; f++) {
                put("left", 0, flightFoot(f + 1, m), f + 1, 1, FLIGHT_S);
            }
        }
        walkTo(stop.side, plant.at, -STAND_BESIDE_PX);
        const at = cur as GardenPoint;
        pours.push({ t: at.t, floor: stop.floor, side: stop.side });
        put(at.side, at.pct, at.px, at.y, 1, POUR_S);
    });
    // after the last plant he walks to the edge of the lobby and is gone
    const end = cur as GardenPoint;
    const gone = end.side === "left" ? 3 : 93;
    const dist = Math.abs(absX({ side: end.side, pct: gone, px: 0 }) - absX(end));
    const out = Math.max(2.5, dist / WALK_PX_S);
    const k = (out - FADE_S) / out;
    put(end.side, end.pct + (gone - end.pct) * k, end.px * (1 - k), end.y, 1, out - FADE_S);
    put(end.side, gone, 0, end.y, 0, FADE_S);
    const key = stops.map(s => s.floor + s.side[0]).join("") + "-" + points.map(p => p.t).join(",") + "-" + (demo ? "d" : "g");
    return { key, total: points[points.length - 1].t, points, pours };
};

/** where he is at this moment of the walk (for the floor he is on when the fire alarm sounds) */
export const gardenFloorAt = (plan: GardenPlan, sec: number): number => {
    const p = plan.points;
    for (let i = 1; i < p.length; i++) {
        if (sec <= p[i].t) {
            const k = (sec - p[i - 1].t) / Math.max(0.001, p[i].t - p[i - 1].t);
            return Math.max(0, Math.floor(p[i - 1].y + (p[i].y - p[i - 1].y) * Math.min(1, Math.max(0, k)) + 1e-6));
        }
    }
    return Math.max(0, Math.floor(p[p.length - 1].y));
};

/** the plants he has not finished by this moment (after a fire alarm he goes on with these) */
export const gardenLeft = (plan: GardenPlan, stops: GardenStop[], sec: number): GardenStop[] => {
    const left: GardenStop[] = [];
    plan.pours.forEach((pour, k) => {
        if (pour.t + 3.6 > sec) {
            left.push(stops[k] || { floor: pour.floor, side: pour.side });
        }
    });
    return left;
};
