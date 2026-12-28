import { FADE_S, FLIGHT_S, GardenPoint, Side, WALK_PX_S, flightFoot } from "./gardener";

// THE MAN IN THE BOWLER HAT. He is ONE man: whatever there is to do (a window to shut, a lamp to change) is a job on his round, and he walks
// from one job to the next (across in front of the elevators, up and down the stairs), never two of him. He is drawn once, over the whole
// building (components/floor/Bowler.tsx); here is where he walks. Everything but the two flags at the bottom is pure.

export interface BowlerJob {
    kind: "window" | "bulb";
    floor: number;
    side: Side;
    at: number; // the middle of the window or of the lamp (percent of the lobby)
}
export interface BowlerMetrics {
    lobbyW: number;
    shaftW: number;
    stairX: number;
    stairW: number;
    floorH: number; // the height of one floor (px): he climbs the ladder until his head is at the ceiling
}
/** where he is: px from the left wall of the building, floors from the ground, how visible */
export interface BowlerPos {
    x: number;
    y: number;
    o: number;
}
/** "ladder": he has put it up; "relit": the new bulb is in; "shut": the sash goes down; "done": he has finished and the ladder goes */
export type BowlerWhat = "ladder" | "relit" | "shut" | "done";
export interface BowlerLeg {
    points: GardenPoint[];
    total: number;
    arrive: number; // until then he is only walking: the route may still change
    effects: { t: number; what: BowlerWhat }[];
}

export const LADDER_PX = 15; // the ladder stands this far to the left of the lamp
export const CLIMB_S = 2.4; // up the ladder, and as long down
export const BULB_S = 3.6; // at the top
export const RELIT_S = 1.8; // at the top, until the new bulb gives light
export const SHUT_S = 0.4; // at the window, until the sash starts down
export const WINDOW_S = 2.4; // at the window altogether
const HEAD_PX = 35; // from his feet to the top of the head

const sameJob = (a: BowlerJob, b: BowlerJob) => a.kind === b.kind && a.floor === b.floor && a.side === b.side;
export const addJob = (jobs: BowlerJob[], job: BowlerJob): BowlerJob[] => (jobs.some(j => sameJob(j, job)) ? jobs : [...jobs, job]);
export const dropJob = (jobs: BowlerJob[], job: BowlerJob): BowlerJob[] => jobs.filter(j => !sameJob(j, job));

export const absX = (p: { side: Side; pct: number; px: number }, m: BowlerMetrics): number => (p.side === "left" ? 0 : m.lobbyW + m.shaftW) + (p.pct / 100) * m.lobbyW + p.px;

const walker = (from: BowlerPos, m: BowlerMetrics) => {
    const points: GardenPoint[] = [];
    let t = 0;
    let x = from.x;
    let y = from.y;
    const put = (side: Side, pct: number, px: number, ny: number, dt: number, o = 1) => {
        t += dt;
        x = absX({ side, pct, px }, m);
        y = ny;
        points.push({ t: +t.toFixed(3), side, pct, px, y, o });
    };
    put("left", 0, from.x, from.y, 0, from.o);
    const walkTo = (side: Side, pct: number, px: number) => {
        const dist = Math.abs(absX({ side, pct, px }, m) - x);
        put(side, pct, px, y, Math.max(FADE_S, dist / WALK_PX_S));
    };
    /** to the floor: first off the flight he is on, then to the foot of the stairs and floor by floor, up or down */
    const goFloor = (floor: number) => {
        if (Math.abs(y - Math.round(y)) > 0.001) {
            const next = floor > y ? Math.ceil(y) : Math.floor(y);
            put("left", 0, flightFoot(next, m), next, Math.max(0.1, Math.abs(next - y) * FLIGHT_S));
        }
        y = Math.round(y);
        if (y === floor) {
            return;
        }
        if (Math.abs(x - flightFoot(y, m)) > 0.5) {
            walkTo("left", 0, flightFoot(y, m));
        }
        while (y !== floor) {
            const next = y + (floor > y ? 1 : -1);
            put("left", 0, flightFoot(next, m), next, FLIGHT_S);
        }
    };
    return { points, put, walkTo, goFloor };
};

/** the walk to a job and the work there; `from` null: he is not in the building, he comes in on that floor */
export const bowlerLeg = (from: BowlerPos | null, job: BowlerJob, m: BowlerMetrics): BowlerLeg => {
    const enter = job.kind === "bulb" ? 4 : 93;
    const w = walker(from || { x: absX({ side: job.side, pct: enter, px: 0 }, m), y: job.floor, o: 0 }, m);
    if (!from || from.o < 1) {
        const p = w.points[0];
        w.points.push({ ...p, t: FADE_S, o: 1 });
    }
    w.goFloor(job.floor);
    const px = job.kind === "bulb" ? -LADDER_PX : 0;
    w.walkTo(job.side, job.at, px);
    // (he has faded in by the time he stands at the job)
    const last = w.points[w.points.length - 1];
    const arrive = Math.max(last.t, FADE_S);
    const effects: BowlerLeg["effects"] = [];
    const stay = (y: number, t: number) => w.points.push({ t: +t.toFixed(3), side: job.side, pct: job.at, px, y, o: 1 });
    stay(job.floor, arrive);
    if (job.kind === "bulb") {
        const top = job.floor + Math.max(0, m.floorH - HEAD_PX) / m.floorH;
        stay(top, arrive + CLIMB_S);
        stay(top, arrive + CLIMB_S + BULB_S);
        stay(job.floor, arrive + 2 * CLIMB_S + BULB_S);
        effects.push({ t: arrive, what: "ladder" }, { t: arrive + CLIMB_S + RELIT_S, what: "relit" }, { t: arrive + 2 * CLIMB_S + BULB_S, what: "done" });
    } else {
        stay(job.floor, arrive + WINDOW_S);
        effects.push({ t: arrive + SHUT_S, what: "shut" });
    }
    return { points: w.points, total: w.points[w.points.length - 1].t, arrive, effects };
};

/** nothing left to do: to the edge of the lobby he is in, and gone */
export const bowlerExit = (from: BowlerPos, m: BowlerMetrics): BowlerLeg => {
    const w = walker(from, m);
    w.goFloor(Math.floor(from.y + 0.001));
    const now = w.points[w.points.length - 1];
    const side: Side = absX(now, m) < m.lobbyW + m.shaftW / 2 ? "left" : "right";
    w.walkTo(side, side === "left" ? 3 : 93, 0);
    w.put(side, side === "left" ? 3 : 93, 0, w.points[w.points.length - 1].y, FADE_S, 0);
    const total = w.points[w.points.length - 1].t; // (the rounded one: a point past the end would be dropped from the walk)
    return { points: w.points, total, arrive: total, effects: [] };
};

/** where he is `sec` seconds into the leg */
export const bowlerAt = (leg: BowlerLeg, sec: number, m: BowlerMetrics): BowlerPos => {
    const p = leg.points;
    let i = 1;
    while (i < p.length - 1 && sec > p[i].t) {
        i++;
    }
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(i, p.length - 1)];
    const k = Math.min(1, Math.max(0, (sec - a.t) / Math.max(0.001, b.t - a.t)));
    const mix = (u: number, v: number) => u + (v - u) * k;
    return { x: mix(absX(a, m), absX(b, m)), y: mix(a.y, b.y), o: mix(a.o, b.o) };
};

/** the job he goes to next: the one he can be at first (the route changes as jobs come in) */
export const nextJob = (from: BowlerPos | null, jobs: BowlerJob[], m: BowlerMetrics): BowlerJob | null => {
    let best: BowlerJob | null = null;
    let soonest = Infinity;
    jobs.forEach(job => {
        const t = from ? bowlerLeg(from, job, m).arrive : 0;
        if (t < soonest) {
            soonest = t;
            best = job;
        }
    });
    return best;
};

// He is also the guest "inspector" who rides the elevator with his notebook: the same man. So while the guest is in the building, the round
// waits (the game tells every tick), and while he is on his round, no guest is dressed as him (curiosities.ts).
let onRound = false;
let asGuest = false;
export const setBowlerOnRound = (v: boolean) => {
    onRound = v;
};
export const bowlerOnRound = (): boolean => onRound;
export const setBowlerGuest = (v: boolean) => {
    asGuest = v;
};
export const bowlerIsGuest = (): boolean => asGuest;
