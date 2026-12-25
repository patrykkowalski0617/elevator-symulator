import { createSim, spawn } from "../simulation/engine";
import { sceneTarget } from "./curiosities";
import { EXEMPT, lobbyCrowd, windowCrowd, newSceneRoom, roomBlocks } from "./sceneroom";
import * as room from "./sceneroom";


test("a scene chooses an empty lobby when there is one, on every floor and both sides", () => {
    const s = createSim(5, 2);
    // people wait in every lobby but one
    for (let f = 0; f < 5; f++) {
        spawn(s, f, (f + 1) % 5, 2);
    }
    const crowd = (f: number, side: "left" | "right") => lobbyCrowd(s, f, side);
    let empties = 0;
    for (let f = 0; f < 5; f++) {
        (["left", "right"] as const).forEach(side => (crowd(f, side) === 0 ? empties++ : 0));
    }
    expect(empties).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) {
        ["bulb", "window"].forEach(id => {
            const at = sceneTarget(id, 5, Math.random, crowd);
            expect(crowd(at.floor, at.side)).toBe(0);
        });
    }
});

test("the painter always begins in the lobby at the bottom, the cleaner on any floor that has two more above it, the others without a crowd function choose anywhere", () => {
    expect(sceneTarget("painter", 7, Math.random)).toEqual({ floor: 0, side: "left" });
    const starts = new Set<number>();
    for (let i = 0; i < 200; i++) {
        const at = sceneTarget("mop", 7, Math.random);
        expect(at.side).toBe("left");
        starts.add(at.floor);
    }
    // a building of 7 floors (top floor 6): he starts on 0..4, so that his three floors are always in the building
    expect(Array.from(starts).sort()).toEqual([0, 1, 2, 3, 4]);
    expect(sceneTarget("mop", 2, Math.random)).toEqual({ floor: 0, side: "left" });
    const floors = new Set<number>();
    for (let i = 0; i < 200; i++) {
        floors.add(sceneTarget("bulb", 7, Math.random).floor);
    }
    expect(floors.size).toBe(7);
});

test("a scene keeps only its own lobby free: the building lets in as many people as ever (no thinning)", () => {
    const r = newSceneRoom();
    expect(roomBlocks(r, 10, 3)).toBe(false);
    r.seeking = { id: "bulb", since: 10, spot: { floor: 3, side: "left" } };
    expect(roomBlocks(r, 12, 3)).toBe(true);
    expect(roomBlocks(r, 12, 2)).toBe(false);
    r.seeking = undefined;
    r.floor = 3;
    r.until = 40;
    expect(roomBlocks(r, 20, 3)).toBe(true);
    expect(roomBlocks(r, 20, 1)).toBe(false);
    expect(roomBlocks(r, 41, 3)).toBe(false);
    expect((room as { [k: string]: unknown }).roomThin).toBeUndefined();
    // the lamp, the window and the gardener need room; the painter and the cleaner are the only exceptions
    expect(EXEMPT).toEqual(["painter", "mop"]);
});

test("the window needs one or two people in the lobby, one of them an ordinary guest waiting in line (he is the one who opens it)", () => {
    const s = createSim(4, 1);
    expect(windowCrowd(s, 1, "left")).toBeGreaterThan(0); // an empty lobby has nobody to open it
    spawn(s, 1, 0, 1);
    const p = s.passengers[s.passengers.length - 1];
    p.side = "left";
    p.arriveMs = 0;
    expect(windowCrowd(s, 1, "left")).toBe(0);
    p.role = "gas"; // a guest with a look of his own is not the one
    expect(windowCrowd(s, 1, "left")).toBeGreaterThan(0);
    p.role = "";
    spawn(s, 1, 0, 2);
    s.passengers.slice(-2).forEach(q => ((q.side = "left"), (q.arriveMs = 0)));
    expect(windowCrowd(s, 1, "left")).toBeGreaterThan(0); // three people: a crowd
});
