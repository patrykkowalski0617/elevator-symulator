import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import AmbientLife, { AMBIENT_EVENT } from "./AmbientLife";

const night = () => true;
let host: HTMLDivElement;
beforeEach(() => {
    jest.useFakeTimers();
    host = document.body.appendChild(document.createElement("div"));
});
afterEach(() => {
    ReactDOM.unmountComponentAtNode(host);
    host.remove();
    jest.useRealTimers();
});
const show = (active: boolean) => act(() => void ReactDOM.render(<AmbientLife active={active} isNight={night} floors={2} />, host));
const launch = (kind: string) => act(() => void window.dispatchEvent(new CustomEvent(AMBIENT_EVENT, { detail: kind })));
const button = (name: string) => host.querySelector(`[aria-label="${name}"]`);

const idOf = (name: string) => (button(name) as Element).closest("[data-fly]")!.getAttribute("data-fly");

it("tapping the bat leaves the plane in the sky", () => {
    show(true);
    launch("plane");
    launch("bat");
    act(() => void (Simulate as any).pointerDown(button("Tap the bat") as Element));
    expect(button("Tap the bat")).toBeNull();
    expect(button("Tap the plane")).not.toBeNull();
});

it("a number is not given again after a pause, and the timer of an older thing takes no newer one away", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5); // the plane flies 22 s, the bat 13 s
    show(true);
    launch("plane");
    const before = idOf("Tap the plane");
    act(() => void jest.advanceTimersByTime(10000));
    show(false); // a pause, or the shop on the phone
    show(true);
    launch("bat");
    expect(idOf("Tap the bat")).not.toBe(before);
    act(() => void jest.advanceTimersByTime(12600)); // past the end of the old plane, before the end of the bat
    expect(button("Tap the bat")).not.toBeNull();
    (Math.random as jest.Mock).mockRestore();
});

it("nothing from before a pause starts its flight again after it", () => {
    show(true);
    launch("plane");
    show(false);
    show(true);
    expect(button("Tap the plane")).toBeNull();
});
