import { keepScreenAwake } from "./screenAwake";

const flush = async () => {
    for (let i = 0; i < 5; i++) {
        await Promise.resolve();
    }
};

describe("the screen stays on", () => {
    let locks: any[];
    let visible: string;
    let stop: () => void;
    beforeEach(() => {
        locks = [];
        visible = "visible";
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

    it("lets the screen go off when the play stops, and a touch does not bring it back", async () => {
        stop = keepScreenAwake();
        await flush();
        expect(held()).toBe(1);
        stop();
        window.dispatchEvent(new Event("pointerdown"));
        await flush();
        expect(held()).toBe(0);
    });

    it("lets go of a lock that came after the play had stopped", async () => {
        stop = keepScreenAwake();
        stop();
        await flush();
        expect(locks.length).toBe(1);
        expect(held()).toBe(0);
    });

    it("does nothing in a browser without it", () => {
        delete (navigator as any).wakeLock;
        expect(() => (stop = keepScreenAwake())).not.toThrow();
    });
});
