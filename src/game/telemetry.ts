import { Sim, patienceLeft } from "../simulation/engine";

// Play log for balancing. Everything stays on this machine: it is sent only
// to the local dev server (see src/setupProxy.js), which writes a file to
// ./playlogs. Cheap by design: small arrays pushed to a list, one compact
// sample every 5 seconds, one send at the end of a run (or when the tab is
// closed). Nothing is drawn or computed per frame.

type Row = [number, string, any?];

let runId = "";
let startedAt = 0;
let rows: Row[] = [];
let meta: { [k: string]: any } = {};
let clock: () => number = () => 0;
let ended = false;
let lastSample = -1;

export const setClock = (fn: () => number) => {
    clock = fn;
};

export const runActive = () => !!runId && !ended;

export const startRun = (m: { [k: string]: any }) => {
    abandonRun();
    runId = String(Date.now());
    startedAt = Date.now();
    rows = [];
    ended = false;
    lastSample = -1;
    meta = {
        ...m,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        started: new Date(startedAt).toISOString()
    };
};

/** one thing the player did or that happened */
export const rec = (kind: string, data?: any) => {
    if (!runId || ended) {
        return;
    }
    rows.push([Math.round(clock()), kind, data]);
};

/** every 5 s of game time: the state of the building in a few numbers */
export const sample = (sim: Sim, g: { satisfaction: number; coins: number; delivered: number; gaveUp: number; score: number }) => {
    if (!runId || ended) {
        return;
    }
    const slot = Math.floor(sim.time / 5000);
    if (slot === lastSample) {
        return;
    }
    lastSample = slot;
    const byFloor: number[] = new Array(sim.floors).fill(0);
    const kinds: { [k: string]: number } = {};
    let waiting = 0;
    let patSum = 0;
    let patMin = 1;
    sim.passengers.forEach(p => {
        kinds[p.kind] = (kinds[p.kind] || 0) + 1;
        if (p.state === "waiting" && p.arriveMs <= 0) {
            waiting++;
            if (p.from >= 0 && p.from < sim.floors) {
                byFloor[p.from]++;
            }
            const v = patienceLeft(p, sim);
            patSum += v;
            patMin = Math.min(patMin, v);
        }
    });
    rows.push([
        Math.round(sim.time),
        "s",
        {
            sat: Math.round(g.satisfaction * 10) / 10,
            coins: Math.round(g.coins),
            dlv: g.delivered,
            gave: g.gaveUp,
            score: g.score,
            n: sim.passengers.length,
            wait: waiting,
            byFloor,
            kinds,
            pat: waiting ? Math.round((patSum / waiting) * 100) / 100 : null,
            patMin: waiting ? Math.round(patMin * 100) / 100 : null,
            cars: sim.cars.map(c => [
                Math.round(c.pos * 10) / 10,
                c.phase,
                sim.passengers.filter(p => p.carId === c.id && (p.state === "riding" || p.state === "boarding")).length,
                c.oos ? 1 : 0
            ]),
            alarm: sim.alarmMs > 0 ? 1 : 0
        }
    ]);
};

const send = (reason: string) => {
    if (!runId) {
        return;
    }
    const body = JSON.stringify({ id: runId, reason, meta, rows });
    try {
        fetch("/__playlog", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: body.length < 60000
        }).catch(() => undefined);
    } catch (e) {
        /* no local server: nothing to do */
    }
};

/** the level is over: write the result and send the log */
export const endRun = (summary: { [k: string]: any }) => {
    if (!runId || ended) {
        return;
    }
    rec("end", summary);
    ended = true;
    send("end");
};

/** the tab is closed or the player leaves the level: send what there is */
export function abandonRun() {
    if (runId && !ended && rows.length > 2) {
        rec("abandoned");
        ended = true;
        send("abandoned");
    }
}
