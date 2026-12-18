import { Sim } from "../../simulation/engine";

type Rider = { ord: number; place: number | null };

/** how late somebody boarded (see ord in the engine: the newest stand at the walls): the later, the more in front */
export const depthOf = (p: { ord: number }) => (p.ord > 0 ? 2 * p.ord - 1 : -2 * p.ord);

/**
 * Where a person stands in the depth of the cabin: 0 in front (at the walls, or when there are only one or two of them),
 * 1 at the back of a crowd (5 px higher), 2 the very last of four (10 px higher).
 */
export const rowOf = (sim: Sim, p: Rider & { carId: number | null }): number => {
    const riders = sim.passengers.filter(q => q.carId === p.carId && (q.state === "riding" || q.state === "boarding"));
    if (riders.length < 3 || Math.abs((p.place || 0) - 1.5) >= 1) {
        return 0;
    }
    return riders.length >= 4 && depthOf(p) === Math.min(...riders.map(depthOf)) ? 2 : 1;
};
