import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { GUARD_MAX_MS, GUARD_MS, Popup } from "./Popup";

let box: HTMLDivElement;
// the old timers of this Jest do not move the clock, so the test keeps its own
let now = 0;
beforeEach(() => {
    jest.useFakeTimers();
    now = 1000;
    jest.spyOn(Date, "now").mockImplementation(() => now);
    box = document.createElement("div");
    document.body.appendChild(box);
    act(() => {
        ReactDOM.render(
            <Popup dim={0.5}>
                <button>OK</button>
            </Popup>,
            box
        );
    });
});
afterEach(() => {
    ReactDOM.unmountComponentAtNode(box);
    box.remove();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const win = () => box.firstElementChild as HTMLElement;
const guarded = () => win().hasAttribute("data-guard");
const wait = (ms: number) =>
    act(() => {
        now += ms;
        jest.advanceTimersByTime(ms);
    });
const press = () => act(() => void (Simulate as any).pointerDown(win()));

it("takes no presses for a moment after it comes up", () => {
    wait(GUARD_MS - 1);
    expect(guarded()).toBe(true);
    wait(1);
    expect(guarded()).toBe(false);
});

it("waits for the tapping to stop, but not for ever", () => {
    wait(GUARD_MS - 100);
    press();
    wait(200);
    expect(guarded()).toBe(true);
    for (let at = GUARD_MS + 100; at < GUARD_MAX_MS - 100; at += 200) {
        press();
        wait(200);
    }
    press();
    wait(300);
    expect(guarded()).toBe(false);
});

it("a window the player opened answers at once", () => {
    act(() => {
        ReactDOM.unmountComponentAtNode(box);
        ReactDOM.render(<Popup openedBy="player">x</Popup>, box);
    });
    expect(guarded()).toBe(false);
});

it("a click beside a guarded window does not reach it", () => {
    const clicked = jest.fn();
    act(() => {
        ReactDOM.unmountComponentAtNode(box);
        ReactDOM.render(<Popup onClick={clicked}>x</Popup>, box);
    });
    act(() => void Simulate.click(win()));
    expect(clicked).not.toHaveBeenCalled();
    wait(GUARD_MS);
    act(() => void Simulate.click(win()));
    expect(clicked).toHaveBeenCalledTimes(1);
});
