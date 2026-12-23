import { towerComplete } from "./finale";
import { GROWTH_AT } from "./runplan";
import { UPGRADES } from "./game";

const all = Object.fromEntries(UPGRADES.map(u => [u.id, u.prices.length]));
const most = { ...all, [UPGRADES[0].id]: 0 };

describe("the final dialog", () => {
    it("opens only with every floor, the whole shop, the empty night and an empty building", () => {
        expect(towerComplete(GROWTH_AT.length, all, 2, 0)).toBe(true);
    });
    it("waits for the building to empty", () => {
        expect(towerComplete(GROWTH_AT.length, all, 2, 3)).toBe(false);
    });
    it("does not open by day, even in an empty building", () => {
        expect(towerComplete(GROWTH_AT.length, all, 12, 0)).toBe(false);
    });
    it("does not open when the shop is not bought out", () => {
        expect(towerComplete(GROWTH_AT.length, most, 2, 0)).toBe(false);
    });
    it("does not open when the tower is not finished", () => {
        expect(towerComplete(GROWTH_AT.length - 1, all, 2, 0)).toBe(false);
    });
});
