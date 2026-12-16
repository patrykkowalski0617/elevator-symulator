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

test("the game opens at the menu with the Long Day and the difficulties", () => {
    render(<App />);
    expect(screen.getByText(/The Long Day/)).toBeTruthy();
    expect(screen.getByText("Easy")).toBeTruthy();
    expect(screen.getByText("Normal")).toBeTruthy();
    expect(screen.getByText("Hard")).toBeTruthy();
});

test("the menu leads to the briefing and the briefing to the game with its shop", () => {
    render(<App />);
    fireEvent.click(screen.getByText(/The Long Day/));
    expect(screen.getByText(/Survive the whole day/)).toBeTruthy();
    fireEvent.click(screen.getByText("Start"));
    expect(screen.getByText("Satisfaction")).toBeTruthy();
    expect(screen.getByText("Shop")).toBeTruthy();
});

test("the heartbeat runs for a while without trouble: the first people arrive", () => {
    jest.useFakeTimers();
    try {
        render(<App />);
        fireEvent.click(screen.getByText(/The Long Day/));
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
