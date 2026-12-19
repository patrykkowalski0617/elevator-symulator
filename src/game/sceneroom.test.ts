import { createSim, spawn } from "../simulation/engine";
import { sceneTarget } from "./curiosities";
import { EXEMPT, SCENE_GIVE_UP_S, THIN_PLAYING, THIN_SEEKING, lobbyCrowd, newSceneRoom, roomBlocks, roomThin } from "./sceneroom";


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

test("the painter and the cleaner always begin in the lobby at the bottom, the others without a crowd function choose anywhere", () => {
    expect(sceneTarget("painter", 7, Math.random)).toEqual({ floor: 0, side: "left" });
    expect(sceneTarget("mop", 7, Math.random)).toEqual({ floor: 0, side: "left" });
    const floors = new Set<number>();
    for (let i = 0; i < 200; i++) {
        floors.add(sceneTarget("bulb", 7, Math.random).floor);
    }
    expect(floors.size).toBe(7);
});

test("while a scene looks for its place or plays, fewer people come and nobody comes to its floor", () => {
    const r = newSceneRoom();
    expect(roomThin(r, 10)).toBe(1);
    expect(roomBlocks(r, 10, 3)).toBe(false);
    r.seeking = { id: "bulb", since: 10, spot: { floor: 3, side: "left" } };
    expect(roomThin(r, 12)).toBe(THIN_SEEKING);
    expect(roomBlocks(r, 12, 3)).toBe(true);
    expect(roomBlocks(r, 12, 2)).toBe(false);
    r.seeking = undefined;
    r.floor = 3;
    r.until = 40;
    expect(roomThin(r, 20)).toBe(THIN_PLAYING);
    expect(roomBlocks(r, 20, 3)).toBe(true);
    expect(roomBlocks(r, 20, 1)).toBe(false);
    expect(roomBlocks(r, 41, 3)).toBe(false);
    expect(SCENE_GIVE_UP_S).toBeGreaterThan(30);
    // the lamp and the window need room; the painter, the cleaner and the gardener are the exceptions
    expect(EXEMPT).toEqual(["painter", "mop", "plant"]);
});
