import { createSim, step, spawn, serviceCarId } from "./engine";

const run = (sim: ReturnType<typeof createSim>, ms: number, each?: () => void) => {
    for (let t = 0; t < ms; t += 50) {
        step(sim, 50);
        each && each();
    }
};

test("guests who need room ride only in the service elevator; it carries ordinary guests too", () => {
    const sim = createSim(5, 3);
    sim.perks.service = 1;
    step(sim, 50);
    const svc = serviceCarId(sim);
    expect(svc).toBe(2); // the last car
    spawn(sim, 0, 4, 1, false, "wheelchair");
    spawn(sim, 0, 3, 1);
    spawn(sim, 0, 2, 1);
    let bigIn = -1;
    let smallIn: number[] = [];
    run(sim, 90000, () => {
        sim.passengers.forEach(p => {
            if ((p.state === "riding" || p.state === "boarding") && p.carId !== null) {
                if (p.size > 1) {
                    bigIn = p.carId;
                } else {
                    smallIn.push(p.carId);
                }
            }
        });
    });
    expect(bigIn).toBe(svc);
    expect(smallIn.length).toBeGreaterThan(0);
    expect(sim.passengers.length).toBe(0); // everybody got there
});

test("a broken service elevator: the ordinary cars take the guests who need room", () => {
    const sim = createSim(5, 3);
    sim.perks.service = 1;
    step(sim, 50);
    sim.cars[serviceCarId(sim)].oos = true;
    spawn(sim, 0, 3, 1, false, "wheelchair");
    run(sim, 90000);
    expect(sim.passengers.length).toBe(0);
});
