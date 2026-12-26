import React from "react";
import { act, render } from "@testing-library/react";
import BuildingContextProvider from "../../context/BuildingContext";
import { FACES } from "./StickMan";
import StickManSet from "../stickman_set/StickManSet";

// the whole way of a yawn, on the real clock: without recordings it lasts 3 s (sound.ts, yawnParts)
const wait = (ms: number) => act(() => new Promise<void>(done => window.setTimeout(done, ms)) as any);
const person = (mood: string, lifeState = "wait-for-car") => ({ id: 7, mood, lifeState, floor: 1, side: "left", destination: 3, carId: lifeState === "in-car" ? 0 : null, placeInCar: lifeState === "in-car" ? 0 : null });
const draw = (p: any, where: string) => (
    <BuildingContextProvider>
        <StickManSet key={where} data={[p]} />
    </BuildingContextProvider>
);
const faceOf = (box: HTMLElement) => box.textContent + Array.from(box.querySelectorAll("img")).map(i => i.alt).join("");

test("a yawn goes on when the car comes and when the person steps into it, and ends before the smile", async () => {
    const { container, rerender } = render(draw(person("yawning"), "floor"));
    expect(faceOf(container)).toContain(FACES.yawning);
    await wait(700);
    rerender(draw(person("happy"), "floor"));
    expect(faceOf(container)).toContain(FACES.yawning);
    await wait(700);
    rerender(draw(person("happy", "in-car"), "car")); // drawn anew
    expect(faceOf(container)).toContain(FACES.yawning);
    expect(faceOf(container)).not.toContain(FACES.happy);
    await wait(2200);
    expect(faceOf(container)).toContain(FACES.happy);
    expect(faceOf(container)).not.toContain(FACES.yawning);
}, 15000);

test("picked up in the middle of a yawn, he shows it at once", async () => {
    const { container, rerender } = render(draw({ ...person("yawning"), id: 8 }, "floor"));
    await wait(300);
    rerender(draw({ ...person("lifted"), id: 8 }, "floor"));
    expect(faceOf(container)).toContain(FACES.lifted);
});
