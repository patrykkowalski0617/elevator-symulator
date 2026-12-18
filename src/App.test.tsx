import React from "react";
import { act, render, screen, fireEvent, cleanup } from "@testing-library/react";
import App from "./App";

// the whole game, mounted: the menu, the briefing and the first screen of a run
afterEach(cleanup);

beforeAll(() => {
    if (!window.matchMedia) {
        window.matchMedia = ((query: string) => ({
            matches: false,
            media: query,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
            onchange: null
        })) as any;
    }
});

test("the game opens at the menu with a Start button and the difficulties", () => {
    render(<App />);
    expect(screen.getByText("Start")).toBeTruthy();
    expect(screen.getByText("Easy")).toBeTruthy();
    expect(screen.getByText("Normal")).toBeTruthy();
    expect(screen.getByText("Hard")).toBeTruthy();
});

test("the menu leads to the briefing and the briefing to the game with its shop", () => {
    render(<App />);
    fireEvent.click(screen.getByText("Start"));
    expect(screen.getByText(/the tower grows by a floor/)).toBeTruthy();
    fireEvent.click(screen.getByText("Start"));
    expect(screen.getByText("Satisfaction")).toBeTruthy();
    expect(screen.getAllByText("Shop").length).toBeGreaterThan(0);
});

test("the heartbeat runs for a while without trouble: the first people arrive", () => {
    jest.useFakeTimers();
    try {
        render(<App />);
        fireEvent.click(screen.getByText("Start"));
        fireEvent.click(screen.getByText("Start"));
        act(() => {
            jest.advanceTimersByTime(8000);
        });
        expect(screen.getByText("Satisfaction")).toBeTruthy();
        expect(screen.getByText(/delivered/i)).toBeTruthy();
    } finally {
        jest.useRealTimers();
    }
});
