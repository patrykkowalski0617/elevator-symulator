import { VARIETY, TIER_TARGET, lookDeck, lookFor, resetVariety } from "./variety";
import { WINDOW_LOOKS, SOCKET_LOOKS, CRACKS, STAINS } from "../components/floor/WallWear";
import { PLANT_MODELS } from "./plants";
import { ROOF_SNOW_LOOKS } from "../components/roof/Roof";

const looks = (id: string) => (VARIETY.find(v => v.id === id) as any).looks;

describe("variety manager", () => {
    it("keeps the list in step with the code", () => {
        expect(looks("window")).toBe(WINDOW_LOOKS);
        expect(looks("socket")).toBe(SOCKET_LOOKS);
        expect(looks("crack")).toBe(CRACKS);
        expect(looks("stain")).toBe(STAINS);
        expect(looks("plant")).toBe(PLANT_MODELS);
        expect(looks("roofsnow")).toBe(ROOF_SNOW_LOOKS);
    });
    it("gives the little life of the place 7+ looks and the identity of the building very few", () => {
        VARIETY.filter(v => v.tier === "many").forEach(v => expect(v.target).toBeGreaterThanOrEqual(TIER_TARGET.many));
        VARIETY.filter(v => v.tier === "few").forEach(v => expect(v.target).toBeLessThanOrEqual(4));
    });
    it("deals every look before any comes again, never the same twice in a row", () => {
        const next = lookDeck(7);
        let prev = -1;
        for (let r = 0; r < 20; r++) {
            const round = Array.from({ length: 7 }, () => next());
            expect(new Set(round).size).toBe(7);
            expect(round[0]).not.toBe(prev);
            prev = round[6];
        }
    });
    it("a thing of little variety is mostly one look (not half and half), and the rest come rarely but do come", () => {
        resetVariety();
        const n = 4000;
        const count: { [k: number]: number } = {};
        for (let i = 0; i < n; i++) {
            const l = lookFor("socket", Math.random());
            count[l] = (count[l] || 0) + 1;
        }
        const sorted = Object.keys(count).map(k => count[+k]).sort((a, b) => b - a);
        expect(sorted[0] / n).toBeGreaterThan(0.85);
        expect(sorted.length).toBe(7);
    });
    it("a thing of great variety uses all looks about equally", () => {
        resetVariety();
        const count: { [k: number]: number } = {};
        for (let i = 0; i < 7000; i++) {
            const l = lookFor("stain", Math.random());
            count[l] = (count[l] || 0) + 1;
        }
        Object.keys(count).forEach(k => expect(count[+k]).toBeGreaterThan(700));
    });
});
