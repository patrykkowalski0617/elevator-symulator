import { AWAKE_MS, keepScreenAwake } from "./screenAwake";

const flush = async () => {
    for (let i = 0; i < 5; i++) {
        await Promise.resolve();
    }
};

describe("the screen stays on", () => {
    let locks: any[];
    let visible: string;
    let now: number;
    let stop: () => void;
    beforeEach(() => {
        jest.useFakeTimers();
        locks = [];
        visible = "visible";
        now = 1000;
        jest.spyOn(Date, "now").mockImplementation(() => now);
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visible });
        (navigator as any).wakeLock = {
            request: () => {
                const l: any = { on: true, addEventListener: (_: string, f: () => void) => (l.gone = f) };
                l.release = () => {
                    l.on = false;
                    l.gone();
                    return Promise.resolve();
                };
                locks.push(l);
                return Promise.resolve(l);
            }
        };
    });
    afterEach(() => {
        stop();
        delete (navigator as any).wakeLock;
        delete (document as any).visibilityState;
        jest.restoreAllMocks();
        jest.useRealTimers();
    });
    const held = () => locks.filter(l => l.on).length;

    it("asks at once, and again when the tab comes back", async () => {
        stop = keepScreenAwake();
        await flush();
        expect(held()).toBe(1);
        visible = "hidden";
        locks[0].release(); // the browser does this
        document.dispatchEvent(new Event("visibilitychange"));
        await flush();
        expect(held()).toBe(0);
        visible = "visible";
        document.dispatchEvent(new Event("visibilitychange"));
        await flush();
        expect(held()).toBe(1);
    });

    it("lets the screen go off after the limit, counted from the last touch, and a touch brings it back", async () => {
        stop = keepScreenAwake();
        await flush();
        now += AWAKE_MS - 1000;
        jest.advanceTimersByTime(AWAKE_MS - 1000);
        window.dispatchEvent(new Event("pointerdown"));
        now += AWAKE_MS - 1000;
        jest.advanceTimersByTime(AWAKE_MS - 1000);
        expect(held()).toBe(1);
        now += 1000;
        jest.advanceTimersByTime(1000);
        expect(held()).toBe(0);
        window.dispatchEvent(new Event("pointerdown"));
        await flush();
        expect(held()).toBe(1);
    });

    it("does nothing in a browser without it", () => {
        delete (navigator as any).wakeLock;
        expect(() => (stop = keepScreenAwake())).not.toThrow();
    });
});
